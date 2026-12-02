import React, { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, CheckCircle2, AlertTriangle, TrendingUp, ImagePlus, X, Plus, ShoppingBag } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { analyzePurchase } from '../lib/ai.js'
import { compressImage } from '../lib/image.js'
import { ItemImage, ScoreRing, SourceBadge, Empty } from '../components/ui.jsx'
import ItemEditor from '../components/ItemEditor.jsx'

const EXAMPLES = ['Forest green corduroy overshirt', 'Black pleated wool trousers', 'Rust suede chelsea boots', 'Oversized grey hoodie', 'Burgundy silk midi dress']

const VERDICT_COPY = {
  'Great Buy': 'This would earn its place.',
  'Good Addition': 'A solid pick that works with what you have.',
  Situational: 'Works for some outfits — buy it if you love it.',
  'Already Covered': 'You own something very similar already.',
  'Style Clash': 'This would be hard to style with your wardrobe.',
}

export default function ShoppingPage() {
  const { wardrobe, settings, notify } = useStore()
  const [text, setText] = useState('')
  const [photo, setPhoto] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [asked, setAsked] = useState('')
  const [adding, setAdding] = useState(false)
  const fileRef = useRef()

  const run = async () => {
    if (!text.trim() && !photo) return
    setLoading(true); setResult(null); setAsked(text.trim() || 'Photo')
    try {
      setResult(await analyzePurchase({ settings, description: text.trim(), imageDataUrl: photo, wardrobe }))
    } catch (e) { notify(e.message, 'error') } finally { setLoading(false) }
  }

  const pairs = (result?.pairsWell || [])
    .map(n => wardrobe.find(w => w.name.toLowerCase() === String(n).toLowerCase()) || wardrobe.find(w => w.name.toLowerCase().includes(String(n).toLowerCase()) || String(n).toLowerCase().includes(w.name.toLowerCase())))
    .filter(Boolean)

  const prefill = result && {
    name: text.trim() ? text.trim().replace(/^\w/, c => c.toUpperCase()) : '',
    category: result.detected?.category || 'top',
    colors: result.detected?.colors || [],
    style: result.detected?.style || [],
    imageUrl: photo,
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Should I buy it?</h1>
          <p className="sub">An honest second opinion before you check out.</p>
        </div>
      </div>

      <div className="split">
        <div className="card card-pad stack sticky">
          <label className="field"><span>Describe the piece</span>
            <textarea className="input" rows={4} value={text} onChange={e => setText(e.target.value)}
              placeholder="Colour, fabric, fit… e.g. “Forest green corduroy overshirt, slightly oversized”"
              onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) run() }} />
          </label>
          <div className="pill-row">
            {EXAMPLES.map(x => <button key={x} className="pill outline" style={{ fontSize: 12, padding: '6px 12px' }} onClick={() => setText(x)}>{x}</button>)}
          </div>
          {photo ? (
            <div className="thumb" style={{ height: 160 }}>
              <img src={photo} alt="Item to check" style={{ objectFit: 'contain', background: '#fff' }} />
              <button className="icon-btn" style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(26,26,26,.7)', color: '#fff' }} onClick={() => setPhoto(null)} aria-label="Remove photo"><X size={15} /></button>
            </div>
          ) : (
            <button className="btn btn-ghost btn-block" onClick={() => fileRef.current.click()}><ImagePlus size={16} /> Add a product photo (optional)</button>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={async e => { const f = e.target.files[0]; if (f) setPhoto(await compressImage(f)); e.target.value = '' }} />
          <button className="btn btn-primary btn-block" onClick={run} disabled={loading || (!text.trim() && !photo)}>
            {loading ? <><span className="spinner" /> Checking your wardrobe…</> : <><Sparkles size={16} /> Analyse</>}
          </button>
          <p className="small muted" style={{ textAlign: 'center' }}>
            {settings.groqKey ? 'AI stylist on.' : <>Using the Cloré engine. <Link to="/settings" className="link-btn">Add AI</Link> for photo understanding.</>}
          </p>
        </div>

        <div>
          {loading && [180, 90, 130].map((h, i) => <div key={i} className="skeleton" style={{ height: h, marginBottom: 12 }} />)}

          {!loading && result && (
            <div className="stack">
              <div className="card elevated card-pad">
                <div className="row between" style={{ marginBottom: 14 }}>
                  <p className="label" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>“{asked}”</p>
                  <SourceBadge source={result.source} />
                </div>
                <div className="row" style={{ gap: 18 }}>
                  <ScoreRing score={result.score} />
                  <div>
                    <p className="serif" style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.1 }}>{result.verdict}</p>
                    <p className="small muted" style={{ margin: '4px 0 8px' }}>{VERDICT_COPY[result.verdict] || ''}</p>
                    {result.outfitCount > 0 && <p className="row small" style={{ gap: 6, fontWeight: 600 }}><TrendingUp size={14} style={{ color: 'var(--mink)' }} /> Unlocks ~{result.outfitCount} new outfit{result.outfitCount === 1 ? '' : 's'}</p>}
                  </div>
                </div>
              </div>
              {result.notice && <div className="notice notice-info">{result.notice}</div>}
              <div className="card card-pad">
                <p className="label" style={{ marginBottom: 8 }}>Why</p>
                <p style={{ lineHeight: 1.6 }}>{result.whyItWorks}</p>
              </div>
              {pairs.length > 0 && (
                <div className="card card-pad">
                  <p className="label" style={{ marginBottom: 12 }}>Pairs well with</p>
                  <div className="row" style={{ gap: 10, overflowX: 'auto', alignItems: 'flex-start' }}>
                    {pairs.map(i => (
                      <Link key={i.id} to={`/wardrobe?item=${i.id}`} style={{ width: 92, flexShrink: 0, textDecoration: 'none' }}>
                        <ItemImage item={i} style={{ width: 92, height: 110 }} />
                        <p className="small" style={{ fontSize: 11, marginTop: 6, lineHeight: 1.25 }}>{i.name}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {result.gaps && <div className="notice notice-ok"><CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />{result.gaps}</div>}
              {result.caution && <div className="notice notice-info"><AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1, color: 'var(--mink)' }} />{result.caution}</div>}
              <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
                <button className="btn btn-primary" onClick={() => setAdding(true)}><Plus size={16} /> I bought it — add to wardrobe</button>
                <button className="btn btn-ghost" onClick={() => { setResult(null); setText(''); setPhoto(null) }}>Check another</button>
              </div>
            </div>
          )}

          {!loading && !result && (
            <Empty icon={ShoppingBag} title="Buy less, wear more">Describe something you're eyeing. Cloré scores it against your wardrobe, shows what it pairs with and flags near-duplicates.</Empty>
          )}
        </div>
      </div>
      {adding && <ItemEditor initial={prefill} onClose={() => setAdding(false)} />}
    </div>
  )
}
