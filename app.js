const PITCHES = [
  { name: 'C', freq: 261.63 },
  { name: 'C# / Db', freq: 277.18 },
  { name: 'D', freq: 293.66 },
  { name: 'D# / Eb', freq: 311.13 },
  { name: 'E', freq: 329.63 },
  { name: 'F', freq: 349.23 },
  { name: 'F# / Gb', freq: 369.99 },
  { name: 'G', freq: 392.0 },
  { name: 'G# / Ab', freq: 415.3 },
  { name: 'A', freq: 440.0 },
  { name: 'A# / Bb', freq: 466.16 },
  { name: 'B', freq: 493.88 }
];

// Local tanpura sample files — bundled with the app so no CORS issues at runtime.
const TANPURA_SAMPLE_URLS = {
  'C':       'samples/tanpura_C.mp3',
  'C# / Db': 'samples/tanpura_Csharp.mp3',
  'D':       'samples/tanpura_D.mp3',
  'D# / Eb': 'samples/tanpura_Dsharp.mp3',
  'E':       'samples/tanpura_E.mp3',
  'F':       'samples/tanpura_F.mp3',
  'F# / Gb': 'samples/tanpura_Fsharp.mp3',
  'G':       'samples/tanpura_G.mp3',
  'G# / Ab': 'samples/tanpura_Gsharp.mp3',
  'A':       'samples/tanpura_A.mp3',
  'A# / Bb': 'samples/tanpura_Asharp.mp3',
  'B':       'samples/tanpura_B.mp3'
};

const TAALS = {
  Teentaal: ['Dha', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Tin', 'Tin', 'Ta', 'Ta', 'Dhin', 'Dhin', 'Dha'],
  Ektaal: ['Dhin', 'Dhin', 'DhaGe', 'TiReKiTa', 'Tun', 'Na', 'Kat', 'Ta', 'DhaGe', 'TiReKiTa', 'Dhin', 'Na'],
  Jhaptal: ['Dhi', 'Na', 'Dhi', 'Dhi', 'Na', 'Ti', 'Na', 'Dhi', 'Dhi', 'Na'],
  Rupak: ['Tin', 'Tin', 'Na', 'Dhin', 'Na', 'Dhin', 'Na'],
  Dadra: ['Dha', 'Dhi', 'Na', 'Na', 'Ti', 'Na'],
  Keharwa: ['Dha', 'Ge', 'Na', 'Ti', 'Na', 'Ka', 'Dhi', 'Na'],
  Deepchandi: ['Dha', 'Dhin', 'Dha', 'Dha', 'Tin', 'Ta', 'Ta', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Tin', 'Ta', 'Ta'],
  Chautal: ['Dha', 'Dha', 'Din', 'Ta', 'KiTa', 'Dha', 'Din', 'Ta', 'KiTa', 'Dhin', 'Ta', 'KiTa'],
  Tilwada: ['Dha', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Tin', 'Tin', 'Ta', 'Ta', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Tin', 'Tin', 'Ta'],
  Addha: ['Dha', 'Dhin', 'Na', 'Dha', 'TiNa', 'KaTa', 'Dhin', 'Na'],
  Dhamar: ['Ka', 'Dhi', 'Ta', 'Dhi', 'Ta', 'Dha', 'Aa', 'Ga', 'Ti', 'Ta', 'Dhi', 'Ta', 'Dhi', 'Ta']
};

const noteRatios = {
  S: 1,
  r: 16 / 15,
  R: 9 / 8,
  g: 6 / 5,
  G: 5 / 4,
  m: 4 / 3,
  M: 45 / 32,
  P: 3 / 2,
  d: 8 / 5,
  D: 5 / 3,
  n: 9 / 5,
  N: 15 / 8,
  S2: 2
};

const $ = (id) => document.getElementById(id);
const state = {
  isPlaying: false,
  beatIndex: 0,
  nextBeatAt: 0,
  tablaTimer: null,
  swarmandalTimer: null,
  audioContext: null,
  tanpuraSampleCache: {},
  tanpuraSource: null,
  tanpuraGain: null,
  tanpuraTimeouts: [],
  reverbNode: null
};

function initSelectors() {
  PITCHES.forEach((pitch, idx) => {
    const option = document.createElement('option');
    option.value = idx;
    option.textContent = pitch.name;
    if (pitch.name.startsWith('A#')) option.selected = true;
    $('pitchSelect').appendChild(option);
  });

  Object.keys(TAALS).forEach((taalName) => {
    const option = document.createElement('option');
    option.value = taalName;
    option.textContent = taalName;
    if (taalName === 'Teentaal') option.selected = true;
    $('taalSelect').appendChild(option);
  });

  renderBeatStrip();
}

function getSelectedSa() {
  return PITCHES[Number($('pitchSelect').value)].freq;
}

function gainFromPercent(id) {
  return Number($(id).value) / 100;
}

// Synthesised reverb impulse — gives the tanpura room/space resonance.
function createReverb() {
  const ctx = state.audioContext;
  const length = ctx.sampleRate * 2.5;
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2.5);
    }
  }
  const conv = ctx.createConvolver();
  conv.buffer = impulse;
  return conv;
}

function ensureContext() {
  if (!state.audioContext) {
    state.audioContext = new AudioContext();
    state.reverbNode = createReverb();
    state.reverbNode.connect(state.audioContext.destination);
  } else if (state.audioContext.state === 'suspended') {
    state.audioContext.resume();
  }
}

// Fetches and decodes a tanpura sample, caching it after first load.
async function loadTanpuraSample(pitchName) {
  if (state.tanpuraSampleCache[pitchName]) return state.tanpuraSampleCache[pitchName];
  const url = TANPURA_SAMPLE_URLS[pitchName];
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const decoded = await state.audioContext.decodeAudioData(await res.arrayBuffer());
    state.tanpuraSampleCache[pitchName] = decoded;
    return decoded;
  } catch {
    return null;
  }
}

function stopTanpura() {
  if (state.tanpuraSource) {
    try { state.tanpuraSource.stop(); } catch (_) {}
    state.tanpuraSource = null;
    state.tanpuraGain = null;
  }
  state.tanpuraTimeouts.forEach(clearTimeout);
  state.tanpuraTimeouts = [];
}

// Synthesis fallback: 8-harmonic additive pluck (used only if sample fails to load).
function playEnhancedTanpuraPluck(freq, duration, volume) {
  const ctx = state.audioContext;
  const now = ctx.currentTime;
  const harmonicAmps = [1, 0.5, 0.35, 0.25, 0.15, 0.1, 0.07, 0.05];
  [1, 2, 3, 4, 5, 6, 7, 8].forEach((ratio, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    // Slight detuning per partial gives the drone a richer, less sterile texture.
    osc.frequency.value = freq * ratio + (i % 2 === 0 ? 0.3 : -0.3);
    const amp = harmonicAmps[i] * volume * 0.4;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(amp, 0.0001), now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration * (1 - i * 0.04));
    osc.connect(gain);
    gain.connect(state.reverbNode);
    osc.start(now);
    osc.stop(now + duration);
  });
}

function playEnhancedTanpuraCycle() {
  const sa = getSelectedSa();
  const vol = gainFromPercent('tanpuraVolume');
  const jod = $('tanpuraJod').value;
  [sa, sa / 2, sa * noteRatios[jod], sa].forEach((freq, idx) => {
    const id = setTimeout(() => playEnhancedTanpuraPluck(freq, 3.0, vol), idx * 550);
    state.tanpuraTimeouts.push(id);
  });
}

// Primary tanpura playback: looped sample if available, synthesis if not.
async function startTanpuraLoop() {
  stopTanpura();
  const pitchName = PITCHES[Number($('pitchSelect').value)].name;
  const vol = gainFromPercent('tanpuraVolume');

  const buffer = await loadTanpuraSample(pitchName);
  if (buffer) {
    const ctx = state.audioContext;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = 0.5;
    source.loopEnd = Math.max(1, buffer.duration - 0.5);
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.exponentialRampToValueAtTime(Math.max(vol * 0.7, 0.0001), ctx.currentTime + 0.6);
    source.connect(gain);
    gain.connect(state.reverbNode);
    source.start();
    state.tanpuraSource = source;
    state.tanpuraGain = gain;
  } else {
    // Sample failed → fall back to enhanced synthesis on a recurring cycle.
    playEnhancedTanpuraCycle();
    state.tanpuraTimeouts.push(setInterval(playEnhancedTanpuraCycle, 2200));
  }
}

// Pluck synth used by swarmandal sweeps (unchanged).
function playPluck(freq, duration = 1.8, volume = 0.5) {
  const ctx = state.audioContext;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(freq, now);
  filter.type = 'lowpass';
  filter.frequency.value = 2200;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.001), now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.08);
}

function playTablaHit(isSam = false) {
  const ctx = state.audioContext;
  const now = ctx.currentTime;
  const vol = gainFromPercent('tablaVolume');

  const dayan = ctx.createOscillator();
  const bayan = ctx.createOscillator();
  const mix = ctx.createGain();

  dayan.type = 'triangle';
  bayan.type = 'sine';

  const strikeFreq = isSam ? 250 : 185;
  dayan.frequency.setValueAtTime(strikeFreq, now);
  dayan.frequency.exponentialRampToValueAtTime(strikeFreq * 0.8, now + 0.08);
  bayan.frequency.setValueAtTime(95, now);
  bayan.frequency.exponentialRampToValueAtTime(60, now + 0.12);

  mix.gain.setValueAtTime(Math.max(0.0001, vol * (isSam ? 0.95 : 0.75)), now);
  mix.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);

  dayan.connect(mix);
  bayan.connect(mix);
  mix.connect(ctx.destination);

  dayan.start(now);
  bayan.start(now);
  dayan.stop(now + 0.19);
  bayan.stop(now + 0.19);
}

function playSwarmandalSweep() {
  const sa = getSelectedSa();
  const vol = gainFromPercent('swarmandalVolume');
  const base = ['S', 'R', 'G', 'M', 'P', 'D', 'N', 'S2'];
  const type = $('swarmandalPattern').value;

  let seq = base;
  if (type === 'descending') seq = [...base].reverse();
  if (type === 'updown') seq = [...base, ...[...base].reverse().slice(1)];

  seq.forEach((swara, idx) => {
    const f = sa * noteRatios[swara];
    setTimeout(() => playPluck(f, 1.2, vol * 0.3), idx * 120);
  });
}

function renderBeatStrip() {
  const beats = TAALS[$('taalSelect').value] || [];
  $('beatStrip').innerHTML = '';
  beats.forEach((bol, i) => {
    const badge = document.createElement('span');
    badge.className = 'beat';
    badge.dataset.index = String(i);
    badge.textContent = `${i + 1}. ${bol}`;
    $('beatStrip').appendChild(badge);
  });
}

function highlightBeat(i) {
  document.querySelectorAll('.beat').forEach((node) => {
    node.classList.toggle('active', Number(node.dataset.index) === i);
  });
}

function scheduleTabla() {
  const bpm = Number($('tempo').value);
  const beats = TAALS[$('taalSelect').value];
  const msPerBeat = (60 / bpm) * 1000;

  state.tablaTimer = setInterval(() => {
    const idx = state.beatIndex % beats.length;
    highlightBeat(idx);
    playTablaHit(idx === 0);
    state.beatIndex += 1;
  }, msPerBeat);
}

function start() {
  ensureContext();
  state.beatIndex = 0;
  state.isPlaying = true;
  $('startStop').textContent = 'Stop Riyaz';

  scheduleTabla();
  startTanpuraLoop();
  playSwarmandalSweep();

  state.swarmandalTimer = setInterval(playSwarmandalSweep, 6200);
}

function stop() {
  state.isPlaying = false;
  $('startStop').textContent = 'Start Riyaz';
  clearInterval(state.tablaTimer);
  clearInterval(state.swarmandalTimer);
  state.tablaTimer = state.swarmandalTimer = null;
  stopTanpura();
  if (state.audioContext) state.audioContext.suspend();
  highlightBeat(-1);
}

function bindUi() {
  ['tempo', 'tablaVolume', 'swarmandalVolume'].forEach((id) => {
    $(id).addEventListener('input', () => {
      $(`${id}Value`).textContent = `${$(id).value}${id === 'tempo' ? ' BPM' : '%'}`;
      if (id === 'tempo' && state.isPlaying) {
        clearInterval(state.tablaTimer);
        scheduleTabla();
      }
    });
  });

  // Tanpura volume: live-update the gain node so changes are heard instantly.
  $('tanpuraVolume').addEventListener('input', () => {
    $('tanpuraVolumeValue').textContent = `${$('tanpuraVolume').value}%`;
    if (state.tanpuraGain) {
      state.tanpuraGain.gain.setTargetAtTime(
        gainFromPercent('tanpuraVolume') * 0.7,
        state.audioContext.currentTime,
        0.05
      );
    }
  });

  $('taalSelect').addEventListener('change', () => {
    renderBeatStrip();
    if (state.isPlaying) {
      state.beatIndex = 0;
    }
  });

  // Pitch change while playing → swap the tanpura sample seamlessly.
  $('pitchSelect').addEventListener('change', () => {
    if (state.isPlaying) startTanpuraLoop();
  });

  // Jod string only affects synthesis fallback (sample recordings include all strings).
  $('tanpuraJod').addEventListener('change', () => {
    if (state.isPlaying && !state.tanpuraSource) {
      state.tanpuraTimeouts.forEach(clearTimeout);
      state.tanpuraTimeouts = [];
      playEnhancedTanpuraCycle();
    }
  });

  $('startStop').addEventListener('click', async () => {
    if (!state.isPlaying) {
      start();
    } else {
      stop();
    }
  });
}

initSelectors();
bindUi();
