<div align="center">

<a href="https://yukthapriya.github.io/clore/"><img src="docs/banner.svg" alt="Cloré — your AI personal stylist" width="100%"></a>

<br>

<a href="https://yukthapriya.github.io/clore/"><img src="https://img.shields.io/badge/Open_the_app-1A1A1A?style=for-the-badge&logo=googlechrome&logoColor=F7F4EF" alt="Open the app"></a>
&nbsp;
<a href="#-run-it-locally"><img src="https://img.shields.io/badge/Run_locally-E8C5B0?style=for-the-badge&logo=npm&logoColor=1A1A1A" alt="Run locally"></a>

<br><br>

<img src="https://img.shields.io/github/deployments/yukthapriya/clore/github-pages?label=live&style=flat-square&color=6F8462" alt="Deployment status">
<img src="https://img.shields.io/badge/PWA-installable-8B7355?style=flat-square" alt="Installable PWA">
<img src="https://img.shields.io/badge/no_account-private_by_design-8B7355?style=flat-square" alt="Private by design">
<img src="https://img.shields.io/badge/React-18-1A1A1A?style=flat-square&logo=react" alt="React 18">
<img src="https://img.shields.io/badge/Vite-5-1A1A1A?style=flat-square&logo=vite" alt="Vite 5">

<br><br>

### Cloré turns the clothes you already own into outfits you'll actually wear.

It suggests a look each morning based on the weather, honestly tells you whether that new jacket is worth buying, and lets you try it on before you do.<br>
**Free. No sign-up. Your wardrobe never leaves your browser.**

<br>

<img src="docs/hero.jpg" alt="Cloré on desktop and mobile" width="100%">

</div>

<br>

## ✦ What it does

<table>
<tr>
<td width="50%" valign="top">

### ☀️ Today's look
Each morning, Cloré puts together a complete outfit from your wardrobe. It checks the **live forecast** and whether it's a workday or the weekend. One tap logs it as worn.

</td>
<td width="50%" valign="top">

### ✨ Style me
Pick an occasion (work, date night, travel…) and a mood (minimalist, bold, cozy…) and get **three complete looks**, each with a stylist tip and a note on why the colours work.

</td>
</tr>
<tr>
<td valign="top">

### 👗 A wardrobe that knows itself
Snap a photo and Cloré **auto-tags the colour, category and style**. Track how often you wear each piece, see **cost per wear**, and rediscover what you've forgotten.

</td>
<td valign="top">

### 🛍️ Should I buy it?
Describe a piece or upload a product photo. You get a **0–100 score**, the pieces it pairs with, how many new outfits it unlocks, and an honest flag if you already own something like it.

</td>
</tr>
<tr>
<td valign="top">

### 🪄 Virtual try-on
Upload a full-body photo and see any piece **on you**. It uses the open-source IDM-VTON diffusion model, called directly from the browser, so there's no server to run.

</td>
<td valign="top">

### 🔒 Private by design
Everything is stored in your browser's IndexedDB. There's no account and no tracking. You can export a backup any time, and API keys are never included in exports.

</td>
</tr>
</table>

<br>

<div align="center">
<img src="docs/mobile.jpg" alt="Cloré on mobile: home, style suggestions and purchase check" width="100%">
<sub><i>Designed mobile-first and installable as an app. On desktop it switches to a sidebar layout.</i></sub>
</div>

<br>

## ✦ Two stylists, one app

Cloré always works, even offline and with no API key, because it ships with its own stylist. Plug in AI when you want more.

| | **Cloré engine** · built in | **AI stylist** · optional |
|---|---|---|
| **How** | Rule-based scoring of colour harmony, formality for the occasion, season against the forecast, mood, and wear rotation | Groq `llama-3.3-70b` for styling, `llama-4-scout` vision for photos |
| **Needs** | Nothing | A free Groq key, kept in your browser, or a server key |
| **Speed** | Instant, offline | About 1 second |
| **Fallback** | — | Falls back to the Cloré engine automatically if a request fails |

<table>
<tr>
<td width="50%"><img src="docs/style.jpg" alt="Style me: three looks for date night"></td>
<td width="50%"><img src="docs/shop.jpg" alt="Should I buy it: a 97/100 Great Buy verdict"></td>
</tr>
<tr>
<td align="center"><sub><b>Style me:</b> three complete looks from your own wardrobe</sub></td>
<td align="center"><sub><b>Should I buy it?:</b> an honest score before you check out</sub></td>
</tr>
</table>

<br>

## ✦ How it fits together

```mermaid
flowchart LR
    U([You]) --> APP["Cloré PWA<br/>React + Vite"]
    APP <--> DB[("IndexedDB<br/>wardrobe · looks · history")]
    APP --> ENG["Cloré engine<br/>colour · formality · season · mood"]
    APP -.optional.-> GROQ["Groq AI<br/>styling + vision tagging"]
    APP --> WX["Open-Meteo<br/>live forecast"]
    APP --> VTON["IDM-VTON on Hugging Face<br/>virtual try-on"]
    APP -.self-host.-> SRV["server.js<br/>shared AI key · try-on worker"]
```

<details>
<summary><b>Project structure</b></summary>

```
src/
├── App.jsx                 routes · sidebar (desktop) · bottom nav (mobile)
├── lib/
│   ├── store.jsx           state + IndexedDB persistence, backup/restore, v1 migration
│   ├── stylist.js          built-in outfit + purchase engine
│   ├── ai.js               Groq client, server detection, graceful fallback
│   ├── tryon.js            in-browser IDM-VTON via @gradio/client
│   ├── colors.js           palette, harmony rules, dominant-colour extraction
│   └── weather.js          Open-Meteo forecast + geocoding
├── components/             OutfitCard, ItemEditor, GarmentArt, Sheet, ScoreRing…
└── pages/                  Home · Wardrobe · Style · Looks · Shop · Try-on · Settings
server.js                   optional Node server: /api/ai, /api/tryon, static hosting
vton_server.py              optional self-hosted try-on worker
```

</details>

<br>

## ✦ Run it locally

```bash
git clone https://github.com/yukthapriya/clore.git
cd clore
npm install
npm run dev            # → http://localhost:5173
```

That's all you need. There are no keys and no Python. Optional extras:

```bash
# Give every visitor the AI stylist (rate-limited per IP)
npm run build && GROQ_API_KEY=gsk_... npm start      # → http://localhost:3001

# Lint
npm run lint
```

## ✦ Deploy

| Where | How |
|---|---|
| **GitHub Pages** *(live)* | Every push to `main` triggers [`deploy.yml`](.github/workflows/deploy.yml), which lints, builds and publishes to `gh-pages`. Links to inner pages work through a generated `404.html`. |
| **Render / any Node host** | [`render.yaml`](render.yaml) runs `npm run build` then `npm start`. Set `GROQ_API_KEY` to share the AI stylist, and optionally `AI_RATE_LIMIT_PER_HOUR` (default 40). |
| **Self-hosted try-on** | `pip install -r requirements.txt && python vton_server.py`, then set `PYTHON_TRYON_URL` on the Node server. |

## ✦ Built with

<p>
<img src="https://img.shields.io/badge/React-1A1A1A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React">
<img src="https://img.shields.io/badge/Vite-1A1A1A?style=for-the-badge&logo=vite&logoColor=FFD62E" alt="Vite">
<img src="https://img.shields.io/badge/PWA-1A1A1A?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA">
<img src="https://img.shields.io/badge/IndexedDB-1A1A1A?style=for-the-badge&logo=databricks&logoColor=E8C5B0" alt="IndexedDB">
<img src="https://img.shields.io/badge/Groq-1A1A1A?style=for-the-badge&logo=lightning&logoColor=F55036" alt="Groq">
<img src="https://img.shields.io/badge/Hugging_Face-1A1A1A?style=for-the-badge&logo=huggingface&logoColor=FFD21E" alt="Hugging Face">
<img src="https://img.shields.io/badge/Node.js-1A1A1A?style=for-the-badge&logo=nodedotjs&logoColor=5FA04E" alt="Node.js">
<img src="https://img.shields.io/badge/GitHub_Actions-1A1A1A?style=for-the-badge&logo=githubactions&logoColor=2088FF" alt="GitHub Actions">
</p>

## ✦ Roadmap

- [x] Wardrobe with photo auto-tagging, wear tracking and cost-per-wear
- [x] Weather-aware outfits, built-in stylist engine, optional AI
- [x] "Should I buy it?" with photo support
- [x] In-browser virtual try-on
- [x] Installable PWA with backup/restore
- [ ] Optional cloud sync across devices (Supabase)
- [ ] Paste a product URL into "Should I buy it?"
- [ ] Trip packing lists from the forecast at your destination
- [ ] Wear heatmap and wardrobe analytics

<br>

## ✦ About the creator

<table>
<tr>
<td width="120" valign="top">
<a href="https://github.com/yukthapriya"><img src="https://github.com/yukthapriya.png" width="100" style="border-radius:50%" alt="Yuktha Priya"></a>
</td>
<td valign="top">

### Yuktha Priya

I built Cloré to answer the question I ask myself every morning: *what should I wear today?* It combines product design, a hand-tuned styling engine and generative AI in an app that respects your privacy.

<a href="https://github.com/yukthapriya"><img src="https://img.shields.io/badge/GitHub-yukthapriya-1A1A1A?style=flat-square&logo=github" alt="GitHub"></a>
<a href="https://yukthapriya.github.io/clore/"><img src="https://img.shields.io/badge/Live_demo-Cloré-E8C5B0?style=flat-square&logo=googlechrome&logoColor=1A1A1A" alt="Live demo"></a>

</td>
</tr>
</table>

<br>

<div align="center">
<sub>If Cloré made your morning easier, a ⭐ helps others find it.</sub>
<br><br>
<i>Cloré — dress like the main character.</i>
</div>
