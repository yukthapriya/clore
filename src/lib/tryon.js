// Virtual try-on.
// Default: runs IDM-VTON on Hugging Face directly from the browser via @gradio/client —
// no server needed. If a Cloré server with a try-on worker is present, that is used instead.

import { detectServer } from './ai.js'
import { urlToBlob, fileToDataUrl, compressImage } from './image.js'

export const TRYON_SPACE = 'yisol/IDM-VTON'

const DESC = { top: 'a top', bottom: 'a pair of trousers', dress: 'a dress', outerwear: 'a jacket' }

async function viaServer({ personDataUrl, garmentDataUrl, category }) {
  const res = await fetch(`${import.meta.env.BASE_URL}api/tryon`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ modelImage: personDataUrl, garmentImage: garmentDataUrl, category }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Try-on failed')
  return data.output
}

async function viaBrowser({ personDataUrl, garmentDataUrl, category, name, hfToken, onStatus }) {
  onStatus?.('Connecting to the try-on model…')
  const { Client, handle_file } = await import('@gradio/client')
  const client = await Client.connect(TRYON_SPACE, hfToken ? { hf_token: hfToken } : {})
  const [person, garment] = await Promise.all([urlToBlob(personDataUrl), urlToBlob(garmentDataUrl)])
  const job = client.submit('/tryon', {
    dict: { background: handle_file(person), layers: [], composite: null },
    garm_img: handle_file(garment),
    garment_des: name ? `${name}` : (DESC[category] || 'a clothing item'),
    is_checked: true,
    is_checked_crop: false,
    denoise_steps: 30,
    seed: 42,
  })
  for await (const msg of job) {
    if (msg.type === 'status') {
      if (msg.stage === 'error') {
        const m = msg.message || 'The try-on model returned an error.'
        throw new Error(/quota|ZeroGPU|exceeded/i.test(m)
          ? 'The free GPU quota for this session is used up. Add a free Hugging Face token in Settings, or try again later.'
          : m)
      }
      if (msg.queue && msg.position != null) onStatus?.(`In queue — position ${msg.position + 1}${msg.eta ? `, ~${Math.round(msg.eta)}s` : ''}`)
      else if (msg.stage === 'pending') onStatus?.('Rendering your look…')
    }
    if (msg.type === 'data') {
      const out = msg.data?.[0]
      const url = typeof out === 'string' ? out : out?.url
      if (!url) throw new Error('The model returned no image.')
      onStatus?.('Finishing up…')
      const blob = await urlToBlob(url)
      return compressImage(await fileToDataUrl(blob), 1024, 0.9)
    }
  }
  throw new Error('Try-on ended without a result.')
}

export async function runTryOn(opts) {
  const server = await detectServer()
  if (server?.tryon) return viaServer(opts)
  return viaBrowser(opts)
}
