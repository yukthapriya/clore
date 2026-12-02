// Weather via Open-Meteo (free, no key, CORS-enabled).

const CODES = {
  0: ['Clear', 'sun'], 1: ['Mostly clear', 'sun'], 2: ['Partly cloudy', 'cloud-sun'], 3: ['Overcast', 'cloud'],
  45: ['Fog', 'cloud'], 48: ['Fog', 'cloud'],
  51: ['Drizzle', 'rain'], 53: ['Drizzle', 'rain'], 55: ['Drizzle', 'rain'],
  61: ['Rain', 'rain'], 63: ['Rain', 'rain'], 65: ['Heavy rain', 'rain'],
  66: ['Freezing rain', 'rain'], 67: ['Freezing rain', 'rain'],
  71: ['Snow', 'snow'], 73: ['Snow', 'snow'], 75: ['Heavy snow', 'snow'], 77: ['Snow', 'snow'],
  80: ['Showers', 'rain'], 81: ['Showers', 'rain'], 82: ['Storms', 'rain'],
  85: ['Snow showers', 'snow'], 86: ['Snow showers', 'snow'],
  95: ['Thunderstorm', 'rain'], 96: ['Thunderstorm', 'rain'], 99: ['Thunderstorm', 'rain'],
}

export function getPosition() {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej(new Error('Location is not available in this browser'))
    navigator.geolocation.getCurrentPosition(
      p => res({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => rej(new Error('Location permission was denied')),
      { timeout: 10000, maximumAge: 30 * 60 * 1000 }
    )
  })
}

export async function geocode(city) {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`)
  const d = await r.json()
  const hit = d.results?.[0]
  if (!hit) throw new Error(`Couldn't find “${city}”`)
  return { lat: hit.latitude, lon: hit.longitude, label: [hit.name, hit.country_code].filter(Boolean).join(', ') }
}

export async function fetchWeather({ lat, lon }) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`
  const r = await fetch(url)
  if (!r.ok) throw new Error('Weather service unavailable')
  const d = await r.json()
  const code = d.current.weather_code
  const [label, icon] = CODES[code] || ['—', 'cloud']
  return {
    tempC: Math.round(d.current.temperature_2m),
    feelsC: Math.round(d.current.apparent_temperature),
    highC: Math.round(d.daily.temperature_2m_max[0]),
    lowC: Math.round(d.daily.temperature_2m_min[0]),
    rainChance: d.daily.precipitation_probability_max?.[0] ?? 0,
    wind: Math.round(d.current.wind_speed_10m),
    label, icon,
    fetchedAt: Date.now(),
  }
}

export const fmtTemp = (c, unit = 'C') => unit === 'F' ? `${Math.round(c * 9 / 5 + 32)}°F` : `${c}°C`

/** Plain-language summary handed to the stylist (AI or local). */
export function weatherBrief(w, unit = 'C') {
  if (!w) return null
  const parts = [`${w.label}, ${fmtTemp(w.feelsC, unit)} feels-like (high ${fmtTemp(w.highC, unit)}, low ${fmtTemp(w.lowC, unit)})`]
  if (w.rainChance >= 40) parts.push(`${w.rainChance}% chance of rain`)
  if (w.wind >= 30) parts.push('windy')
  return parts.join(', ')
}

/** Coarse temperature band used by the local engine. */
export function tempBand(w) {
  if (!w) return null
  const t = w.feelsC
  if (t <= 5) return 'cold'
  if (t <= 14) return 'cool'
  if (t <= 23) return 'mild'
  return 'hot'
}
