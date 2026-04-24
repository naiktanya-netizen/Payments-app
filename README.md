# Daily Riyaz App

A browser-based riyaz companion with:

- Tanpura drone with selectable **Pancham / Shuddh Madhyam / Komal Madhyam** jod string
- Tabla theka engine with multiple taals
- Swarmandal sweeps (ascending/descending/up-down)
- Full 12-note pitch selection (defaults to **A# / Bb** for sharp singing)
- Individual volume controls for each instrument + global tempo control

## Run locally

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## UI you can use

1. Set **Base Pitch (Sa)** to `A# / Bb` (default).
2. Choose your **Taal** and set **Tempo**.
3. In **Tanpura**, choose `Pancham`, `Shuddh Madhyam`, or `Komal Madhyam` jod string.
4. Tune individual **Tanpura / Tabla / Swarmandal** volume sliders.
5. Click **Start Riyaz** to begin playback.

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Docker, Vercel, and Netlify deployment options.
## Testing

- Automated smoke test: `npm test`
- Manual audio/UI verification checklist: see [TESTING.md](./TESTING.md)

