import { useCallback, useEffect, useState } from 'react'
import { useStore } from './store.jsx'
import { fetchWeather, getPosition } from './weather.js'

const CACHE_KEY = 'clore:weather'

/** Weather for the saved location (or device location once permitted). */
export function useWeather() {
  const { settings, updateSettings } = useStore()
  const [weather, setWeather] = useState(() => {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null')
      return c && Date.now() - c.fetchedAt < 30 * 60 * 1000 ? c : null
    } catch { return null }
  })
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState(null)

  const load = useCallback(async (loc) => {
    setStatus('loading'); setError(null)
    try {
      const w = await fetchWeather(loc)
      setWeather(w)
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(w)) } catch { /* ignore */ }
      setStatus('ready')
    } catch (e) { setError(e.message); setStatus('error') }
  }, [])

  const loc = settings.location
  const autoLoading = !!(settings.useWeather && loc && !weather && !error)
  useEffect(() => {
    if (!(settings.useWeather && loc && !weather)) return
    let alive = true
    fetchWeather(loc)
      .then(w => {
        if (!alive) return
        setWeather(w)
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(w)) } catch { /* ignore */ }
      })
      .catch(e => alive && setError(e.message))
    return () => { alive = false }
  }, [settings.useWeather, loc, weather])

  const requestLocation = useCallback(async () => {
    setStatus('loading'); setError(null)
    try {
      const p = await getPosition()
      const location = { ...p, label: 'Current location' }
      updateSettings({ location, useWeather: true })
      sessionStorage.removeItem(CACHE_KEY)
      await load(location)
    } catch (e) { setError(e.message); setStatus('error') }
  }, [updateSettings, load])

  return { weather: settings.useWeather ? weather : null, status: autoLoading ? 'loading' : status, error, requestLocation, hasLocation: !!loc, refresh: () => loc && load(loc) }
}

export function useMediaQuery(q) {
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const fn = () => setM(mq.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [q])
  return m
}
