import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, RefreshCw, CloudSun } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { useWeather } from '../lib/hooks.js'
import { generateOutfits } from '../lib/ai.js'
import { fmtTemp } from '../lib/weather.js'
import { OCCASIONS, MOODS } from '../lib/seed.js'
import { OutfitCard, SourceBadge, Empty } from '../components/ui.jsx'

const SESSION_KEY = 'clore:lastOutfits'

export default function StylePage() {
  const { wardrobe, settings, saveLook, wear, notify, wearLog } = useStore()
  const { weather } = useWeather()
  const saved = (() => { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null') } catch { return null } })()
  const [occasion, setOccasion] = useState(saved?.occasion || 'casual')
  const [mood, setMood] = useState(saved?.mood || 'Classic')
  const [useWx, setUseWx] = useState(true)
  const [result, setResult] = useState(saved?.result || null)
  const [loading, setLoading] = useState(false)
  const [savedIdx, setSavedIdx] = useState(new Set())

  const today = new Date().toISOString().slice(0, 10)

  const generate = async () => {
    setLoading(true); setSavedIdx(new Set())
    try {
      const r = await generateOutfits({ settings, wardrobe, occasion, mood, weather: useWx ? weather : null, unit: settings.unit })
      setResult(r)
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify({ occasion, mood, result: r })) } catch { /* ignore */ }
      if (!r.outfits.length) notify('Add at least a top and a bottom (or a dress) first', 'error')
    } catch (e) {
      notify(e.message, 'error')
    } finally { setLoading(false) }
  }

  const save = (o, i) => {
    if (savedIdx.has(i)) return
    saveLook({ name: o.name, itemIds: o.itemIds, vibe: o.vibe, tip: o.tip, colorStory: o.colorStory, occasion, mood, source: o.source })
    setSavedIdx(s => new Set([...s, i]))
    notify('Saved to your looks')
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Style me</h1>
          <p className="sub">Outfits built only from what you own.</p>
        </div>
      </div>

      <div className="split">
        <div className="card card-pad stack sticky">
          <p className="label">Occasion</p>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            {OCCASIONS.map(o => <button key={o.id} className={`pill ${occasion === o.id ? 'active' : ''}`} onClick={() => setOccasion(o.id)}>{o.label}</button>)}
          </div>
          <p className="label" style={{ paddingTop: 6 }}>Mood</p>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
            {MOODS.map(m => <button key={m} className={`pill outline ${mood === m ? 'active' : ''}`} onClick={() => setMood(m)}>{m}</button>)}
          </div>
          {weather ? (
            <label className="row small" style={{ paddingTop: 6, cursor: 'pointer' }}>
              <input type="checkbox" checked={useWx} onChange={e => setUseWx(e.target.checked)} />
              <CloudSun size={15} className="muted" /> Dress for today's weather ({fmtTemp(weather.feelsC, settings.unit)}, {weather.label.toLowerCase()})
            </label>
          ) : (
            <p className="small muted" style={{ paddingTop: 6 }}><CloudSun size={14} style={{ verticalAlign: -2 }} /> Turn on weather from the <Link to="/" className="link-btn">home screen</Link> for forecast-aware outfits.</p>
          )}
          <button className="btn btn-primary btn-block" onClick={generate} disabled={loading || wardrobe.length < 2}>
            {loading ? <><span className="spinner" /> Styling…</> : result ? <><RefreshCw size={16} /> New suggestions</> : <><Sparkles size={16} /> Style me</>}
          </button>
          <p className="small muted" style={{ textAlign: 'center' }}>
            {settings.groqKey ? 'Using your AI stylist (Groq).' : <>Using the built-in Cloré engine. <Link to="/settings" className="link-btn">Add AI</Link></>}
          </p>
        </div>

        <div>
          {loading ? (
            <div className="look-grid">{[0, 1].map(i => <div key={i} className="skeleton" style={{ height: 380 }} />)}</div>
          ) : result?.outfits?.length ? (
            <>
              <div className="row between" style={{ marginBottom: 14 }}>
                <p className="label">{result.outfits.length} looks</p>
                <SourceBadge source={result.source} />
              </div>
              {result.notice && <div className="notice notice-info" style={{ marginBottom: 14 }}>{result.notice}</div>}
              <div className="look-grid">
                {result.outfits.map((o, i) => (
                  <OutfitCard key={i} outfit={o} saved={savedIdx.has(i)} onSave={() => save(o, i)}
                    worn={wearLog.some(e => e.date.slice(0, 10) === today && e.itemIds.join() === o.itemIds.join())}
                    onWear={() => { wear(o.itemIds, o.name); notify('Logged for today') }} />
                ))}
              </div>
            </>
          ) : (
            <Empty icon={Sparkles} title="Ready when you are">Pick an occasion and a mood, then tap “Style me” for three complete looks from your wardrobe.</Empty>
          )}
        </div>
      </div>
    </div>
  )
}
