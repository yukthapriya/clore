import React from 'react'
import { colorHex } from '../lib/colors.js'

// Minimal flat-illustration silhouettes, tinted with the item's colours.
// Used whenever a photo is missing or fails to load.
const SHAPES = {
  top: 'M34 18 L44 14 Q50 20 56 14 L66 18 L82 32 L74 44 L66 38 L66 98 L34 98 L34 38 L26 44 L18 32 Z',
  outerwear: 'M33 16 L44 12 L50 30 L56 12 L67 16 L80 30 L84 96 L72 96 L68 46 L68 102 L32 102 L32 46 L28 96 L16 96 L20 30 Z',
  bottom: 'M30 14 L70 14 L74 104 L56 104 L50 46 L44 104 L26 104 Z',
  dress: 'M40 12 L46 12 Q50 18 54 12 L60 12 L62 40 L58 48 L78 104 L22 104 L42 48 L38 40 Z',
  shoes: 'M12 70 Q14 54 28 52 L40 50 Q48 58 62 60 L82 64 Q92 68 90 80 L90 86 L12 86 Z',
  accessory: 'M24 44 L76 44 L80 98 L20 98 Z M38 44 Q38 22 50 22 Q62 22 62 44 L56 44 Q56 28 50 28 Q44 28 44 44 Z',
}
const DETAIL = {
  top: <path d="M44 14 Q50 22 56 14" fill="none" strokeWidth="1.6" />,
  outerwear: <><path d="M50 30 L50 102" strokeWidth="1.4" /><path d="M44 12 L42 40 L50 30 M56 12 L58 40 L50 30" fill="none" strokeWidth="1.4" /></>,
  bottom: <path d="M30 22 L70 22 M50 22 L50 40" fill="none" strokeWidth="1.4" />,
  dress: <path d="M38 40 Q50 46 62 40" fill="none" strokeWidth="1.4" />,
  shoes: <path d="M12 78 L90 78 M44 56 L50 64 M52 58 L58 64" fill="none" strokeWidth="1.6" />,
  accessory: <path d="M24 58 L76 58" fill="none" strokeWidth="1.4" />,
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + (amt > 0 ? (255 - c) * amt : c * amt))))
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`
}

function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16)
  const ch = (s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t)
  return '#' + [16, 8, 0].map(s => ch(s).toString(16).padStart(2, '0')).join('')
}

export default function GarmentArt({ item }) {
  const cat = SHAPES[item?.category] ? item.category : 'top'
  const main = colorHex(item?.colors?.[0])
  const second = item?.colors?.[1] ? colorHex(item.colors[1]) : null
  const id = `g-${(item?.id || 'x').replace(/\W/g, '')}`
  const n = parseInt(main.slice(1), 16)
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  const bg = mix('#EDE6DA', main, lum > 0.75 ? 0.05 : 0.16)
  return (
    <svg viewBox="0 0 100 120" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', display: 'block' }} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={shade(bg, 0.25)} /><stop offset="1" stopColor={bg} />
        </linearGradient>
        <linearGradient id={`${id}-fg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shade(main, 0.12)} /><stop offset="1" stopColor={shade(main, -0.12)} />
        </linearGradient>
        {second && (
          <pattern id={`${id}-st`} width="100" height="8" patternUnits="userSpaceOnUse">
            <rect width="100" height="8" fill={`url(#${id}-fg)`} /><rect y="5" width="100" height="3" fill={second} />
          </pattern>
        )}
      </defs>
      <rect width="100" height="120" fill={`url(#${id}-bg)`} />
      <ellipse cx="50" cy="108" rx="30" ry="3" fill="rgba(0,0,0,0.07)" />
      <g transform="translate(0 4)">
        <path d={SHAPES[cat]} fill={second ? `url(#${id}-st)` : `url(#${id}-fg)`} fillRule="evenodd" stroke={shade(main, -0.25)} strokeWidth="0.8" strokeLinejoin="round" />
        <g stroke={lum > 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.28)'}>{DETAIL[cat]}</g>
      </g>
    </svg>
  )
}
