// Optional Cloré server. The app runs fully as a static site; this server adds:
//   • /api/ai     – proxies Groq with a server-side GROQ_API_KEY, so visitors get the
//                   AI stylist without bringing their own key (rate-limited per IP)
//   • /api/tryon  – forwards to a self-hosted Python try-on worker (PYTHON_TRYON_URL)
//   • serves the built app from ./dist with SPA fallback
import express from 'express'
import cors from 'cors'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const port = Number(process.env.PORT) || 3001
const GROQ_KEY = process.env.GROQ_API_KEY || process.env.VITE_GROQ_KEY || ''
const rawTryOn = process.env.PYTHON_TRYON_URL || ''
const tryOnUrl = rawTryOn ? (/^https?:\/\//.test(rawTryOn) ? rawTryOn : `http://${rawTryOn}`).replace(/\/$/, '') : ''
const ALLOWED_MODELS = new Set(['llama-3.3-70b-versatile', 'meta-llama/llama-4-scout-17b-16e-instruct'])
const RATE_LIMIT = Number(process.env.AI_RATE_LIMIT_PER_HOUR) || 40

const app = express()
app.disable('x-powered-by')
app.use(cors())
app.use(express.json({ limit: '20mb' }))

app.get(['/health', '/api/health'], (_, res) => res.json({ ok: true, ai: !!GROQ_KEY, tryon: !!tryOnUrl }))

// Tiny in-memory per-IP limiter for the shared AI key.
const hits = new Map()
function limited(ip) {
  const now = Date.now(), hour = 3600_000
  const arr = (hits.get(ip) || []).filter(t => now - t < hour)
  arr.push(now); hits.set(ip, arr)
  return arr.length > RATE_LIMIT
}

app.post('/api/ai', async (req, res) => {
  if (!GROQ_KEY) return res.status(503).json({ error: 'AI is not configured on this server.' })
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress
  if (limited(ip)) return res.status(429).json({ error: 'Hourly AI limit reached. Add your own free Groq key in Settings for unlimited use.' })
  const { model, messages, max_tokens, temperature, response_format } = req.body || {}
  if (!ALLOWED_MODELS.has(model) || !Array.isArray(messages)) return res.status(400).json({ error: 'Bad request' })
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${GROQ_KEY}` },
      body: JSON.stringify({ model, messages, max_tokens: Math.min(Number(max_tokens) || 1000, 2000), temperature, response_format }),
    })
    res.status(r.status).json(await r.json())
  } catch (e) {
    res.status(502).json({ error: `Upstream error: ${e.message}` })
  }
})

app.post('/api/tryon', async (req, res) => {
  if (!tryOnUrl) return res.status(503).json({ error: 'No try-on worker configured.' })
  try {
    const r = await fetch(`${tryOnUrl}/api/tryon`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req.body),
    })
    res.status(r.status).json(await r.json())
  } catch (e) {
    res.status(502).json({ error: e.message })
  }
})

app.use('/api', (_, res) => res.status(404).json({ error: 'Not found' }))

const dist = path.join(__dirname, 'dist')
if (fs.existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: '1h' }))
  const index = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
  app.get('*', (_, res) => res.type('html').send(index))
}

app.listen(port, () => console.log(`Cloré server on http://localhost:${port} (ai: ${!!GROQ_KEY}, tryon worker: ${tryOnUrl || 'none'})`))
