# SUPER AI YOUTUBE

**YOUR CHANNEL. YOUR AI. YOUR GROWTH.**

A strictly **zero-cost, free-first** multilingual Progressive Web App (PWA) for YouTube Shorts and long-form creators. Built with React 19, TypeScript, Tailwind CSS v4, Express, IndexedDB, FFmpeg.wasm, Canvas 2D, and free-tier Gemini AI.

---

## Zero-Cost Free-First Architecture ($0 Forever)

- **Zero Paid API Dependencies**: Does **not** require `YOUTUBE_API_KEY`, YouTube OAuth credentials, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, or any paid billing account.
- **Free-Tier Gemini Models Only**: Server routes use free-tier Gemini (`gemini-4-hydrogen` with automatic fallback to `gemini-3.5-flash-lite`) protected by a built-in rate-limit shield (`429` with clear retry guidance when free limits are reached).
- **Local IndexedDB Storage**: All projects, thumbnails, scripts, calendar items, autopilot tasks, growth reports, and imported YouTube Studio CSV analytics are stored locally in browser **IndexedDB** (with automatic fallback/migration from `localStorage`).
- **Browser-Based FFmpeg.wasm Video Processing**: Smart Video Editor trims MP4 clips, extracts MP3 audio, crops 9:16 vertical YouTube Shorts, captures HD PNG keyframes, and detects audio silence gaps 100% inside the browser at $0 server cost.
- **Free Browser Canvas Thumbnail Engine**: Generates and exports crisp 1280×720 (16:9) and 1080×1920 (9:16) PNG thumbnails offline with zero paid image API calls.
- **Optional Firebase Spark Free Sync**: Cross-device Google sign-in via Firebase Spark Free Tier is completely optional; every core tool runs without signing in.
- **Installable Android & Desktop PWA**: Includes Web App Manifest, Workbox service worker, offline fallback, maskable icons, and one-tap Install App prompt.

---

## Included 16 Creator Modules

1. **AI Creator Brain** — Goal-aligned strategy pillars, video topics, and 7-day schedules.
2. **Viral Trend Radar** — Free-tier Google Search Grounding separating verified web citations from AI predictions.
3. **One Click Video Factory** — Complete 15-part Shorts & long-form production pack + JSON/SRT export.
4. **Channel Analytics** — Zero-API YouTube Studio CSV importer + manual video logger + clearly labeled Demo Sandbox.
5. **Shorts Studio** — 9:16 vertical hooks, retention boosters, 15–180s scenes, captions, and SEO.
6. **Long Video Studio** — 16:9 chapters, timestamps, B-roll shot lists, full scripts, and SRT subtitles.
7. **Smart Video Editor** — Browser FFmpeg.wasm trimming, 9:16 Shorts cropping, MP3 extraction, frame capture, Web Audio silence detection, and AI Cut Advisor.
8. **Thumbnail Lab** — Free browser Canvas 2D HD thumbnail builder + AI A/B concepts.
9. **SEO Master** — Free-tier AI titles, descriptions, tags, hashtags, and search-intent checks.
10. **Global Language Studio** — Multilingual localization across 20+ world languages (including RTL scripts).
11. **Content DNA Scanner** — Originality checks and anti-repetition recommendations.
12. **Copyright Risk Assistant** — Advisory risk checks for audio, footage, and images.
13. **Creator Autopilot** — Daily/weekly focus tasks persisted in IndexedDB.
14. **Growth Report** — Combines measured workspace & imported Studio CSV data with AI recommendations.
15. **Content Calendar** — Publishing schedule tracker with status updates.
16. **Settings & Account** — Profile preferences, real IndexedDB storage meter, theme switch, and PWA install.

---

## Local Development ($0)

```bash
npm install
cp .env.example .env
# Add your free Google AI Studio GEMINI_API_KEY in .env (optional for local-only tools)
npm run dev
```

App runs on `http://localhost:3000`.

### Environment Variables

Only **one** free-tier environment variable is used on the server:

- `GEMINI_API_KEY` *(Free tier from Google AI Studio)* — Powers AI generation routes server-side. Never exposed to the browser. Even without it, all local browser tools (FFmpeg.wasm Editor, Canvas Thumbnail Lab, IndexedDB Projects, CSV Analytics, Calendar) continue working at $0.

---

## Zero-Cost Deployment Guides

### Option 1: Render.com Free Tier (Recommended for Full-Stack AI + PWA — $0/mo)

This repository includes a ready-to-use `render.yaml` Blueprint:

1. Push this project to a GitHub repository.
2. Open [Render.com](https://render.com) → **New → Blueprint** and connect your repository.
3. Set your free `GEMINI_API_KEY` when prompted (leave plan set to **`free`**).
4. Render automatically runs `npm install && npm run build` and starts Express via `npm start` (`node server.ts`).
5. Open your HTTPS `.onrender.com` URL on Android Chrome and tap **Install App** to install the PWA.

### Option 2: Vercel Free Hobby Tier (Static Offline-First PWA — $0/mo)

This repository includes `vercel.json` configured with Vite SPA rewrites and Service Worker cache headers:

1. Import your GitHub repository in [Vercel](https://vercel.com) (Hobby Free plan).
2. Vercel auto-detects `npm run build` → `dist/`.
3. All offline-capable browser tools (FFmpeg.wasm Editor, Canvas Thumbnail Lab, IndexedDB Storage, CSV Analytics, Calendar) work immediately at $0. *(Note: To also host the Express `/api/ai/*` proxy at $0, deploy the server on Render Free Tier using Option 1.)*

### Option 3: Local / Self-Hosted Production Build

```bash
npm run build
NODE_ENV=production npm start
```
