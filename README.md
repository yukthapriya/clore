# Cloré — AI Personal Stylist

> Outfits from the clothes you already own, an honest "should I buy it?" check, and virtual try-on. Free, private, no account.

**Live app → https://yukthapriya.github.io/clore/**

Cloré is an installable web app (PWA) that works on phone and desktop. Your wardrobe, looks and history are stored privately in your browser. Nothing goes to a Cloré server, because the app doesn't need one.

---

## Features

| | |
|---|---|
| **Today's look** | Each morning the home screen puts a complete outfit together from your wardrobe. It adapts to the live forecast (Open-Meteo) and to whether it's a workday or a weekend. One tap logs it as worn. |
| **Style me** | Pick an occasion (casual, work, date, outdoors, night out, travel) and a mood (classic, minimalist, bold, playful, cozy, sharp) and get three complete looks with a stylist tip and a colour story. Save the ones you like. |
| **Wardrobe** | Add pieces with your camera or by upload. Photos are auto-tagged: AI vision when it's available, otherwise colour extraction on the device. You can search, filter, sort by most/least worn or cost-per-wear, edit, delete and log wears. |
| **Should I buy it?** | Describe a piece or add a product photo. You get a 0–100 score, a verdict, the pieces it pairs with, how many new outfits it unlocks, the gap it fills, and a warning about near-duplicates. If you buy it, one tap adds it to your wardrobe. |
| **Virtual try-on** | Upload a full-body photo and try on any wardrobe piece. It uses the open-source [IDM-VTON](https://huggingface.co/spaces/yisol/IDM-VTON) model, called **straight from the browser** with no server to run. Results are saved to Looks. |
| **Looks & history** | Saved outfits, a day-by-day wear log, and a try-on gallery. |
| **Settings** | Optional Groq key (AI stylist), optional Hugging Face token (more try-on quota), weather location and °C/°F, JSON backup/restore, reset. |

### Two stylist engines

* **Cloré engine (built-in, always on).** A deterministic, rule-based stylist (`src/lib/stylist.js`). It scores combinations on colour harmony, formality for the occasion, season against the forecast, mood, and wear rotation. It works offline with no key, so the app is fully usable straight away.
* **AI stylist (optional).** Uses Groq (`llama-3.3-70b-versatile` for text, `llama-4-scout` for vision). It turns on when the user adds their own free key in Settings (the key stays in their browser), or when the app runs behind the optional server with `GROQ_API_KEY` set. If an AI call fails, the app falls back to the Cloré engine.

---

## Architecture

```
Browser (React + Vite PWA)
 ├─ IndexedDB ............ wardrobe, looks, wear log, try-ons, settings
 ├─ Open-Meteo ........... weather + city geocoding (no key)
 ├─ Groq API ............. AI stylist + photo auto-tagging (user's own key)  ─┐ optional
 ├─ /api/ai .............. same, via server.js with a shared key              ─┘
 └─ Hugging Face Space ... IDM-VTON try-on via @gradio/client
```

```
src/
├── App.jsx                 routes, sidebar (desktop) + bottom nav (mobile)
├── lib/
│   ├── store.jsx           state + IndexedDB persistence, export/import, v1 migration
│   ├── stylist.js          built-in outfit + purchase engine
│   ├── ai.js               Groq client, server detection, graceful fallback
│   ├── tryon.js            in-browser IDM-VTON (or server worker if present)
│   ├── colors.js           colour palette, harmony rules, dominant-colour extraction
│   ├── weather.js          Open-Meteo forecast + geocoding
│   ├── hooks.js, format.js, image.js, seed.js
├── components/             ui.jsx (Sheet, OutfitCard, ScoreRing…), ItemEditor.jsx
└── pages/                  Home, Wardrobe, Style, Looks, Shopping, TryOn, Settings, Onboarding
server.js                   optional Node server: /api/ai, /api/tryon, static hosting
vton_server.py              optional self-hosted try-on worker (gradio_client → IDM-VTON)
```

---

## Run locally

```bash
git clone https://github.com/yukthapriya/clore.git
cd clore
npm install
npm run dev          # http://localhost:5173
```

That's everything you need. To try the optional server (shared AI key, production build):

```bash
npm run build
GROQ_API_KEY=gsk_... npm start      # http://localhost:3001
```

`npm run lint` runs ESLint.

## Deploy

**GitHub Pages (default).** `.github/workflows/deploy.yml` lints, builds with `BASE_PATH=/clore/`, and publishes `dist/` to the `gh-pages` branch on every push to `main`. In *Settings → Pages*, the source should be **Deploy from a branch → `gh-pages` / root**. Deep links work through a generated `404.html` redirect.

**Render / any Node host.** `render.yaml` defines a single web service (`npm ci && npm run build`, then `npm start`). Set `GROQ_API_KEY` to give every visitor the AI stylist. It's rate-limited per IP; `AI_RATE_LIMIT_PER_HOUR` defaults to 40.

**Self-hosted try-on worker (optional).** Run `pip install -r requirements.txt && python vton_server.py`, then set `PYTHON_TRYON_URL` on the Node server. The app sends try-ons there instead of calling Hugging Face from the browser.

---

## Privacy

* All your data lives in your browser's IndexedDB. Export a backup from Settings to move it between devices.
* API keys are stored only in your browser. They are sent only to the provider they belong to, and they are never included in exports.
* Try-on photos are sent to the public IDM-VTON Space on Hugging Face for processing.

## Roadmap

- [ ] Optional cloud sync (Supabase) across devices
- [ ] Paste a product URL in "Should I buy it?"
- [ ] Packing lists for trips from the forecast at the destination
- [ ] Calendar heatmap and wardrobe analytics

---

**Yuktha Priya** · [github.com/yukthapriya](https://github.com/yukthapriya)

*Cloré — dress like the main character.*
