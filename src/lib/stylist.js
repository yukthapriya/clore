// Cloré's built-in stylist: a deterministic, rule-based engine that works offline and
// without any API key. The AI path (ai.js) is preferred when available; this is the
// always-on fallback and also powers the instant "Today's look" on the home screen.

import { COLORS, colorHarmony, colorFamily } from './colors.js'
import { tempBand } from './weather.js'

const STYLE_FORMALITY = { formal: 3, smart_casual: 2, minimalist: 2, casual: 1, boho: 1, streetwear: 1, sporty: 0 }
const OCCASION_FORMALITY = { casual: 1, work: 2.3, date: 2.2, outdoor: 0.5, party: 2, travel: 1 }

const formality = (item) => {
  const s = (item.style || []).map(x => STYLE_FORMALITY[x] ?? 1)
  return s.length ? s.reduce((a, b) => a + b, 0) / s.length : 1
}

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const daysSince = (iso) => iso ? (Date.now() - new Date(iso).getTime()) / 86400000 : 999

function seasonFit(item, band) {
  if (!band) return 0.5
  const s = item.season || ['all_season']
  if (s.includes('all_season')) return 0.7
  const want = { cold: ['winter', 'fall'], cool: ['fall', 'spring', 'winter'], mild: ['spring', 'fall', 'summer'], hot: ['summer', 'spring'] }[band]
  return s.some(x => want.includes(x)) ? 1 : 0.15
}

function moodFit(items, mood) {
  const colors = items.flatMap(i => i.colors || [])
  const fams = colors.map(colorFamily)
  const neutralShare = fams.filter(f => f === 'neutral').length / Math.max(1, fams.length)
  const styles = items.flatMap(i => i.style || [])
  const has = (s) => styles.includes(s)
  switch (mood) {
    case 'Minimalist': return neutralShare * 0.8 + (has('minimalist') ? 0.2 : 0)
    case 'Bold': return (1 - neutralShare) * 0.7 + (has('streetwear') ? 0.3 : 0)
    case 'Sharp': return Math.min(1, items.reduce((s, i) => s + formality(i), 0) / items.length / 3 + 0.1)
    case 'Cozy': return items.some(i => i.category === 'outerwear' || (i.season || []).includes('winter')) ? 0.9 : 0.3
    case 'Playful': return new Set(colors).size >= 3 ? 0.9 : 0.4 + (1 - neutralShare) * 0.4
    default: return 0.6 // Classic
  }
}

function harmonyOf(items) {
  const colors = items.map(i => (i.colors || [])[0]).filter(Boolean)
  if (colors.length < 2) return 0.7
  let s = 0, n = 0
  for (let i = 0; i < colors.length; i++) for (let j = i + 1; j < colors.length; j++) { s += colorHarmony(colors[i], colors[j]); n++ }
  return s / n
}

const ADJ = {
  Classic: ['Timeless', 'Easy', 'Polished', 'Heritage'],
  Minimalist: ['Quiet', 'Clean', 'Pared-back', 'Monochrome'],
  Bold: ['Statement', 'Loud', 'High-contrast', 'Fearless'],
  Playful: ['Sunny', 'Mix & Match', 'Off-duty', 'Spirited'],
  Cozy: ['Layered', 'Soft', 'Snug', 'Fireside'],
  Sharp: ['Tailored', 'Crisp', 'Boardroom', 'Precise'],
}
const NOUN = {
  casual: ['Weekend Edit', 'Errand Uniform', 'Coffee Run', 'Day Off'],
  work: ['Office Edit', 'Desk to Dinner', 'Meeting Uniform', 'Workday'],
  date: ['Date Night', 'Candlelit Edit', 'Dinner Look', 'Evening Out'],
  outdoor: ['Park Walk', 'Fresh Air Edit', 'Trail-adjacent', 'Market Day'],
  party: ['After Dark', 'Night Out', 'Late Edit', 'Party Pick'],
  travel: ['Carry-on Edit', 'Airport Uniform', 'City Break', 'Jet-set'],
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

function describe(outfit, occasion, mood, band, rnd) {
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)]
  const name = `${pick(ADJ[mood] || ADJ.Classic)} ${pick(NOUN[occasion] || NOUN.casual)}`
  const colors = [...new Set(outfit.flatMap(i => i.colors || []))]
  const neutrals = colors.filter(c => colorFamily(c) === 'neutral')
  const accents = colors.filter(c => colorFamily(c) !== 'neutral')
  const base = outfit.find(i => i.category === 'dress') || outfit.find(i => i.category === 'top')
  const layer = outfit.find(i => i.category === 'outerwear')
  const shoes = outfit.find(i => i.category === 'shoes')

  const vibe = [
    base ? `${base.name} anchors the look` : 'A balanced, easy combination',
    layer ? `, finished with the ${layer.name.toLowerCase()} for structure` : '',
    shoes ? ` and grounded by ${shoes.name.toLowerCase()}.` : '.',
  ].join('')

  const tips = [
    base?.category === 'top' && formality(base) >= 2 ? `Half-tuck the ${base.name.toLowerCase()} to keep it relaxed rather than stiff.` : null,
    layer ? `Wear the ${layer.name.toLowerCase()} open so the layer underneath still reads.` : null,
    outfit.some(i => i.category === 'bottom' && /denim|jean|chino/i.test(i.name)) ? 'A single cuff at the hem sharpens the line over your shoes.' : null,
    band === 'cold' ? 'Add a scarf in one of the outfit colours to tie it together and stay warm.' : null,
    band === 'hot' ? 'Push sleeves up and skip extra layers — let the fabrics breathe.' : null,
    mood === 'Bold' ? 'Keep accessories minimal so the colour does the talking.' : null,
    mood === 'Minimalist' ? 'Match your belt and shoe tone for an unbroken, quiet palette.' : null,
    'A watch or simple jewellery is all this needs.',
  ].filter(Boolean)

  let colorStory
  if (accents.length === 0) colorStory = `An all-neutral palette (${colors.join(', ')}) — effortless and impossible to get wrong.`
  else if (neutrals.length) colorStory = `${cap(neutrals.join(' and '))} keep things calm while ${accents.join(' and ')} adds interest.`
  else colorStory = `${cap(accents.join(' and '))} play off each other for a confident, colour-forward look.`

  return { name, vibe, tip: tips[0], colorStory }
}

/**
 * Build outfits from the wardrobe. Returns [{ name, itemIds, items(names), vibe, tip, colorStory }]
 */
export function generateOutfitsLocal({ wardrobe, occasion = 'casual', mood = 'Classic', weather = null, count = 3, seed = Date.now() }) {
  const rnd = mulberry32(seed % 2147483647)
  const band = tempBand(weather)
  const by = (cat) => wardrobe.filter(i => i.category === cat)
  const tops = by('top'), bottoms = by('bottom'), dresses = by('dress'), shoes = by('shoes'), outer = by('outerwear')
  const target = OCCASION_FORMALITY[occasion] ?? 1

  const bases = []
  for (const t of tops) for (const b of bottoms) bases.push([t, b])
  if (band !== 'cold') for (const d of dresses) bases.push([d])
  if (!bases.length) return []

  const scored = []
  for (const base of bases) {
    const shoeOpts = shoes.length ? shoes : [null]
    const needLayer = band === 'cold' || band === 'cool' || mood === 'Cozy'
    const outerOpts = needLayer && outer.length ? outer : [null, ...(band === 'hot' ? [] : outer)]
    for (const s of shoeOpts) for (const o of outerOpts) {
      const items = [...base, s, o].filter(Boolean)
      const form = items.reduce((a, i) => a + formality(i), 0) / items.length
      const formFit = 1 - Math.min(1, Math.abs(form - target) / 2)
      const season = items.reduce((a, i) => a + seasonFit(i, band), 0) / items.length
      const rotation = items.reduce((a, i) => a + Math.min(1, daysSince(i.lastWorn) / 14), 0) / items.length
      const score = harmonyOf(items) * 0.32 + formFit * 0.26 + season * 0.16 + moodFit(items, mood) * 0.14 + rotation * 0.06 + rnd() * 0.12
      scored.push({ items, score })
    }
  }
  scored.sort((a, b) => b.score - a.score)

  const chosen = []
  const used = new Map()
  for (const c of scored) {
    if (chosen.length >= count) break
    const overlap = c.items.filter(i => i.category !== 'shoes' && used.has(i.id)).length
    if (overlap > 1) continue
    if (chosen.some(x => x.items.map(i => i.id).sort().join() === c.items.map(i => i.id).sort().join())) continue
    chosen.push(c)
    c.items.forEach(i => used.set(i.id, true))
  }
  // If diversity filter was too strict, top up.
  for (const c of scored) { if (chosen.length >= count) break; if (!chosen.includes(c)) chosen.push(c) }

  return chosen.map(({ items }) => ({
    ...describe(items, occasion, mood, band, rnd),
    itemIds: items.map(i => i.id),
    items: items.map(i => i.name),
    source: 'local',
  }))
}

// ---------- "Should I buy it?" ----------

const CATEGORY_WORDS = {
  top: ['shirt', 'tee', 't-shirt', 'blouse', 'top', 'sweater', 'jumper', 'knit', 'polo', 'turtleneck', 'cardigan', 'hoodie', 'sweatshirt', 'tank', 'camisole', 'overshirt'],
  bottom: ['jeans', 'denim', 'trousers', 'pants', 'chinos', 'shorts', 'skirt', 'joggers', 'slacks', 'culottes', 'leggings'],
  outerwear: ['jacket', 'coat', 'blazer', 'parka', 'trench', 'bomber', 'puffer', 'gilet', 'vest', 'shacket', 'overcoat', 'anorak'],
  dress: ['dress', 'jumpsuit', 'romper', 'gown'],
  shoes: ['shoes', 'sneakers', 'trainers', 'boots', 'loafers', 'heels', 'sandals', 'mules', 'flats', 'oxfords', 'derbies', 'brogues'],
  accessory: ['bag', 'belt', 'scarf', 'hat', 'cap', 'watch', 'necklace', 'earrings', 'sunglasses', 'tote', 'beanie'],
}
const STYLE_WORDS = {
  formal: ['tailored', 'silk', 'wool', 'suit', 'pleated', 'satin', 'cashmere', 'formal'],
  streetwear: ['oversized', 'graphic', 'cargo', 'hoodie', 'bomber', 'chunky'],
  minimalist: ['plain', 'clean', 'minimal', 'simple', 'neutral'],
  sporty: ['athletic', 'running', 'track', 'gym', 'tech'],
  boho: ['floral', 'crochet', 'flowy', 'paisley', 'fringe'],
}

export function parseItemDescription(text) {
  const t = ` ${text.toLowerCase()} `
  let category = null, bestPos = -1
  // the last category noun mentioned usually is the item ("denim jacket" -> jacket)
  for (const [cat, words] of Object.entries(CATEGORY_WORDS)) for (const w of words) {
    const p = t.lastIndexOf(` ${w}`)
    if (p > bestPos) { bestPos = p; category = cat }
  }
  if (category === 'bottom' && /\bdenim\b/.test(t) && /\b(jacket|shirt)\b/.test(t)) category = /jacket/.test(t) ? 'outerwear' : 'top'
  const names = Object.keys(COLORS).sort((a, b) => b.length - a.length)
  const colors = []
  let rest = t
  for (const n of names) if (rest.includes(` ${n}`)) { colors.push(n === 'gray' ? 'grey' : n); rest = rest.replaceAll(n, ' ') }
  if (/\bdenim\b/.test(t) && !colors.length) colors.push('denim')
  const style = Object.entries(STYLE_WORDS).filter(([, ws]) => ws.some(w => t.includes(w))).map(([s]) => s)
  return { category: category || 'top', colors: colors.length ? colors.slice(0, 2) : ['grey'], style: style.length ? style : ['casual'] }
}

const COMPLEMENTS = {
  top: ['bottom', 'outerwear', 'shoes'], bottom: ['top', 'outerwear', 'shoes'], outerwear: ['top', 'bottom', 'dress'],
  dress: ['outerwear', 'shoes', 'accessory'], shoes: ['bottom', 'dress', 'top'], accessory: ['top', 'outerwear', 'dress'],
}

export function analyzePurchaseLocal({ description, wardrobe, parsed }) {
  const item = parsed || parseItemDescription(description)
  const main = item.colors[0]
  const partners = wardrobe
    .filter(w => COMPLEMENTS[item.category].includes(w.category))
    .map(w => ({ w, h: colorHarmony(main, (w.colors || ['grey'])[0]) }))
    .sort((a, b) => b.h - a.h)
  const good = partners.filter(p => p.h >= 0.8)
  const sameCat = wardrobe.filter(w => w.category === item.category)
  const dupes = sameCat.filter(w => (w.colors || []).some(c => item.colors.includes(c)))
  const catShare = sameCat.length / Math.max(1, wardrobe.length)

  // Rough count of new outfit combos this unlocks
  const n = (c) => wardrobe.filter(w => w.category === c && colorHarmony(main, (w.colors || ['grey'])[0]) >= 0.65).length
  const outfitCount = {
    top: n('bottom') * Math.max(1, n('shoes')),
    bottom: n('top') * Math.max(1, n('shoes')),
    outerwear: (n('top') * n('bottom') + n('dress')) || 1,
    dress: Math.max(1, n('shoes')) * Math.max(1, n('outerwear') || 1),
    shoes: n('bottom') * n('top') + n('dress'),
    accessory: Math.max(1, Math.round(wardrobe.length / 3)),
  }[item.category] || 0

  let score = 45 + good.length * 7 + Math.min(20, outfitCount * 1.5) - dupes.length * 14 + (catShare < 0.12 ? 10 : 0)
  if (colorFamily(main) !== 'neutral' && good.length < 2) score -= 12
  score = Math.max(5, Math.min(97, Math.round(score)))

  const verdict = dupes.length >= 2 ? 'Already Covered'
    : score >= 80 ? 'Great Buy' : score >= 62 ? 'Good Addition' : score >= 42 ? 'Situational' : 'Style Clash'

  const pairNames = good.slice(0, 4).map(p => p.w.name)
  const whyItWorks = good.length
    ? `The ${main} tone sits comfortably with ${pairNames.slice(0, 2).join(' and ')}, so it slots straight into outfits you already wear. ${colorFamily(main) === 'neutral' ? 'As a neutral, it will mix with almost everything you own.' : 'It adds a point of colour without fighting your existing palette.'}`
    : `It doesn't have many natural partners in your current wardrobe. You'd likely need to buy something else to wear it well.`
  const gaps = catShare < 0.12
    ? `You only own ${sameCat.length} ${item.category === 'shoes' ? 'pair(s) of shoes' : `${item.category} piece${sameCat.length === 1 ? '' : 's'}`}, so this fills a real gap.`
    : null
  const caution = dupes.length
    ? `You already have ${dupes.map(d => d.name).slice(0, 2).join(' and ')} in a similar colour — make sure this one is different enough.`
    : (colorFamily(main) !== 'neutral' && good.length < 2 ? `The ${main} colour may be hard to style with what you own.` : null)

  return { score, verdict, pairsWell: pairNames, whyItWorks, gaps, caution, outfitCount, detected: item, source: 'local' }
}
