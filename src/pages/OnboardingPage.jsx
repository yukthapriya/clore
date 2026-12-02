import React, { useState } from 'react'
import { ChevronRight, Sparkles, ShoppingBag, Wand2, Shirt, Lock } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { seedWardrobe } from '../lib/seed.js'
import { ItemImage } from '../components/ui.jsx'

const FEATURES = [
  { icon: Shirt, title: 'Your closet, digitised', text: 'Snap a photo — colours and details are tagged for you.' },
  { icon: Sparkles, title: 'Outfits for today', text: 'Complete looks from what you own, tuned to the weather and the occasion.' },
  { icon: ShoppingBag, title: 'Should I buy it?', text: 'Score any piece against your wardrobe before you check out.' },
  { icon: Wand2, title: 'Virtual try-on', text: 'See a piece on you with an open-source diffusion model.' },
]

export default function OnboardingPage() {
  const { updateSettings, wardrobe, clearWardrobe } = useStore()
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const preview = (wardrobe.length ? wardrobe : seedWardrobe()).slice(0, 6)

  const finish = (startEmpty) => {
    if (startEmpty) clearWardrobe()
    updateSettings({ onboarded: true, name: name.trim() })
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', background: 'linear-gradient(180deg, rgba(232,197,176,.35), var(--cream) 55%)' }}>
      <div style={{ width: '100%', maxWidth: 1040, margin: '0 auto', padding: '28px 22px 36px', display: 'flex', flexDirection: 'column' }}>
        <div className="row between">
          <span className="brand"><span className="brand-mark">C</span>Cloré</span>
          <div className="row" style={{ gap: 6 }}>
            {[0, 1].map(i => <span key={i} style={{ width: i === step ? 22 : 6, height: 6, borderRadius: 3, background: i <= step ? 'var(--ink)' : 'rgba(26,26,26,.15)', transition: 'all .3s' }} />)}
          </div>
        </div>

        {step === 0 ? (
          <div className="split" style={{ flex: 1, alignItems: 'center', paddingTop: 32, gridTemplateColumns: undefined }}>
            <div style={{ animation: 'fadeUp .5s ease both' }}>
              <p className="label">Your AI personal stylist</p>
              <h1 className="serif" style={{ fontSize: 'clamp(40px, 7vw, 64px)', fontWeight: 700, lineHeight: 1.02, letterSpacing: '-0.03em', margin: '12px 0 16px' }}>Dress like the <i>main character.</i></h1>
              <p style={{ fontSize: 17, color: 'var(--ink-2)', maxWidth: 460, marginBottom: 28 }}>Cloré knows your wardrobe and builds outfits from it — every morning, for every occasion.</p>
              <div className="stack" style={{ maxWidth: 460, marginBottom: 30 }}>
                {FEATURES.map(f => (
                  <div key={f.title} className="row" style={{ alignItems: 'flex-start', gap: 14 }}>
                    <div className="icon-btn" style={{ background: 'var(--paper)', color: 'var(--mink)' }}><f.icon size={18} /></div>
                    <div><p style={{ fontWeight: 700 }}>{f.title}</p><p className="small muted">{f.text}</p></div>
                  </div>
                ))}
              </div>
              <button className="btn btn-primary" style={{ padding: '16px 28px', fontSize: 16 }} onClick={() => setStep(1)}>Get started <ChevronRight size={18} /></button>
              <p className="small muted row" style={{ gap: 6, marginTop: 14 }}><Lock size={13} /> Free. No account. Your data never leaves your browser.</p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, maxWidth: 420, width: '100%', justifySelf: 'center' }}>
              {preview.map((i, k) => <ItemImage key={i.id} item={i} style={{ aspectRatio: '3/4', borderRadius: 16, transform: `translateY(${k % 3 === 1 ? 24 : 0}px)`, boxShadow: '0 10px 30px rgba(0,0,0,.08)' }} />)}
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', maxWidth: 480, width: '100%', margin: '0 auto', paddingTop: 32, animation: 'fadeUp .4s ease both' }}>
            <h1 className="serif" style={{ fontSize: 36, fontWeight: 700, lineHeight: 1.1, marginBottom: 10 }}>Let's set you up.</h1>
            <p style={{ color: 'var(--ink-2)', marginBottom: 24 }}>You can explore with a sample wardrobe first, or start with an empty closet and add your own pieces.</p>
            <label className="field" style={{ marginBottom: 22 }}><span>Your first name (optional)</span>
              <input className="input" value={name} onChange={e => setName(e.target.value)} placeholder="So we can say good morning properly" autoFocus />
            </label>
            <button className="btn btn-primary btn-block" style={{ padding: 16 }} onClick={() => finish(false)}>Explore with the sample wardrobe</button>
            <button className="btn btn-ghost btn-block" style={{ padding: 15, marginTop: 10 }} onClick={() => finish(true)}>Start with an empty closet</button>
            <p className="small muted" style={{ marginTop: 18, textAlign: 'center' }}>Want the AI stylist? Add a free Groq key any time in Settings. Everything works without one.</p>
          </div>
        )}
      </div>
    </div>
  )
}
