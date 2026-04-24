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
  tanpuraTimer: null,
  audioContext: null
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

function ensureContext() {
  if (!state.audioContext) {
    state.audioContext = new AudioContext();
  }
}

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

function playTanpuraCycle() {
  const sa = getSelectedSa();
  const jod = $('tanpuraJod').value;
  const tanpuraVol = gainFromPercent('tanpuraVolume');
  const stringPattern = [sa, sa / 2, sa * noteRatios[jod], sa];

  stringPattern.forEach((freq, idx) => {
    setTimeout(() => playPluck(freq, 2.4, tanpuraVol * 0.55), idx * 550);
  });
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
  playTanpuraCycle();
  playSwarmandalSweep();

  state.tanpuraTimer = setInterval(playTanpuraCycle, 2200);
  state.swarmandalTimer = setInterval(playSwarmandalSweep, 6200);
}

function stop() {
  state.isPlaying = false;
  $('startStop').textContent = 'Start Riyaz';
  [state.tablaTimer, state.tanpuraTimer, state.swarmandalTimer].forEach((timer) => clearInterval(timer));
  state.tablaTimer = state.tanpuraTimer = state.swarmandalTimer = null;
  highlightBeat(-1);
}

function bindUi() {
  ['tempo', 'tanpuraVolume', 'tablaVolume', 'swarmandalVolume'].forEach((id) => {
    $(id).addEventListener('input', () => {
      $(`${id}Value`).textContent = `${$(id).value}${id === 'tempo' ? ' BPM' : '%'}`;
      if (id === 'tempo' && state.isPlaying) {
        clearInterval(state.tablaTimer);
        scheduleTabla();
      }
    });
  });

  $('taalSelect').addEventListener('change', () => {
    renderBeatStrip();
    if (state.isPlaying) {
      state.beatIndex = 0;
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
