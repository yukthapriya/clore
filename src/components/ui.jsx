import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Shirt, Heart, Check, Wand2, Cpu, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { colorHex } from '../lib/colors.js'
import { useStore } from '../lib/store.jsx'

export function Sheet({ title, onClose, children, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])
  return createPortal(
    <div className="overlay" onClick={onClose} role="presentation">
      <div className="sheet" style={wide ? { maxWidth: 760 } : undefined} onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet-grip" />
        {title && (
          <div className="sheet-head">
            <h3>{title}</h3>
            <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body
  )
}

export function ItemImage({ item, className = '', style, children }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className={`thumb ${className}`} style={style}>
      {!failed && item?.imageUrl ? (
        <img src={item.imageUrl} alt={item.name} loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <div className="thumb-fallback" style={{ background: `${colorHex(item?.colors?.[0])}33` }}>
          <Shirt size={28} strokeWidth={1.4} />
        </div>
      )}
      {children}
    </div>
  )
}

export function Swatches({ colors = [] }) {
  return (
    <span className="row" style={{ gap: 4 }}>
      {colors.map(c => <span key={c} className="swatch" title={c} style={{ background: colorHex(c) }} />)}
    </span>
  )
}

export function Empty({ icon: Icon = Sparkles, title, children, action }) {
  return (
    <div className="empty">
      <div className="icon"><Icon size={26} /></div>
      <h3>{title}</h3>
      <p style={{ fontSize: 14, maxWidth: 360, margin: '0 auto' }}>{children}</p>
      {action && <div style={{ marginTop: 18 }}>{action}</div>}
    </div>
  )
}

export function Toast() {
  const { toast } = useStore()
  if (!toast) return null
  return createPortal(<div key={toast.id} className={`toast ${toast.tone === 'error' ? 'err' : ''}`} role="status">{toast.message}</div>, document.body)
}

export function ScoreRing({ score }) {
  const color = score >= 75 ? 'var(--sage)' : score >= 50 ? 'var(--mink)' : 'var(--danger)'
  const r = 42, c = 2 * Math.PI * r
  return (
    <div className="score-ring">
      <svg width="96" height="96" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r={r} fill="none" stroke="rgba(26,26,26,0.07)" strokeWidth="7" />
        <circle cx="48" cy="48" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: 'stroke-dashoffset .8s ease' }} />
      </svg>
      <div className="val" style={{ color }}><div>{score}<small>SCORE</small></div></div>
    </div>
  )
}

export function SourceBadge({ source }) {
  return source === 'ai'
    ? <span className="chip chip-sage"><Wand2 size={11} /> AI stylist</span>
    : <span className="chip chip-mink"><Cpu size={11} /> Cloré engine</span>
}

/** Outfit display used by Style, Home and Looks. */
export function OutfitCard({ outfit, onSave, saved, onWear, worn, compact, extra }) {
  const { wardrobe } = useStore()
  const navigate = useNavigate()
  const items = (outfit.itemIds || []).map(id => wardrobe.find(i => i.id === id)).filter(Boolean)
  const tryable = items.find(i => ['top', 'dress', 'outerwear', 'bottom'].includes(i.category))
  return (
    <article className="outfit-card">
      <div className="outfit-strip" style={compact ? { height: 120 } : undefined}>
        {items.slice(0, 4).map(i => <ItemImage key={i.id} item={i} />)}
      </div>
      <div className="outfit-body">
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <h3>{outfit.name}</h3>
          {onSave && (
            <button className="icon-btn" onClick={onSave} aria-label={saved ? 'Saved' : 'Save look'} style={{ background: saved ? 'rgba(178,58,46,0.08)' : undefined, color: saved ? 'var(--danger)' : undefined }}>
              <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
            </button>
          )}
        </div>
        {outfit.vibe && <p className="small" style={{ color: 'var(--ink-2)' }}>{outfit.vibe}</p>}
        <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
          {items.map(i => <span key={i.id} className="chip"><Swatches colors={i.colors?.slice(0, 1)} />{i.name}</span>)}
        </div>
        {!compact && outfit.tip && <div className="tip"><b>Stylist tip</b>{outfit.tip}</div>}
        {!compact && outfit.colorStory && <p className="small muted" style={{ fontStyle: 'italic' }}>{outfit.colorStory}</p>}
        <div className="outfit-actions">
          {onWear && (
            <button className="btn btn-sm btn-primary" onClick={onWear} disabled={worn}>
              {worn ? <><Check size={14} /> Logged for today</> : 'Wear this today'}
            </button>
          )}
          {tryable && (
            <button className="btn btn-sm btn-ghost" onClick={() => navigate(`/try-on?item=${tryable.id}`)}>
              <Sparkles size={14} /> Try on
            </button>
          )}
          {extra}
        </div>
      </div>
    </article>
  )
}
