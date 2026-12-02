import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { get, set, clear } from 'idb-keyval'
import { seedWardrobe } from './seed.js'

const StoreContext = createContext(null)
// eslint-disable-next-line react-refresh/only-export-components
export const useStore = () => useContext(StoreContext)

const DEFAULT_SETTINGS = { groqKey: '', hfToken: '', unit: 'C', location: null, useWeather: true, onboarded: false, name: '' }
const KEYS = ['wardrobe', 'looks', 'wearLog', 'tryOns', 'settings', 'avatar']

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)
const todayISO = () => new Date().toISOString()

async function loadAll() {
  const vals = await Promise.all(KEYS.map(k => get(`clore:${k}`)))
  const data = Object.fromEntries(KEYS.map((k, i) => [k, vals[i]]))
  // Migrate from the v1 localStorage keys.
  if (!data.settings) {
    const legacyKey = localStorage.getItem('clore_api_key') || ''
    data.settings = {
      ...DEFAULT_SETTINGS,
      groqKey: legacyKey.startsWith('gsk_') ? legacyKey : '',
      onboarded: localStorage.getItem('clore_onboarded') === 'true',
    }
    const legacyAvatar = localStorage.getItem('clore_avatar')
    if (legacyAvatar && !data.avatar) data.avatar = legacyAvatar
    ;['clore_api_key', 'clore_onboarded', 'clore_avatar'].forEach(k => localStorage.removeItem(k))
  }
  return {
    wardrobe: data.wardrobe ?? seedWardrobe(),
    looks: data.looks ?? [],
    wearLog: data.wearLog ?? [],
    tryOns: data.tryOns ?? [],
    settings: { ...DEFAULT_SETTINGS, ...data.settings },
    avatar: data.avatar ?? null,
  }
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(null)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef()
  const [persistError, setPersistError] = useState(false)

  useEffect(() => { loadAll().then(setState) }, [])

  // Persist each slice when it changes.
  const prev = useRef({})
  useEffect(() => {
    if (!state) return
    for (const k of KEYS) {
      if (prev.current[k] !== state[k]) {
        set(`clore:${k}`, state[k]).catch(() => setPersistError(true))
      }
    }
    prev.current = state
  }, [state])

  const notify = useCallback((message, tone = 'default') => {
    clearTimeout(toastTimer.current)
    setToast({ message, tone, id: Date.now() })
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }, [])

  const actions = useMemo(() => ({
    updateSettings: (patch) => setState(s => ({ ...s, settings: { ...s.settings, ...patch } })),
    setAvatar: (avatar) => setState(s => ({ ...s, avatar })),

    addItem: (item) => {
      const full = { id: uid(), createdAt: todayISO(), timesWorn: 0, lastWorn: null, colors: [], style: [], season: ['all_season'], ...item }
      setState(s => ({ ...s, wardrobe: [full, ...s.wardrobe] }))
      return full
    },
    updateItem: (id, patch) => setState(s => ({ ...s, wardrobe: s.wardrobe.map(i => (i.id === id ? { ...i, ...patch } : i)) })),
    deleteItem: (id) => setState(s => ({
      ...s,
      wardrobe: s.wardrobe.filter(i => i.id !== id),
      looks: s.looks.map(l => ({ ...l, itemIds: l.itemIds.filter(x => x !== id) })).filter(l => l.itemIds.length >= 2),
    })),

    saveLook: (look) => {
      const full = { id: uid(), createdAt: todayISO(), ...look }
      setState(s => ({ ...s, looks: [full, ...s.looks] }))
      return full
    },
    deleteLook: (id) => setState(s => ({ ...s, looks: s.looks.filter(l => l.id !== id) })),

    /** Log that a set of items was worn today. */
    wear: (itemIds, name = null) => setState(s => {
      const now = todayISO()
      const day = now.slice(0, 10)
      const already = s.wearLog.find(e => e.date.slice(0, 10) === day && e.itemIds.join() === itemIds.join())
      if (already) return s
      return {
        ...s,
        wardrobe: s.wardrobe.map(i => (itemIds.includes(i.id) ? { ...i, timesWorn: (i.timesWorn || 0) + 1, lastWorn: now } : i)),
        wearLog: [{ id: uid(), date: now, itemIds, name }, ...s.wearLog].slice(0, 500),
      }
    }),
    deleteWear: (id) => setState(s => ({ ...s, wearLog: s.wearLog.filter(e => e.id !== id) })),

    addTryOn: (t) => setState(s => ({ ...s, tryOns: [{ id: uid(), createdAt: todayISO(), ...t }, ...s.tryOns].slice(0, 24) })),
    deleteTryOn: (id) => setState(s => ({ ...s, tryOns: s.tryOns.filter(t => t.id !== id) })),

    resetSample: () => setState(s => ({ ...s, wardrobe: seedWardrobe(), looks: [], wearLog: [] })),
    clearWardrobe: () => setState(s => ({ ...s, wardrobe: [], looks: [], wearLog: [] })),
    eraseEverything: async () => {
      await clear()
      setState({ wardrobe: seedWardrobe(), looks: [], wearLog: [], tryOns: [], settings: { ...DEFAULT_SETTINGS }, avatar: null })
    },
    exportData: () => {
      const { settings, ...rest } = state
      // eslint-disable-next-line no-unused-vars
      const { groqKey, hfToken, ...safeSettings } = settings
      return { app: 'clore', version: 2, exportedAt: todayISO(), ...rest, settings: safeSettings }
    },
    importData: (data) => {
      if (data?.app !== 'clore' || !Array.isArray(data.wardrobe)) throw new Error('This file is not a Cloré backup.')
      setState(s => ({
        ...s,
        wardrobe: data.wardrobe,
        looks: data.looks || [],
        wearLog: data.wearLog || [],
        tryOns: data.tryOns || [],
        avatar: data.avatar ?? s.avatar,
        settings: { ...s.settings, ...(data.settings || {}), groqKey: s.settings.groqKey, hfToken: s.settings.hfToken },
      }))
    },
    notify,
  }), [state, notify])

  if (!state) {
    return (
      <div className="splash">
        <div className="brand-mark">C</div>
      </div>
    )
  }

  return (
    <StoreContext.Provider value={{ ...state, ...actions, toast, persistError }}>
      {children}
    </StoreContext.Provider>
  )
}

