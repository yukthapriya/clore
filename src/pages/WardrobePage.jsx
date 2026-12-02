import React, { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, X, Sparkles, Pencil, Trash2, Check, Shirt } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { CATEGORIES, CATEGORY_LABEL } from '../lib/seed.js'
import { relativeDay, daysSince, label, money, costPerWear } from '../lib/format.js'
import { ItemImage, Sheet, Swatches, Empty } from '../components/ui.jsx'
import ItemEditor from '../components/ItemEditor.jsx'

const SORTS = {
  recent: { label: 'Recently added', fn: (a, b) => new Date(b.createdAt) - new Date(a.createdAt) },
  most: { label: 'Most worn', fn: (a, b) => (b.timesWorn || 0) - (a.timesWorn || 0) },
  least: { label: 'Least recently worn', fn: (a, b) => daysSince(b.lastWorn) - daysSince(a.lastWorn) },
  cpw: { label: 'Cost per wear', fn: (a, b) => (costPerWear(b) ?? -1) - (costPerWear(a) ?? -1) },
  name: { label: 'Name', fn: (a, b) => a.name.localeCompare(b.name) },
}
const TRYABLE = ['top', 'bottom', 'dress', 'outerwear']

export default function WardrobePage() {
  const { wardrobe, deleteItem, wear, notify } = useStore()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const [editor, setEditor] = useState(null) // null | 'new' | item
  const [confirmDel, setConfirmDel] = useState(false)
  const sort = params.get('sort') || 'recent'
  const selected = wardrobe.find(i => i.id === params.get('item'))

  const setParam = (k, v) => { const p = new URLSearchParams(params); v ? p.set(k, v) : p.delete(k); setParams(p, { replace: true }) }

  const counts = useMemo(() => Object.fromEntries(CATEGORIES.map(c => [c, wardrobe.filter(i => i.category === c).length])), [wardrobe])
  const items = useMemo(() => {
    const s = q.trim().toLowerCase()
    return wardrobe
      .filter(i => cat === 'all' || i.category === cat)
      .filter(i => !s || [i.name, i.brand, ...(i.colors || []), ...(i.style || [])].join(' ').toLowerCase().includes(s))
      .sort(SORTS[sort]?.fn || SORTS.recent.fn)
  }, [wardrobe, cat, q, sort])

  const totalValue = wardrobe.reduce((s, i) => s + (Number(i.price) || 0), 0)

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Wardrobe</h1>
          <p className="sub">{wardrobe.length} pieces{totalValue ? ` · ${money(totalValue)} total` : ''}</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setEditor('new')}><Plus size={16} /> Add item</button>
      </div>

      <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <Search size={16} className="muted" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
          <input className="input" placeholder="Search name, colour, style…" value={q} onChange={e => setQ(e.target.value)} style={{ paddingLeft: 40 }} />
          {q && <button className="icon-btn" onClick={() => setQ('')} style={{ position: 'absolute', right: 6, top: 5, width: 32, height: 32 }} aria-label="Clear search"><X size={14} /></button>}
        </div>
        <select className="input" style={{ flex: '0 1 220px' }} value={sort} onChange={e => setParam('sort', e.target.value === 'recent' ? null : e.target.value)} aria-label="Sort">
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      <div className="pill-row" style={{ marginBottom: 18 }}>
        <button className={`pill ${cat === 'all' ? 'active' : ''}`} onClick={() => setCat('all')}>All · {wardrobe.length}</button>
        {CATEGORIES.filter(c => counts[c] > 0 || c !== 'accessory').map(c => (
          <button key={c} className={`pill ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>{CATEGORY_LABEL[c]} · {counts[c]}</button>
        ))}
      </div>

      {wardrobe.length === 0 ? (
        <Empty icon={Shirt} title="Your wardrobe is empty" action={<button className="btn btn-primary" onClick={() => setEditor('new')}><Plus size={16} /> Add your first piece</button>}>
          Snap a photo of something you love wearing. Cloré will read its colours and suggest how to style it.
        </Empty>
      ) : (
        <div className="item-grid">
          <button className="add-tile" onClick={() => setEditor('new')}><Plus size={22} /> Add item</button>
          {items.map(i => (
            <button key={i.id} className="thumb item-tile" onClick={() => setParam('item', i.id)}>
              <ItemImage item={i} style={{ position: 'absolute', inset: 0, borderRadius: 0 }} />
              {daysSince(i.lastWorn) >= 30 && <span className="badge">{i.lastWorn ? 'Unworn 30d+' : 'Not worn yet'}</span>}
              <div className="cap">{i.name}</div>
            </button>
          ))}
          {items.length === 0 && <p className="muted small" style={{ gridColumn: '1 / -1', padding: 20 }}>Nothing matches that search.</p>}
        </div>
      )}

      {selected && (
        <Sheet title={null} onClose={() => { setParam('item', null); setConfirmDel(false) }}>
          <ItemImage item={selected} style={{ height: 320, borderRadius: 0, marginTop: 10 }} />
          <div className="sheet-body stack" style={{ paddingTop: 18 }}>
            <div className="row between" style={{ alignItems: 'flex-start' }}>
              <div>
                <h3 className="serif" style={{ fontSize: 24, fontWeight: 700 }}>{selected.name}</h3>
                {selected.brand && <p className="small muted">{selected.brand}</p>}
              </div>
              <span className="chip">{selected.category}</span>
            </div>
            <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
              {(selected.colors || []).map(c => <span key={c} className="chip chip-mink"><Swatches colors={[c]} />{c}</span>)}
              {(selected.style || []).map(s => <span key={s} className="chip chip-sage">{label(s)}</span>)}
              {(selected.season || []).map(s => <span key={s} className="chip">{label(s)}</span>)}
            </div>
            <div className="card row" style={{ padding: 0 }}>
              {[
                ['Worn', `${selected.timesWorn || 0}×`],
                ['Last worn', relativeDay(selected.lastWorn)],
                ['Cost / wear', costPerWear(selected) != null ? money(costPerWear(selected)) : '—'],
              ].map(([k, v]) => <div key={k} className="stat" style={{ flex: 1 }}><b style={{ fontSize: 20 }}>{v}</b><span>{k}</span></div>)}
            </div>
            <div className="grid-2">
              <button className="btn btn-primary" disabled={daysSince(selected.lastWorn) === 0} onClick={() => { wear([selected.id], selected.name); notify('Logged as worn today') }}>
                {daysSince(selected.lastWorn) === 0 ? <><Check size={16} /> Worn today</> : 'Wore it today'}
              </button>
              {TRYABLE.includes(selected.category)
                ? <button className="btn btn-ghost" onClick={() => navigate(`/try-on?item=${selected.id}`)}><Sparkles size={16} /> Try on</button>
                : <button className="btn btn-ghost" onClick={() => navigate('/style')}><Sparkles size={16} /> Style it</button>}
            </div>
            <div className="row" style={{ justifyContent: 'center', gap: 20, paddingTop: 4 }}>
              <button className="link-btn row" style={{ gap: 5 }} onClick={() => { setEditor(selected); setParam('item', null) }}><Pencil size={13} /> Edit</button>
              {confirmDel ? (
                <span className="row small" style={{ gap: 10 }}>Delete this item?
                  <button className="link-btn" style={{ color: 'var(--danger)' }} onClick={() => { deleteItem(selected.id); setParam('item', null); setConfirmDel(false); notify('Item deleted') }}>Delete</button>
                  <button className="link-btn" onClick={() => setConfirmDel(false)}>Cancel</button>
                </span>
              ) : (
                <button className="link-btn row" style={{ gap: 5, color: 'var(--danger)' }} onClick={() => setConfirmDel(true)}><Trash2 size={13} /> Delete</button>
              )}
            </div>
          </div>
        </Sheet>
      )}

      {editor && <ItemEditor item={editor === 'new' ? null : editor} onClose={() => setEditor(null)} />}
    </div>
  )
}
