# Deployment Guide (Daily Riyaz App)

Because this app is plain HTML/CSS/JS, deployment is straightforward.

## 1) Local run

```bash
python3 -m http.server 8000
```

Open: `http://localhost:8000`

## 2) Docker deployment

Build image:

```bash
docker build -t daily-riyaz-app .
```

Run container:

```bash
docker run --rm -p 8080:80 daily-riyaz-app
```

Open: `http://localhost:8080`

## 3) Vercel deployment

This repo includes `vercel.json` for direct static hosting.

```bash
npm i -g vercel
vercel --prod
```

## 4) Netlify deployment

This repo includes `netlify.toml`.

- Connect this repo in Netlify dashboard.
- Build command: *(none)*
- Publish directory: `.`

## Environment variables

No environment variables are required.
