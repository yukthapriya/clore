import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Sparkles, Upload, RefreshCw, Download, Check, Info, User } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { compressImage, downloadDataUrl } from '../lib/image.js'
import { runTryOn } from '../lib/tryon.js'
import { ItemImage } from '../components/ui.jsx'

const TRYABLE = ['top', 'outerwear', 'dress', 'bottom']

export default function TryOnPage() {
  const { wardrobe, avatar, setAvatar, settings, addTryOn, notify } = useStore()
  const [params] = useSearchParams()
  const tryable = wardrobe.filter(i => TRYABLE.includes(i.category))
  const [garment, setGarment] = useState(() => wardrobe.find(i => i.id === params.get('item')) || null)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const avatarRef = useRef(), garmentRef = useRef()

  useEffect(() => {
    if (!loading) return
    const t0 = Date.now()
    const id = setInterval(() => setElapsed(Math.round((Date.now() - t0) / 1000)), 1000)
    return () => clearInterval(id)
  }, [loading])

  const onAvatar = async (f) => { if (!f) return; setAvatar(await compressImage(f, 1024, 0.9)); setResult(null) }
  const onGarment = async (f) => {
    if (!f) return
    const url = await compressImage(f, 1024, 0.9)
    setGarment({ id: 'upload', name: f.name.replace(/\.[^.]+$/, '') || 'Uploaded piece', category: 'top', imageUrl: url })
    setResult(null)
  }

  const run = async () => {
    setLoading(true); setError(null); setResult(null); setElapsed(0)
    try {
      const garmentDataUrl = garment.imageUrl.startsWith('data:') ? garment.imageUrl : await compressImage(garment.imageUrl, 1024, 0.92)
      const out = await runTryOn({ personDataUrl: avatar, garmentDataUrl, category: garment.category, name: garment.name, hfToken: settings.hfToken, onStatus: setStatus })
      setResult(out)
      addTryOn({ image: out, itemId: garment.id, itemName: garment.name })
      notify('Saved to Looks → Try-ons')
    } catch (e) {
      setError(e.message || 'Try-on failed')
    } finally { setLoading(false); setStatus('') }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Virtual try-on</h1>
          <p className="sub">See a piece on you, powered by the open-source IDM-VTON model.</p>
        </div>
      </div>

      <div className="split">
        <div className="stack sticky">
          <div className="card card-pad">
            <div className="row between" style={{ marginBottom: 10 }}>
              <p className="label">1 · Your photo</p>
              {avatar && <button className="link-btn" onClick={() => avatarRef.current.click()}>Change</button>}
            </div>
            {avatar ? (
              <div className="thumb" style={{ height: 300 }}><img src={avatar} alt="You" style={{ objectFit: 'contain', background: '#fff' }} /></div>
            ) : (
              <button className="dropzone" style={{ height: 220 }} onClick={() => avatarRef.current.click()}>
                <User size={26} />
                <p style={{ fontWeight: 700 }}>Upload a full-body photo</p>
                <p className="small muted">Stand straight, facing the camera · plain background · good light</p>
              </button>
            )}
            <input ref={avatarRef} type="file" accept="image/*" hidden onChange={e => { onAvatar(e.target.files[0]); e.target.value = '' }} />
          </div>

          <div className="card card-pad">
            <div className="row between" style={{ marginBottom: 10 }}>
              <p className="label">2 · The piece</p>
              <button className="link-btn row" style={{ gap: 4 }} onClick={() => garmentRef.current.click()}><Upload size={13} /> Upload</button>
            </div>
            <input ref={garmentRef} type="file" accept="image/*" hidden onChange={e => { onGarment(e.target.files[0]); e.target.value = '' }} />
            {garment?.id === 'upload' && (
              <div className="row" style={{ marginBottom: 12 }}>
                <ItemImage item={garment} style={{ width: 64, height: 80 }} />
                <div className="small"><b>{garment.name}</b><br /><span className="muted">Uploaded · flat-lay photos work best</span></div>
              </div>
            )}
            <div className="item-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              {tryable.map(i => (
                <button key={i.id} className="thumb item-tile" onClick={() => { setGarment(i); setResult(null) }} style={{ outline: garment?.id === i.id ? '3px solid var(--ink)' : 'none', outlineOffset: -3 }} aria-label={i.name} title={i.name}>
                  <ItemImage item={i} style={{ position: 'absolute', inset: 0, borderRadius: 0 }} />
                  {garment?.id === i.id && <span className="badge" style={{ background: 'var(--ink)', color: '#fff' }}><Check size={10} /></span>}
                </button>
              ))}
            </div>
          </div>

          <button className="btn btn-primary btn-block" disabled={!avatar || !garment || loading} onClick={run} style={{ padding: 16 }}>
            {loading ? <><span className="spinner" /> {status || 'Working…'} {elapsed > 0 && `· ${elapsed}s`}</> : <><Sparkles size={18} /> Try {garment ? garment.name : 'it'} on</>}
          </button>
        </div>

        <div className="stack">
          {error && <div className="notice notice-err">{error}</div>}
          {result ? (
            <div className="card" style={{ overflow: 'hidden' }}>
              <img src={result} alt={`You wearing ${garment?.name}`} style={{ width: '100%' }} />
              <div className="card-pad row between">
                <p style={{ fontWeight: 600 }}>Wearing: {garment?.name}</p>
                <div className="row">
                  <button className="btn btn-sm btn-ghost" onClick={() => downloadDataUrl(result, `clore-tryon.jpg`)}><Download size={14} /> Save</button>
                  <button className="btn btn-sm btn-ghost" onClick={run}><RefreshCw size={14} /> Again</button>
                </div>
              </div>
            </div>
          ) : loading ? (
            <div className="skeleton" style={{ height: 480, display: 'grid', placeItems: 'center' }}>
              <p className="small muted" style={{ textAlign: 'center', maxWidth: 280 }}>Rendering on a shared GPU. This usually takes 30–90 seconds, longer if there's a queue.</p>
            </div>
          ) : (
            <div className="card card-pad stack">
              <p className="serif" style={{ fontSize: 22, fontWeight: 700 }}>How it works</p>
              <p className="small" style={{ color: 'var(--ink-2)', lineHeight: 1.6 }}>Your photo and the garment are sent to the public IDM-VTON model on Hugging Face, which redraws the garment onto you. Nothing is stored on Cloré's side — results are saved only in this browser.</p>
              <div className="notice notice-info"><Info size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>The free shared GPU has a daily limit per visitor. If you hit it, add a free Hugging Face token in <Link to="/settings" className="link-btn">Settings</Link> for your own quota.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
