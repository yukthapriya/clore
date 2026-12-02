import React, { useRef, useState } from 'react'
import { Camera, ImagePlus, Wand2, X } from 'lucide-react'
import { Sheet } from './ui.jsx'
import { useStore } from '../lib/store.jsx'
import { compressImage } from '../lib/image.js'
import { tagGarment } from '../lib/ai.js'
import { COLORS, colorHex } from '../lib/colors.js'
import { CATEGORIES, CATEGORY_SINGULAR, STYLES, SEASONS } from '../lib/seed.js'
import { label } from '../lib/format.js'

const PALETTE = Object.keys(COLORS).filter(c => c !== 'gray')

function Toggle({ options, value, onChange, render = label }) {
  return (
    <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
      {options.map(o => {
        const on = value.includes(o)
        return (
          <button type="button" key={o} className={`pill outline ${on ? 'active' : ''}`} style={{ padding: '6px 12px', fontSize: 12 }}
            onClick={() => onChange(on ? value.filter(v => v !== o) : [...value, o])}>
            {render(o)}
          </button>
        )
      })}
    </div>
  )
}

export default function ItemEditor({ item: editItem, initial, onClose }) {
  const { addItem, updateItem, settings, notify } = useStore()
  const editing = !!editItem
  const item = editItem || initial
  const [form, setForm] = useState(() => ({
    name: item?.name || '', category: item?.category || 'top', colors: item?.colors || [], style: item?.style || [],
    season: item?.season || ['all_season'], price: item?.price ?? '', brand: item?.brand || '', imageUrl: item?.imageUrl || null,
  }))
  const [tagging, setTagging] = useState(false)
  const [drag, setDrag] = useState(false)
  const [showAllColors, setShowAllColors] = useState(false)
  const fileRef = useRef(), camRef = useRef()
  const set = (patch) => setForm(f => ({ ...f, ...patch }))

  const onFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return
    try {
      const url = await compressImage(file)
      set({ imageUrl: url })
      setTagging(true)
      const t = await tagGarment({ settings, imageDataUrl: url })
      setForm(f => ({
        ...f,
        name: f.name || t.name || '',
        category: t.category && CATEGORIES.includes(t.category) ? t.category : f.category,
        colors: t.colors?.filter(c => COLORS[c]).length ? t.colors.filter(c => COLORS[c]).slice(0, 2) : f.colors,
        style: t.style?.length ? t.style.filter(s => STYLES.includes(s)) : f.style,
        season: t.season?.length ? t.season.filter(s => SEASONS.includes(s)) : f.season,
      }))
      if (t.source === 'ai') notify('Auto-tagged with AI — check the details')
    } catch {
      notify('Could not read that image', 'error')
    } finally { setTagging(false) }
  }

  const save = () => {
    const data = { ...form, name: form.name.trim(), price: form.price === '' ? null : Number(form.price), colors: form.colors.length ? form.colors : ['grey'], style: form.style.length ? form.style : ['casual'], season: form.season.length ? form.season : ['all_season'] }
    if (editing) { updateItem(editItem.id, data); notify('Item updated') }
    else { addItem(data); notify(`${data.name} added to your wardrobe`) }
    onClose()
  }

  const colorsShown = showAllColors ? PALETTE : [...new Set([...form.colors, ...['white', 'black', 'navy', 'grey', 'beige', 'camel', 'brown', 'denim', 'olive', 'green', 'red', 'pink']])]

  return (
    <Sheet title={editing ? 'Edit item' : 'Add to wardrobe'} onClose={onClose}>
      <div className="sheet-body stack">
        {form.imageUrl ? (
          <div className="thumb" style={{ height: 240, borderRadius: 18 }}>
            <img src={form.imageUrl} alt="" style={{ objectFit: 'contain', background: '#fff' }} />
            <button className="icon-btn" onClick={() => set({ imageUrl: null })} style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(26,26,26,.7)', color: '#fff' }} aria-label="Remove photo"><X size={16} /></button>
            {tagging && (
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(247,244,239,.88)', display: 'grid', placeItems: 'center' }}>
                <div className="row" style={{ color: 'var(--mink)', fontWeight: 600, fontSize: 14 }}><div className="spinner dark" /> Reading colours & details…</div>
              </div>
            )}
          </div>
        ) : (
          <div
            className={`dropzone ${drag ? 'drag' : ''}`}
            onDragOver={e => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={e => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files[0]) }}
          >
            <Wand2 size={22} />
            <p style={{ fontWeight: 700 }}>Add a photo — we'll tag it for you</p>
            <p className="small muted">Flat-lay on a plain background works best</p>
            <div className="row" style={{ marginTop: 6 }}>
              <button type="button" className="btn btn-sm btn-primary" onClick={() => camRef.current.click()}><Camera size={14} /> Camera</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => fileRef.current.click()}><ImagePlus size={14} /> Upload</button>
            </div>
          </div>
        )}
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={e => { onFile(e.target.files[0]); e.target.value = '' }} />
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={e => { onFile(e.target.files[0]); e.target.value = '' }} />

        <label className="field"><span>Name *</span>
          <input className="input" value={form.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. Olive Cotton Overshirt" />
        </label>
        <div className="grid-2">
          <label className="field"><span>Category</span>
            <select className="input" value={form.category} onChange={e => set({ category: e.target.value })}>
              {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_SINGULAR[c]}</option>)}
            </select>
          </label>
          <label className="field"><span>Price paid (optional)</span>
            <input className="input" type="number" min="0" inputMode="decimal" value={form.price} onChange={e => set({ price: e.target.value })} placeholder="$" />
          </label>
        </div>
        <div className="field"><span>Colours</span>
          <Toggle options={colorsShown} value={form.colors} onChange={v => set({ colors: v })} render={c => <><span className="swatch" style={{ background: colorHex(c) }} />{c}</>} />
          {!showAllColors && <button type="button" className="link-btn" style={{ marginTop: 8 }} onClick={() => setShowAllColors(true)}>More colours</button>}
        </div>
        <div className="field"><span>Style</span><Toggle options={STYLES} value={form.style} onChange={v => set({ style: v })} /></div>
        <div className="field"><span>Season</span><Toggle options={SEASONS} value={form.season} onChange={v => set({ season: v })} /></div>
        <label className="field"><span>Brand (optional)</span>
          <input className="input" value={form.brand} onChange={e => set({ brand: e.target.value })} />
        </label>
        <button className="btn btn-primary btn-block" disabled={!form.name.trim() || tagging} onClick={save}>
          {editing ? 'Save changes' : 'Add to wardrobe'}
        </button>
        {!form.imageUrl && <p className="small muted" style={{ textAlign: 'center' }}>A photo is optional, but makes outfits and try-on much better.</p>}
      </div>
    </Sheet>
  )
}
