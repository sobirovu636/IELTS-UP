# IELTS Up

> **Computer Programming course project (C++):** the console program **IELTS Up Trainer** and the C++ scoring engine are in [`cpp/`](cpp/README.md).
> Build: `cd cpp/trainer && make && ./trainer` · Tests: `make test` (38 tests).
> Author: Ulugbek Sobirov (individual project).

IELTS preparation with an AI tutor. Reading practice by question type (every answer proven by a quote from the passage), an AI tutor that sees the question you're on, an essay checker for Writing Task 1 and 2, and honest band estimates.

**Stack:** React 19 + Vite + TypeScript + Tailwind CSS v4 · Express 5 · Postgres (Neon) via a tiny kv layer · Gemini with a fallback chain (Groq, NVIDIA, Mistral, OpenRouter, SambaNova, Cloudflare).

## Run locally

```bash
npm install
cp .env.example .env        # add GEMINI_API_KEY at least
npm run build
node --env-file=.env server/index.js   # http://localhost:3000
```

For live reload, run `npm run server` (API on :3000) and `npm run dev` (Vite on :5173, proxies /api) in two terminals.

## Scripts

| Command | What it does |
|---|---|
| `npm run build` | Type-check and build the front end to `dist/` |
| `npm start` | Serve `dist/` and `/api` on `PORT` |
| `npm run check` | Validate the question bank (answers, verbatim evidence, word limits) |
| `node scripts/seed-bank.mjs` | Rebuild `public/bank/reading.json` from `scripts/bank-source.mjs` |

## Demo build (no server)

`VITE_DEMO=1 npx vite build --outDir dist-demo` builds a static version where the API runs in the browser (localStorage) and the tutor gives scripted answers. Useful for sharing a preview before the app is deployed.

## Deploy on Render

1. Render → New → Blueprint → pick this repo (uses `render.yaml`).
2. Create a Neon project and paste the pooled connection string into `DATABASE_URL`.
3. Add `GEMINI_API_KEY` (and any backup keys). `JWT_SECRET` is generated for you.
4. Optional Google sign-in: create an OAuth Web client, add `https://<your-app>.onrender.com` as an authorised JavaScript origin, and set `GOOGLE_CLIENT_ID`.

Without `DATABASE_URL` the app stores data in JSON files, which Render's free plan wipes on every deploy.

## Brand

Name lives in `shared/brand.js`. Palette tokens are in `src/index.css`:

| Token | Hex | Use |
|---|---|---|
| Ultraviolet `--color-ultraviolet` | `#5B3DF5` | Primary: buttons, links, gauge needle (white text 6.1:1) |
| Glow `--color-glow` | `#A594FF` | Brand text on dark (7.2:1 on plum) |
| Zest lime `--color-zest` | `#D4FF3A` | Accent fill only, never text on white |
| Midnight plum `--color-plum` | `#17112E` | Dark hero, dark mode |

## Project layout

```
shared/brand.js          product name (one-file rename)
server/index.js          Express app, /api routes, static dist/
server/kv.js             get/set/del/list over Postgres or JSON files
server/ai.js             Gemini models, cooldowns, 10 s first-words timeout, prompts
server/backups.js        OpenAI-compatible backup providers
scripts/                 question bank source, seed and checker
src/landing/             landing page
src/auth/                sign in / sign up (+ Google)
src/app/                 shell, onboarding, dashboard, practice, tutor, writing, settings
src/lib/                 api client, auth, progress store + sync, IELTS rules, markdown
```

## Status

Built: landing, auth, onboarding, dashboard with band gauge, Reading bank (18 original questions, 6 types), practice runner (split screen, timer, highlighter, saved, navigator, evidence), tutor chat (streaming, stop, copy, answer again, voice, photos), essay checker, mistakes, settings, light/dark.

Next: full Reading mock tests, more questions (200+ target), Listening, Speaking Lab, tutor memory.

IELTS is a registered trademark of the British Council, IDP IELTS and Cambridge University Press & Assessment. This project is not affiliated with or endorsed by them.

## C++ scoring engine

See [cpp/README.md](cpp/README.md) for the console Trainer program and how each part maps to the C++ course topics.

Answer checking, band tables, IELTS band rounding and word counts are written in C++
(`cpp/scoring.cpp`) and compiled to WebAssembly (`public/wasm/scoring.wasm`, about 4 KB).
The browser loads it at startup; `src/lib/engine.ts` is the bridge, and the TypeScript in
`src/lib/ielts.ts` is used as a fallback and as the reference.

```bash
npm run build:wasm   # needs clang++ with the wasm32 target (no Emscripten needed)
npm run test:wasm    # checks the C++ engine against the reference rules on every question
```

The compiled `.wasm` is committed, so the Render build does not need a C++ compiler.
