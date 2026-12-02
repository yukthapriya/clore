// AI layer. Order of preference:
//   1. The user's own Groq key (stored only in this browser) → called directly.
//   2. A Cloré server with GROQ_API_KEY configured (self-hosted / Render) → /api/ai.
//   3. Built-in stylist engine (stylist.js) — always available, works offline.

import { generateOutfitsLocal, analyzePurchaseLocal, parseItemDescription } from './stylist.js'
import { weatherBrief } from './weather.js'
import { dominantColors } from './colors.js'

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
export const TEXT_MODEL = 'llama-3.3-70b-versatile'
export const VISION_MODEL = 'meta-llama/llama-4-scout-17b-16e-instruct'

let serverPromise = null
/** Detect an optional Cloré backend (same origin). Resolves to { ai, tryon } or null. */
export function detectServer() {
  if (!serverPromise) {
    serverPromise = fetch(`${import.meta.env.BASE_URL}api/health`, { headers: { Accept: 'application/json' } })
      .then(r => (r.ok && (r.headers.get('content-type') || '').includes('json') ? r.json() : null))
      .then(d => (d && d.ok ? { ai: !!d.ai, tryon: !!d.tryon } : null))
      .catch(() => null)
  }
  return serverPromise
}

export async function aiAvailable(settings) {
  if (settings?.groqKey) return 'key'
  const s = await detectServer()
  return s?.ai ? 'server' : null
}

async function chat(settings, { messages, model = TEXT_MODEL, json = true, maxTokens = 1500, temperature = 0.8 }) {
  const body = { model, messages, max_tokens: maxTokens, temperature, ...(json ? { response_format: { type: 'json_object' } } : {}) }
  let res
  if (settings?.groqKey) {
    res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.groqKey}` },
      body: JSON.stringify(body),
    })
  } else if ((await detectServer())?.ai) {
    res = await fetch(`${import.meta.env.BASE_URL}api/ai`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    })
  } else {
    throw new Error('NO_AI')
  }
  if (!res.ok) {
    let msg = `AI request failed (${res.status})`
    try { const e = await res.json(); msg = e.error?.message || e.error || msg } catch { /* ignore */ }
    if (res.status === 401) msg = 'Your Groq API key was rejected. Check it in Settings.'
    if (res.status === 429) msg = 'AI rate limit reached — try again in a minute.'
    throw new Error(msg)
  }
  const data = await res.json()
  const text = data.choices?.[0]?.message?.content || ''
  return json ? parseJson(text) : text
}

export function parseJson(text) {
  const cleaned = text.replace(/```json|```/g, '').trim()
  try { return JSON.parse(cleaned) } catch { /* fall through */ }
  const m = cleaned.match(/[[{][\s\S]*[\]}]/)
  if (m) return JSON.parse(m[0])
  throw new Error('The AI returned an unreadable response. Try again.')
}

export async function testKey(groqKey) {
  await chat({ groqKey }, { messages: [{ role: 'user', content: 'Reply with {"ok":true}' }], maxTokens: 20 })
  return true
}

const slim = (wardrobe) => wardrobe.map(({ id, name, category, colors, style, season }) => ({ id, name, category, colors, style, season }))

/** Returns { outfits, source: 'ai'|'local', notice? } */
export async function generateOutfits({ settings, wardrobe, occasion, mood, weather, unit }) {
  const local = () => generateOutfitsLocal({ wardrobe, occasion, mood, weather })
  const mode = await aiAvailable(settings)
  if (!mode) return { outfits: local(), source: 'local' }
  try {
    const w = weatherBrief(weather, unit)
    const out = await chat(settings, {
      messages: [
        { role: 'system', content: 'You are Cloré, a warm, sharp-eyed personal stylist. You only use items that exist in the given wardrobe. Always reply with JSON.' },
        { role: 'user', content: `Wardrobe (JSON):\n${JSON.stringify(slim(wardrobe))}\n\nOccasion: ${occasion}\nMood: ${mood}${w ? `\nWeather today: ${w}` : ''}\n\nCreate 3 distinct, complete outfits using ONLY wardrobe items (reference them by id). Each outfit should normally include footwear if available, and a layer if the weather calls for it.\nReturn {"outfits":[{"name":"2-4 word creative name","itemIds":["id",...],"vibe":"one sentence","tip":"one specific styling tip","colorStory":"why the colours work"}]}` },
      ],
    })
    const ids = new Set(wardrobe.map(i => i.id))
    const outfits = (out.outfits || out || [])
      .map(o => ({ ...o, itemIds: (o.itemIds || []).map(String).filter(id => ids.has(id)) }))
      .filter(o => o.itemIds.length >= 2)
      .map(o => ({ ...o, items: o.itemIds.map(id => wardrobe.find(i => i.id === id).name), source: 'ai' }))
    if (!outfits.length) throw new Error('empty')
    return { outfits: outfits.slice(0, 3), source: 'ai' }
  } catch (e) {
    return { outfits: local(), source: 'local', notice: e.message === 'empty' ? 'AI returned no usable outfits — showing Cloré engine picks.' : `${e.message} Showing Cloré engine picks instead.` }
  }
}

/** Returns analysis object with .source */
export async function analyzePurchase({ settings, description, imageDataUrl, wardrobe }) {
  let desc = description
  const mode = await aiAvailable(settings)
  if (!mode) {
    if (!desc && imageDataUrl) {
      const colors = await dominantColors(imageDataUrl)
      return { ...analyzePurchaseLocal({ wardrobe, parsed: { category: 'top', colors, style: ['casual'] }, description: '' }), notice: 'Without AI, Cloré guessed this is a top from the photo colours. Add a description for a better read.' }
    }
    return analyzePurchaseLocal({ description: desc, wardrobe })
  }
  try {
    if (imageDataUrl) {
      const tag = await tagGarment({ settings, imageDataUrl })
      desc = [desc, `${tag.colors.join(' ')} ${tag.name} (${tag.category}, ${tag.style.join(', ')})`].filter(Boolean).join(' — ')
    }
    const r = await chat(settings, {
      messages: [
        { role: 'system', content: 'You are Cloré, an honest personal stylist who helps people buy less but better. Always reply with JSON.' },
        { role: 'user', content: `The user is considering buying: "${desc}"\n\nTheir wardrobe:\n${JSON.stringify(slim(wardrobe))}\n\nReturn {"score":0-100 integer,"verdict":"Great Buy"|"Good Addition"|"Situational"|"Already Covered"|"Style Clash","pairsWell":["exact wardrobe item names", up to 4],"whyItWorks":"2 sentences","gaps":"one sentence on the gap it fills, or null","caution":"one honest concern, or null","outfitCount":integer estimate of new outfits it unlocks}` },
      ],
      maxTokens: 900,
    })
    return { ...r, score: Math.max(0, Math.min(100, Math.round(Number(r.score) || 0))), describedAs: desc, source: 'ai' }
  } catch (e) {
    if (!desc) throw e
    return { ...analyzePurchaseLocal({ description: desc, wardrobe }), notice: `${e.message} Showing Cloré engine analysis instead.` }
  }
}

/** Auto-tag a garment photo. Uses vision AI if available, else colour extraction. */
export async function tagGarment({ settings, imageDataUrl }) {
  const mode = await aiAvailable(settings)
  if (mode) {
    try {
      const r = await chat(settings, {
        model: VISION_MODEL,
        maxTokens: 300,
        temperature: 0.2,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: 'Identify the single main clothing item in this photo. Reply with JSON: {"name":"short descriptive name e.g. Olive Cotton Overshirt","category":"top|bottom|outerwear|dress|shoes|accessory","colors":["1-2 simple colour names"],"style":["1-2 of casual, smart_casual, formal, streetwear, minimalist, sporty, boho"],"season":["1-2 of spring, summer, fall, winter, all_season"]}' },
            { type: 'image_url', image_url: { url: imageDataUrl } },
          ],
        }],
      })
      if (r.name && r.category) return { ...r, colors: (r.colors || []).map(c => c.toLowerCase()), source: 'ai' }
    } catch { /* fall back */ }
  }
  const colors = await dominantColors(imageDataUrl).catch(() => [])
  return { name: '', category: null, colors, style: [], season: [], source: 'local' }
}

export { parseItemDescription }
