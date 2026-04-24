# Testing Guide

## Quick checks (automated)

Run the smoke test:

```bash
npm test
```

What it verifies:
- local server starts
- home page responds and includes app title
- `app.js` and `styles.css` are reachable
- JavaScript syntax check passes (`node --check app.js`)

## Manual functional check (audio/UI)

1. Start server:

```bash
python3 -m http.server 8000
```

2. Open `http://localhost:8000`.
3. Confirm defaults:
   - Base pitch defaults to **A# / Bb**
   - Taal defaults to **Teentaal**
4. Click **Start Riyaz**:
   - Beat strip should animate beat-by-beat
   - Tabla pulse should follow tempo slider
   - Tanpura should drone continuously
   - Swarmandal should sweep periodically
5. Move each instrument volume slider and verify independent gain changes.
6. Change Tanpura jod string to Pancham/Shuddh Madhyam/Komal Madhyam and confirm tonal change.
7. Change tempo while running and confirm tabla speed updates.

## Deployment checks

### Docker

```bash
docker build -t daily-riyaz-app .
docker run --rm -p 8080:80 daily-riyaz-app
curl -I http://localhost:8080/
```

### Static hosting (Vercel/Netlify)

- Deploy and open site URL.
- Verify `index.html`, `app.js`, and `styles.css` return `200` in browser network tab.
- Run through the manual functional checklist above.
