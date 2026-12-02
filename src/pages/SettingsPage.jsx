import React, { useRef, useState } from 'react'
import { Eye, EyeOff, Check, MapPin, Download, Upload, RotateCcw, Trash2, ExternalLink } from 'lucide-react'
import { useStore } from '../lib/store.jsx'
import { testKey } from '../lib/ai.js'
import { geocode, getPosition } from '../lib/weather.js'

function Section({ title, sub, children }) {
  return (
    <section className="card card-pad stack" style={{ marginBottom: 16 }}>
      <div><h2 className="serif" style={{ fontSize: 20, fontWeight: 700 }}>{title}</h2>{sub && <p className="small muted" style={{ marginTop: 2 }}>{sub}</p>}</div>
      {children}
    </section>
  )
}

function Secret({ value, onChange, placeholder }) {
  const [show, setShow] = useState(false)
  return (
    <div style={{ position: 'relative' }}>
      <input className="input" type={show ? 'text' : 'password'} autoComplete="off" spellCheck={false} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} style={{ fontFamily: 'var(--mono)', fontSize: 13, paddingRight: 48 }} />
      <button type="button" className="icon-btn" style={{ position: 'absolute', right: 4, top: 4, width: 36, height: 36, background: 'none' }} onClick={() => setShow(s => !s)} aria-label={show ? 'Hide' : 'Show'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
    </div>
  )
}

export default function SettingsPage() {
  const s = useStore()
  const { settings, updateSettings, notify } = s
  const [key, setKey] = useState(settings.groqKey)
  const [keyState, setKeyState] = useState(null)
  const [hf, setHf] = useState(settings.hfToken)
  const [city, setCity] = useState('')
  const [confirm, setConfirm] = useState(null)
  const importRef = useRef()

  const saveKey = async () => {
    const k = key.trim()
    if (!k) { updateSettings({ groqKey: '' }); setKeyState(null); return notify('AI key removed') }
    setKeyState('testing')
    try { await testKey(k); updateSettings({ groqKey: k }); setKeyState('ok'); notify('AI stylist connected') }
    catch (e) { setKeyState(e.message) }
  }

  const setLoc = async (fn) => {
    try { const loc = await fn(); updateSettings({ location: loc, useWeather: true }); sessionStorage.removeItem('clore:weather'); notify(`Weather set to ${loc.label}`) }
    catch (e) { notify(e.message, 'error') }
  }

  const doExport = () => {
    const blob = new Blob([JSON.stringify(s.exportData())], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `clore-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const doImport = async (f) => {
    try { s.importData(JSON.parse(await f.text())); notify('Backup restored') } catch (e) { notify(e.message || 'Could not read that file', 'error') }
  }

  const DANGER = {
    sample: ['Reset to the sample wardrobe? Your items, looks and history will be replaced.', () => { s.resetSample(); notify('Sample wardrobe restored') }],
    clear: ['Remove every item, look and wear entry? Settings are kept.', () => { s.clearWardrobe(); notify('Wardrobe cleared') }],
    erase: ['Erase everything Cloré has stored in this browser, including keys and photos?', () => { s.eraseEverything() }],
  }

  return (
    <div className="page page-narrow">
      <div className="page-head"><div><h1>Settings</h1><p className="sub">Everything here stays in this browser.</p></div></div>

      <Section title="Profile">
        <label className="field"><span>What should Cloré call you?</span>
          <input className="input" value={settings.name} onChange={e => updateSettings({ name: e.target.value })} placeholder="Your first name" />
        </label>
      </Section>

      <Section title="AI stylist" sub="Optional. Without a key, Cloré uses its built-in rule-based stylist, which works offline.">
        <label className="field"><span>Groq API key</span>
          <Secret value={key} onChange={v => { setKey(v); setKeyState(null) }} placeholder="gsk_…" />
        </label>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-primary btn-sm" onClick={saveKey} disabled={keyState === 'testing' || key.trim() === settings.groqKey}>
            {keyState === 'testing' ? <><span className="spinner" /> Checking…</> : key.trim() ? 'Verify & save' : 'Remove key'}
          </button>
          {settings.groqKey && keyState !== 'testing' && key.trim() === settings.groqKey && <span className="chip chip-sage"><Check size={11} /> Connected</span>}
          <a className="link-btn row" style={{ gap: 4, marginLeft: 'auto' }} href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Get a free key <ExternalLink size={12} /></a>
        </div>
        {keyState && !['ok', 'testing'].includes(keyState) && <div className="notice notice-err">{keyState}</div>}
        <p className="small muted">Your key is sent only to Groq, directly from your browser. Cloré has no server that sees it.</p>
      </Section>

      <Section title="Virtual try-on" sub="Try-on runs on a free shared GPU on Hugging Face. A token gives you your own daily quota.">
        <label className="field"><span>Hugging Face token (optional)</span>
          <Secret value={hf} onChange={setHf} placeholder="hf_…" />
        </label>
        <div className="row">
          <button className="btn btn-primary btn-sm" disabled={hf.trim() === settings.hfToken} onClick={() => { updateSettings({ hfToken: hf.trim() }); notify(hf.trim() ? 'Token saved' : 'Token removed') }}>Save</button>
          <a className="link-btn row" style={{ gap: 4, marginLeft: 'auto' }} href="https://huggingface.co/settings/tokens" target="_blank" rel="noreferrer">Create a read token <ExternalLink size={12} /></a>
        </div>
      </Section>

      <Section title="Weather" sub={settings.location ? `Using: ${settings.location.label}` : 'Not set — outfits ignore the forecast.'}>
        <label className="row" style={{ cursor: 'pointer' }}>
          <input type="checkbox" checked={settings.useWeather} onChange={e => updateSettings({ useWeather: e.target.checked })} /> Weather-aware outfits
        </label>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setLoc(async () => ({ ...(await getPosition()), label: 'Current location' }))}><MapPin size={14} /> Use my location</button>
          <form className="row" style={{ flex: 1, minWidth: 220 }} onSubmit={e => { e.preventDefault(); if (city.trim()) setLoc(() => geocode(city.trim())) }}>
            <input className="input" value={city} onChange={e => setCity(e.target.value)} placeholder="…or type a city" style={{ padding: '8px 12px' }} />
            <button className="btn btn-sm btn-soft" type="submit">Set</button>
          </form>
        </div>
        <div className="row">
          <span className="small" style={{ fontWeight: 600 }}>Units</span>
          {['C', 'F'].map(u => <button key={u} className={`pill ${settings.unit === u ? 'active' : ''}`} style={{ padding: '6px 14px' }} onClick={() => updateSettings({ unit: u })}>°{u}</button>)}
        </div>
      </Section>

      <Section title="Your data" sub="Back up your wardrobe or move it to another device. Keys are never included in backups.">
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-ghost btn-sm" onClick={doExport}><Download size={14} /> Export backup</button>
          <button className="btn btn-ghost btn-sm" onClick={() => importRef.current.click()}><Upload size={14} /> Import backup</button>
          <input ref={importRef} type="file" accept="application/json,.json" hidden onChange={e => { const f = e.target.files[0]; if (f) doImport(f); e.target.value = '' }} />
        </div>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setConfirm('sample')}><RotateCcw size={14} /> Load sample wardrobe</button>
          <button className="btn btn-danger btn-sm" onClick={() => setConfirm('clear')}><Trash2 size={14} /> Clear wardrobe</button>
          <button className="btn btn-danger btn-sm" onClick={() => setConfirm('erase')}><Trash2 size={14} /> Erase everything</button>
        </div>
        {confirm && (
          <div className="notice notice-err" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ flex: 1 }}>{DANGER[confirm][0]}</span>
            <button className="btn btn-sm btn-danger" onClick={() => { DANGER[confirm][1](); setConfirm(null) }}>Confirm</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setConfirm(null)}>Cancel</button>
          </div>
        )}
        {s.persistError && <div className="notice notice-err">Your browser blocked saving. Data will be lost when you close this tab (private browsing?).</div>}
      </Section>

      <p className="small muted" style={{ textAlign: 'center', padding: '8px 0 24px' }}>
        Cloré v2 · <a href="https://github.com/yukthapriya/clore" target="_blank" rel="noreferrer">Source on GitHub</a>
      </p>
    </div>
  )
}
