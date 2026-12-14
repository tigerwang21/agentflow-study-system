# AgentFlow Study PWA

Mobile-first iPhone Progressive Web App (Next.js App Router, static export `output: 'export'`, TypeScript, Tailwind CSS) for the AgentFlow incremental learning system.

## Features

- Demo Mode works immediately with 6 Agent Development modules, 4 sample concept cards, 1 audio track, and 5 spaced-repetition quiz questions.
- Google Drive Sync connects via Google Identity Services (GIS) and Drive REST API v3 to `_StudyApp/` (`curriculum.json`, `quiz_bank.json`, `study_state.json`, `lessons/*.md`, and `media/*`).
- Offline commute cache persists lessons, quiz bank, media blobs, and queued `study_state.json` updates in IndexedDB via `idb-keyval`, syncing automatically when back online.
- iOS standalone mode includes `public/manifest.json`, `180x180` / `192x192` / `512x512` PNG icons, Apple PWA meta tags, safe-area padding, and an Add-to-Home-Screen banner.
- Four-tab interface covers `Today` (15-minute daily loop and streak), `Media` (`1x`/`1.25x`/`1.5x`/`2x` speed, `-15s`/`+30s` skip, Media Session lock-screen controls), `Path` (6-module curriculum), and `Quiz` (SM-2 spaced-repetition scheduler).

## 1. Google Cloud OAuth setup

1. Open the [Google Cloud Console](https://console.cloud.google.com/) and create or select a project (`AgentFlow Study`).
2. Enable the **Google Drive API** under **APIs & Services > Library**.
3. Configure the **OAuth consent screen**:
   - Choose **External**, set the app name to `AgentFlow Study`, and add your support email.
   - Add scopes `https://www.googleapis.com/auth/drive.file` and `https://www.googleapis.com/auth/drive.readonly`.
   - Under **Test users**, add your Google account email whilst the app is in Testing status.
4. Under **Credentials > Create Credentials > OAuth client ID**:
   - Application type: **Web application**.
   - **Authorised JavaScript origins**:
     - `http://localhost:3000` (for local development)
     - `https://<your-github-username>.github.io` (for GitHub Pages, with no trailing slash or path)
   - Copy the generated **Client ID**.

## 2. Local development

```bash
cd pwa
npm install
cp .env.local.example .env.local   # set NEXT_PUBLIC_GOOGLE_CLIENT_ID=...
npm run dev
```

Open `http://localhost:3000`. Click **Connect Drive** to authenticate, or explore immediately in **Demo Mode**.

## 3. GitHub Pages static deployment (recommended)

The repository includes [`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml), which builds `pwa/out/` with `NEXT_PUBLIC_BASE_PATH=/agentflow-study-system` and deploys directly to GitHub Pages.

1. Push the repository to GitHub (`https://github.com/<username>/agentflow-study-system`).
2. In GitHub **Settings > Pages**, set **Build and deployment > Source** to **GitHub Actions**.
3. In GitHub **Settings > Secrets and variables > Actions > Variables**, create a repository variable named `NEXT_PUBLIC_GOOGLE_CLIENT_ID` containing your OAuth Web Client ID.
4. Push to `main` (or trigger **Deploy PWA to GitHub Pages** under Actions).
5. Ensure `https://<username>.github.io` is listed under **Authorised JavaScript origins** in Google Cloud Console (Google Identity Services checks only the scheme + host origin, without `/agentflow-study-system`).
6. Open `https://<username>.github.io/agentflow-study-system/` in iPhone Safari, tap **Share > Add to Home Screen**, and launch AgentFlow in standalone mode.

## 4. Alternative static hosts (Vercel / Cloudflare Pages)

If deploying to a root subdomain (such as Cloudflare Pages or Vercel), omit `NEXT_PUBLIC_BASE_PATH` (leave it empty), set `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, run `npm run build` inside `pwa/`, publish `pwa/out/`, and add the root HTTPS origin to Google Cloud Console.
