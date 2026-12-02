import React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Heart, CalendarDays, Wand2, Trash2, Download } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { OutfitCard, ItemImage, Empty } from '../components/ui.jsx'
import { longDate } from '../lib/format.js'
import { downloadDataUrl } from '../lib/image.js'

const TABS = [
  { id: 'saved', label: 'Saved', icon: Heart },
  { id: 'history', label: 'Worn', icon: CalendarDays },
  { id: 'tryons', label: 'Try-ons', icon: Wand2 },
]

export default function LooksPage() {
  const { looks, wearLog, tryOns, wardrobe, deleteLook, deleteWear, deleteTryOn, wear, notify } = useStore()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'saved'
  const today = new Date().toISOString().slice(0, 10)

  // Group wear history by day
  const byDay = wearLog.reduce((acc, e) => { const d = e.date.slice(0, 10); (acc[d] ||= []).push(e); return acc }, {})

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Looks</h1>
          <p className="sub">Saved outfits, what you wore, and your try-ons.</p>
        </div>
      </div>
      <div className="pill-row" style={{ marginBottom: 20 }}>
        {TABS.map(t => (
          <button key={t.id} className={`pill ${tab === t.id ? 'active' : ''}`} onClick={() => setParams(t.id === 'saved' ? {} : { tab: t.id }, { replace: true })}>
            <t.icon size={14} /> {t.label} · {t.id === 'saved' ? looks.length : t.id === 'history' ? wearLog.length : tryOns.length}
          </button>
        ))}
      </div>

      {tab === 'saved' && (looks.length ? (
        <div className="look-grid three">
          {looks.map(l => (
            <OutfitCard key={l.id} outfit={l} compact
              worn={wearLog.some(e => e.date.slice(0, 10) === today && e.itemIds.join() === l.itemIds.join())}
              onWear={() => { wear(l.itemIds, l.name); notify('Logged for today') }}
              extra={<button className="icon-btn" style={{ marginLeft: 'auto', width: 34, height: 34 }} aria-label="Delete look" onClick={() => { deleteLook(l.id); notify('Look removed') }}><Trash2 size={15} /></button>} />
          ))}
        </div>
      ) : (
        <Empty icon={Heart} title="No saved looks yet" action={<Link to="/style" className="btn btn-primary">Get outfit ideas</Link>}>Tap the heart on any suggestion to keep it here.</Empty>
      ))}

      {tab === 'history' && (wearLog.length ? (
        <div className="card card-pad" style={{ maxWidth: 760 }}>
          {Object.entries(byDay).map(([day, entries]) => (
            <div key={day} style={{ paddingBottom: 8 }}>
              <p className="label" style={{ padding: '10px 0 4px' }}>{day === today ? 'Today' : longDate(day + 'T12:00:00')}</p>
              {entries.map(e => {
                const items = e.itemIds.map(id => wardrobe.find(i => i.id === id)).filter(Boolean)
                return (
                  <div key={e.id} className="list-row">
                    <div className="row" style={{ gap: 4 }}>
                      {items.slice(0, 4).map(i => <ItemImage key={i.id} item={i} style={{ width: 44, height: 56, borderRadius: 8 }} />)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 600 }}>{e.name || items.map(i => i.name).join(', ')}</p>
                      <p className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{items.map(i => i.name).join(' · ') || 'Items no longer in wardrobe'}</p>
                    </div>
                    <button className="icon-btn" style={{ width: 34, height: 34 }} aria-label="Remove entry" onClick={() => deleteWear(e.id)}><Trash2 size={14} /></button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      ) : (
        <Empty icon={CalendarDays} title="Nothing logged yet">Tap “Wear this today” on any look, or “Wore it today” on an item, to build your wear history and cost-per-wear.</Empty>
      ))}

      {tab === 'tryons' && (tryOns.length ? (
        <div className="item-grid">
          {tryOns.map(t => (
            <div key={t.id} className="thumb item-tile" style={{ aspectRatio: '3/4' }}>
              <img src={t.image} alt={t.itemName} />
              <div className="cap row between">
                <span>{t.itemName}</span>
                <span className="row" style={{ gap: 4 }}>
                  <button className="icon-btn" style={{ width: 28, height: 28, background: 'rgba(255,255,255,.2)', color: '#fff' }} aria-label="Download" onClick={() => downloadDataUrl(t.image, `clore-${t.itemName.replace(/\W+/g, '-')}.jpg`)}><Download size={13} /></button>
                  <button className="icon-btn" style={{ width: 28, height: 28, background: 'rgba(255,255,255,.2)', color: '#fff' }} aria-label="Delete" onClick={() => deleteTryOn(t.id)}><Trash2 size={13} /></button>
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty icon={Wand2} title="No try-ons yet" action={<Link to="/try-on" className="btn btn-primary">Open virtual try-on</Link>}>Upload a full-body photo and see any piece from your wardrobe on you.</Empty>
      ))}
    </div>
  )
}
