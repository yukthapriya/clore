import React, { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Shuffle, CloudSun, Sun, Cloud, CloudRain, Snowflake, MapPin, ChevronRight, ShoppingBag, Wand2, Plus, Sparkles, KeyRound } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { useWeather } from '../lib/hooks.js'
import { generateOutfitsLocal } from '../lib/stylist.js'
import { fmtTemp } from '../lib/weather.js'
import { greeting, relativeDay, daysSince } from '../lib/format.js'
import { ItemImage, OutfitCard, Empty } from '../components/ui.jsx'
import ItemEditor from '../components/ItemEditor.jsx'

const WICON = { sun: Sun, 'cloud-sun': CloudSun, cloud: Cloud, rain: CloudRain, snow: Snowflake }

export default function HomePage() {
  const { wardrobe, wearLog, looks, settings, wear, notify } = useStore()
  const { weather, status, error, requestLocation, hasLocation } = useWeather()
  const navigate = useNavigate()
  const [shuffle, setShuffle] = useState(0)
  const [adding, setAdding] = useState(false)

  const today = new Date()
  const weekend = [0, 6].includes(today.getDay())
  const occasion = weekend ? 'casual' : 'work'
  const daySeed = Number(today.toISOString().slice(0, 10).replace(/-/g, ''))

  const look = useMemo(
    () => generateOutfitsLocal({ wardrobe, occasion, mood: 'Classic', weather, count: 1, seed: daySeed + shuffle * 7919 })[0],
    [wardrobe, occasion, weather, daySeed, shuffle]
  )
  const todayKey = today.toISOString().slice(0, 10)
  const wornToday = look && wearLog.some(e => e.date.slice(0, 10) === todayKey && e.itemIds.join() === look.itemIds.join())

  const monthWears = wearLog.filter(e => e.date.slice(0, 7) === todayKey.slice(0, 7)).length
  const rediscover = wardrobe.filter(i => daysSince(i.lastWorn) >= 21).sort((a, b) => daysSince(b.lastWorn) - daysSince(a.lastWorn)).slice(0, 6)
  const W = weather ? WICON[weather.icon] || Cloud : CloudSun

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="label">{today.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1 style={{ marginTop: 6 }}>{greeting()}{settings.name ? `, ${settings.name}` : ''}</h1>
        </div>
      </div>

      <div className="split">
        <div className="stack sticky">
          {/* Weather */}
          <div className="card card-pad row" style={{ gap: 14 }}>
            <div className="icon-btn" style={{ width: 48, height: 48, background: 'rgba(232,197,176,.4)', color: 'var(--mink)' }}><W size={22} /></div>
            {weather ? (
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 700, fontSize: 17 }}>{fmtTemp(weather.tempC, settings.unit)} · {weather.label}</p>
                <p className="small muted">Feels {fmtTemp(weather.feelsC, settings.unit)} · H {fmtTemp(weather.highC, settings.unit)} L {fmtTemp(weather.lowC, settings.unit)}{weather.rainChance >= 30 ? ` · ${weather.rainChance}% rain` : ''}</p>
              </div>
            ) : (
              <div style={{ flex: 1 }}>
                <p style={{ fontWeight: 700 }}>Dress for the weather</p>
                <p className="small muted">{status === 'loading' ? 'Getting the forecast…' : error || (hasLocation ? 'Weather is turned off in Settings.' : 'Share your location for forecast-aware outfits.')}</p>
              </div>
            )}
            {!weather && !hasLocation && (
              <button className="btn btn-sm btn-soft" onClick={requestLocation} disabled={status === 'loading'}><MapPin size={14} /> Enable</button>
            )}
          </div>

          {/* Today's look */}
          <div>
            <div className="section-head" style={{ marginTop: 8 }}>
              <p className="label">Today's look · {weekend ? 'weekend' : 'workday'}</p>
              {look && <button className="link-btn row" style={{ gap: 4 }} onClick={() => setShuffle(s => s + 1)}><Shuffle size={13} /> Shuffle</button>}
            </div>
            {look ? (
              <OutfitCard outfit={look} worn={wornToday} onWear={() => { wear(look.itemIds, look.name); notify('Logged — enjoy your day') }} />
            ) : (
              <div className="card"><Empty icon={Sparkles} title="Add a few pieces" action={<button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> Add an item</button>}>Cloré needs at least a top and a bottom (or a dress) to put a look together.</Empty></div>
            )}
          </div>
        </div>

        <div>
          <div className="row" style={{ gap: 10 }}>
            {[
              { label: 'Items', value: wardrobe.length, to: '/wardrobe' },
              { label: 'Worn this month', value: monthWears, to: '/looks?tab=history' },
              { label: 'Saved looks', value: looks.length, to: '/looks' },
            ].map(s => (
              <Link key={s.label} to={s.to} className="card stat" style={{ flex: 1, textDecoration: 'none' }}><b>{s.value}</b><span>{s.label}</span></Link>
            ))}
          </div>

          {!settings.groqKey && (
            <Link to="/settings" className="notice notice-info" style={{ marginTop: 14, textDecoration: 'none', alignItems: 'center' }}>
              <KeyRound size={16} style={{ color: 'var(--mink)', flexShrink: 0 }} />
              <span style={{ flex: 1 }}><b style={{ color: 'var(--ink)' }}>Using the built-in Cloré engine.</b> Add a free Groq key to unlock the AI stylist and photo auto-tagging.</span>
              <ChevronRight size={16} />
            </Link>
          )}

          <div className="section">
            <p className="label" style={{ marginBottom: 12 }}>Quick actions</p>
            <div className="stack">
              {[
                { icon: Sparkles, label: 'Plan an outfit', sub: 'Any occasion, any mood', to: '/style', bg: 'rgba(232,197,176,.55)' },
                { icon: ShoppingBag, label: 'Should I buy it?', sub: 'Check a piece against your wardrobe', to: '/shop', bg: 'rgba(111,132,98,.16)' },
                { icon: Wand2, label: 'Virtual try-on', sub: 'See it on you before you wear it', to: '/try-on', bg: 'rgba(139,115,85,.12)' },
              ].map(a => (
                <button key={a.to} className="card row" style={{ width: '100%', padding: 14, gap: 14, textAlign: 'left' }} onClick={() => navigate(a.to)}>
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: a.bg, display: 'grid', placeItems: 'center', color: 'var(--ink)' }}><a.icon size={20} /></div>
                  <div style={{ flex: 1 }}><p style={{ fontWeight: 600 }}>{a.label}</p><p className="small muted">{a.sub}</p></div>
                  <ChevronRight size={16} className="muted" />
                </button>
              ))}
            </div>
          </div>

          {rediscover.length > 0 && (
            <div className="section">
              <div className="section-head">
                <p className="label">Rediscover — not worn in a while</p>
                <Link to="/wardrobe?sort=least" className="link-btn">See all</Link>
              </div>
              <div className="item-grid">
                {rediscover.slice(0, 6).map(i => (
                  <Link key={i.id} to={`/wardrobe?item=${i.id}`} className="thumb item-tile">
                    <ItemImage item={i} style={{ position: 'absolute', inset: 0, borderRadius: 0 }} />
                    <div className="cap">{i.name}<div style={{ opacity: .7, fontWeight: 400 }}>{relativeDay(i.lastWorn)}</div></div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      {adding && <ItemEditor onClose={() => setAdding(false)} />}
    </div>
  )
}
