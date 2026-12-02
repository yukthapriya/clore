import React, { Suspense, lazy, useEffect } from 'react'
import { Routes, Route, NavLink, Link, Navigate, useLocation } from 'react-router-dom'
import { Home, Shirt, Sparkles, Heart, ShoppingBag, Settings as SettingsIcon, Wand2 } from 'lucide-react'
import { useStore } from './lib/store.jsx'
import { Toast } from './components/ui.jsx'
import HomePage from './pages/HomePage.jsx'
import WardrobePage from './pages/WardrobePage.jsx'
import StylePage from './pages/StylePage.jsx'
import LooksPage from './pages/LooksPage.jsx'
import ShoppingPage from './pages/ShoppingPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import OnboardingPage from './pages/OnboardingPage.jsx'

const TryOnPage = lazy(() => import('./pages/TryOnPage.jsx'))

const TABS = [
  { to: '/', icon: Home, label: 'Home', long: 'Home', end: true },
  { to: '/wardrobe', icon: Shirt, label: 'Closet', long: 'Wardrobe' },
  { to: '/style', icon: Sparkles, label: 'Style', long: 'Style me' },
  { to: '/looks', icon: Heart, label: 'Looks', long: 'Looks & history' },
  { to: '/shop', icon: ShoppingBag, label: 'Shop', long: 'Should I buy it?' },
]

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  const { settings } = useStore()

  if (!settings.onboarded) return <><OnboardingPage /><Toast /></>

  return (
    <div className="app">
      <ScrollTop />
      <aside className="sidebar">
        <Link to="/" className="brand"><span className="brand-mark">C</span>Cloré</Link>
        {TABS.map(t => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
            <t.icon size={18} /> {t.long}
          </NavLink>
        ))}
        <NavLink to="/try-on" className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}><Wand2 size={18} /> Virtual try-on</NavLink>
        <div className="spacer" />
        <NavLink to="/settings" className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}><SettingsIcon size={18} /> Settings</NavLink>
        <p className="side-note">Your wardrobe is stored privately in this browser.</p>
      </aside>

      <main className="main">
        <header className="topbar mobile-only">
          <Link to="/" className="brand"><span className="brand-mark">C</span>Cloré</Link>
          <div className="row" style={{ gap: 8 }}>
            <Link to="/try-on" className="icon-btn" aria-label="Virtual try-on"><Wand2 size={18} /></Link>
            <Link to="/settings" className="icon-btn" aria-label="Settings"><SettingsIcon size={18} /></Link>
          </div>
        </header>
        <Suspense fallback={<div className="page"><div className="skeleton" style={{ height: 300, marginTop: 60 }} /></div>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/wardrobe" element={<WardrobePage />} />
            <Route path="/style" element={<StylePage />} />
            <Route path="/looks" element={<LooksPage />} />
            <Route path="/shop" element={<ShoppingPage />} />
            <Route path="/try-on" element={<TryOnPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            {/* legacy routes */}
            <Route path="/outfits" element={<Navigate to="/style" replace />} />
            <Route path="/shopping" element={<Navigate to="/shop" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      <nav className="bottom-nav" aria-label="Main">
        <div className="inner">
          {TABS.map(t => (
            <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}>
              {({ isActive }) => <><t.icon size={22} strokeWidth={isActive ? 2.2 : 1.6} />{t.label}</>}
            </NavLink>
          ))}
        </div>
      </nav>
      <Toast />
    </div>
  )
}
