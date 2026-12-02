// Named fashion colours, their hex values and a coarse "family" used for harmony rules.
export const COLORS = {
  white: { hex: '#F8F8F6', family: 'neutral' },
  ivory: { hex: '#F4EFE1', family: 'neutral' },
  cream: { hex: '#EFE6D2', family: 'neutral' },
  beige: { hex: '#D9C7A7', family: 'neutral' },
  camel: { hex: '#C19A6B', family: 'earth' },
  tan: { hex: '#C8A27A', family: 'earth' },
  khaki: { hex: '#BDB38A', family: 'earth' },
  brown: { hex: '#6B4A33', family: 'earth' },
  chocolate: { hex: '#4A2F22', family: 'earth' },
  olive: { hex: '#6B6B3A', family: 'earth' },
  rust: { hex: '#A5512C', family: 'warm' },
  grey: { hex: '#9A9A9A', family: 'neutral' },
  gray: { hex: '#9A9A9A', family: 'neutral' },
  charcoal: { hex: '#3A3A3C', family: 'neutral' },
  black: { hex: '#151515', family: 'neutral' },
  navy: { hex: '#1F2A44', family: 'neutral' },
  indigo: { hex: '#2E3A6B', family: 'cool' },
  denim: { hex: '#4A6A94', family: 'cool' },
  'light blue': { hex: '#A9C6E3', family: 'cool' },
  blue: { hex: '#2F5DA8', family: 'cool' },
  teal: { hex: '#1F6F6F', family: 'cool' },
  green: { hex: '#3E7B4F', family: 'cool' },
  sage: { hex: '#9CAF88', family: 'earth' },
  'forest green': { hex: '#2C4A32', family: 'earth' },
  emerald: { hex: '#1E7F5C', family: 'cool' },
  red: { hex: '#B3261E', family: 'warm' },
  burgundy: { hex: '#6D1F2C', family: 'warm' },
  pink: { hex: '#E7A1B0', family: 'warm' },
  blush: { hex: '#E8C5B0', family: 'warm' },
  orange: { hex: '#E07B39', family: 'warm' },
  yellow: { hex: '#E8C547', family: 'warm' },
  mustard: { hex: '#C9A227', family: 'warm' },
  purple: { hex: '#6A4C93', family: 'cool' },
  lavender: { hex: '#B9A7D6', family: 'cool' },
  champagne: { hex: '#E9D8B8', family: 'neutral' },
  gold: { hex: '#C9A54C', family: 'warm' },
  silver: { hex: '#C0C0C0', family: 'neutral' },
}

export const colorHex = (name = '') => COLORS[name.toLowerCase().trim()]?.hex || '#B8AFA3'
export const colorFamily = (name = '') => COLORS[name.toLowerCase().trim()]?.family || 'neutral'

// Simple, well-known pairings beyond "neutrals go with everything".
const GOOD_PAIRS = [
  ['navy', 'camel'], ['navy', 'white'], ['navy', 'cream'], ['navy', 'burgundy'], ['navy', 'rust'],
  ['black', 'white'], ['black', 'camel'], ['black', 'red'], ['black', 'champagne'],
  ['charcoal', 'camel'], ['charcoal', 'blush'], ['olive', 'cream'], ['olive', 'navy'], ['olive', 'rust'],
  ['indigo', 'white'], ['indigo', 'cream'], ['indigo', 'camel'], ['denim', 'white'], ['light blue', 'navy'],
  ['light blue', 'beige'], ['sage', 'cream'], ['sage', 'white'], ['burgundy', 'grey'], ['blush', 'grey'],
  ['rust', 'cream'], ['mustard', 'navy'], ['forest green', 'camel'], ['lavender', 'grey'],
]
const pairKey = (a, b) => [a, b].sort().join('|')
const GOOD_SET = new Set(GOOD_PAIRS.map(([a, b]) => pairKey(a, b)))

/** Harmony score between two colours, 0 (clash) – 1 (great). */
export function colorHarmony(a, b) {
  a = a.toLowerCase(); b = b.toLowerCase()
  if (a === b) return 0.7
  if (GOOD_SET.has(pairKey(a, b))) return 1
  const fa = colorFamily(a), fb = colorFamily(b)
  if (fa === 'neutral' || fb === 'neutral') return 0.85
  if (fa === fb) return 0.65
  if ((fa === 'earth' && fb !== 'cool') || (fb === 'earth' && fa !== 'cool')) return 0.6
  return 0.35 // warm + cool brights
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Nearest named colour to an RGB triple. */
export function nearestColorName([r, g, b]) {
  let best = 'grey', bestD = Infinity
  for (const [name, { hex }] of Object.entries(COLORS)) {
    if (name === 'gray') continue
    const [cr, cg, cb] = hexToRgb(hex)
    // weighted euclidean (rough perceptual)
    const d = 2 * (r - cr) ** 2 + 4 * (g - cg) ** 2 + 3 * (b - cb) ** 2
    if (d < bestD) { bestD = d; best = name }
  }
  return best
}

/** Extract up to two dominant colour names from an image data URL (ignores near-white backgrounds at the border). */
export async function dominantColors(dataUrl) {
  const img = await new Promise((res, rej) => {
    const i = new Image(); i.crossOrigin = 'anonymous'
    i.onload = () => res(i); i.onerror = rej; i.src = dataUrl
  })
  const size = 64
  const c = document.createElement('canvas'); c.width = size; c.height = size
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, size, size)
  const { data } = ctx.getImageData(0, 0, size, size)
  // Sample border to guess background
  const border = []
  for (let i = 0; i < size; i++) for (const [x, y] of [[i, 0], [i, size - 1], [0, i], [size - 1, i]]) {
    const o = (y * size + x) * 4; border.push([data[o], data[o + 1], data[o + 2]])
  }
  const bg = border.reduce((acc, p) => acc.map((v, k) => v + p[k] / border.length), [0, 0, 0])
  const counts = {}
  for (let y = 8; y < size - 8; y++) for (let x = 8; x < size - 8; x++) {
    const o = (y * size + x) * 4
    const p = [data[o], data[o + 1], data[o + 2]]
    const dBg = Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2])
    if (dBg < 40) continue
    const n = nearestColorName(p)
    counts[n] = (counts[n] || 0) + 1
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
  if (!sorted.length) return [nearestColorName(bg)]
  const total = sorted.reduce((s, [, v]) => s + v, 0)
  return sorted.filter(([, v], i) => i === 0 || v / total > 0.22).slice(0, 2).map(([n]) => n)
}
