import { useEffect, useRef, useState } from 'react'
import { useApp } from '../App.jsx'
import { backend } from '../platform/backend.js'
import { courseStats } from '../platform/progress.js'
import ThemeSwitch, { ThemeChoice } from './ThemeSwitch.jsx'
import { markBusinessTrial } from './Team.jsx'

export default function Topbar() {
  const { course, modules, user, paid, progress, go, signOut, resetProgress, authorMode, setAuthorMode, view, admin, isLive, practice, notify } = useApp()
  const [open, setOpen] = useState(false)
  const [settings, setSettings] = useState(false)
  const ref = useRef()
  const popRef = useRef()
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [])
  // While the account menu is open: the page behind stays still, the HIT Mentor button steps
  // aside, and the menu never runs past the bottom of the screen (it scrolls on its own instead).
  useEffect(() => {
    if (!open) { setSettings(false); return }
    const root = document.documentElement
    root.classList.add('menu-open')
    const fit = () => {
      const el = popRef.current
      if (el) el.style.maxHeight = `${Math.max(200, window.innerHeight - el.getBoundingClientRect().top - 12)}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => { root.classList.remove('menu-open'); window.removeEventListener('resize', fit) }
  }, [open])
  const pick = (name) => { setOpen(false); go(name) }
  const stats = paid ? courseStats(course, modules, progress, practice) : null
  // Jump to the "HIT Academy courses" section on the home page, from any screen.
  const showCourses = () => {
    const scroll = () => document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' })
    if (view.name === 'landing') scroll()
    else { go('landing'); setTimeout(scroll, 150) }
  }
  // "Request a refund" shows during the 14-day guarantee: own purchases from the last 14 days, or a seat buyer (the page checks seat packs).
  const refundable = !!user && (user.managesTeam || (user.purchases || []).some((p) => !p.team && p.productId !== 'hit-practice-topup' && p.status === 'paid' && (!p.paidAt || Date.now() - new Date(p.paidAt).getTime() < 14 * 864e5)))
  const initials = user?.name?.split(/\s+/).map((s) => s[0]).slice(0, 2).join('').toUpperCase()

  return (
    <>
      {!isLive && (
        <div className="preview-banner">
          <div className="wrap">
            <span><b>Preview mode.</b> Accounts and progress are saved in this browser only, and checkout takes no payment.</span>
          </div>
        </div>
      )}
      <header className="topbar">
        <div className="wrap topbar-inner">
          <button className="brand" onClick={() => go(user && paid ? 'dashboard' : 'landing')} aria-label="Home">
            <img src="img/brand/logo.webp" alt="" />
            <span>
              <span className="brand-name">HIT Academy</span><br />
              <span className="brand-sub">{course.org}</span>
            </span>
          </button>
          <div className="spacer" />
          <SiteSwitch view={view} go={go} />
          <button className="btn btn-ghost btn-sm nav-courses hide-phone" onClick={showCourses}>Courses</button>
          {user && <button className="btn btn-ghost btn-sm nav-courses hide-phone" aria-current={view.name === 'community' ? 'page' : undefined} onClick={() => go('community')}>Community</button>}
          {stats && view.name !== 'dashboard' && (
            <button className={'btn btn-ghost btn-sm' + (user ? '' : ' hide-phone')} onClick={() => go('dashboard')}>
              <span className="hide-phone">Dashboard</span> <span className="pill orange tnum">{stats.pctCert}%</span>
            </button>
          )}
          <ThemeSwitch className="hide-phone" />
          {!user && (
            <div className="row">
              <button className="btn btn-ghost btn-sm" onClick={() => go('signin', view.name === 'teams' ? { side: 'business' } : {})}>Sign in</button>
              {/* On the Business page, Start free opens the free Business trial (Module 1 in the business edition). */}
              <button className="btn btn-primary btn-sm" onClick={() => { if (view.name === 'teams') { markBusinessTrial(); go('signup', { side: 'business' }) } else go('signup') }}>Start free</button>
            </div>
          )}
          {user && (
            <div className="menu" ref={ref}>
              <button className="btn btn-ghost btn-sm menu-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account menu">
                <span className="avatar">{initials}</span>
              </button>
              {open && (
                <div className="menu-pop" role="menu" ref={popRef}>
                  <div className="menu-who">
                    <strong>{user.name}</strong>
                    <div className="small muted">{user.email}</div>
                  </div>
                  <div className="menu-group">
                    {paid && <button role="menuitem" onClick={() => pick('dashboard')}>My dashboard</button>}
                    <button role="menuitem" onClick={() => pick('progress')}>My progress</button>
                    {paid && <button role="menuitem" onClick={() => pick('certificate')}>My certificate</button>}
                    {(user.managesTeam || user.membership) && <button role="menuitem" onClick={() => pick('team')}>My team</button>}
                    {user.businessTrial && <button role="menuitem" onClick={() => pick('team')}>Sample manager page</button>}
                    <button role="menuitem" onClick={() => pick('community')}>Community</button>
                  </div>
                  <div className="menu-group">
                    {paid && <button role="menuitem" onClick={() => pick('reviews')}>Review the course</button>}
                    <button role="menuitem" onClick={() => pick('contact')}>Message us</button>
                    {refundable && <button role="menuitem" onClick={() => pick('refund')}>Request a refund</button>}
                    {admin && <button role="menuitem" onClick={() => pick('admin')}>Control board (admin)</button>}
                  </div>
                  <div className="menu-group">
                    <button role="menuitem" className="menu-toggle" aria-expanded={settings} onClick={() => setSettings((v) => !v)}>
                      <span>Settings</span><span className="menu-caret" aria-hidden="true">{settings ? '▴' : '▾'}</span>
                    </button>
                    {settings && (
                      <div className="menu-sub">
                        <button role="menuitem" onClick={() => pick('account')}>My name</button>
                        <div className="menu-theme phone-only"><ThemeChoice /></div>
                        <button role="menuitem" onClick={() => setAuthorMode(!authorMode)}>
                          {authorMode ? 'Hide' : 'Highlight'} content added beyond the module
                        </button>
                        {paid && <button role="menuitem" onClick={() => { setOpen(false); resetProgress() }}>Reset my progress</button>}
                        <button role="menuitem" onClick={() => { setOpen(false); requestDeletion(user, notify) }}>Delete my account</button>
                      </div>
                    )}
                  </div>
                  <div className="menu-group">
                    <button role="menuitem" onClick={() => { setOpen(false); signOut() }}>Sign out</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>
    </>
  )
}

// GDPR right to erasure (Art. 17): the request goes to Raad, who deletes the account from the
// control board within 30 days (Privacy Policy, section 6).
async function requestDeletion(user, notify) {
  const ok = window.confirm('Delete your account?\n\nWe will delete your account, progress, Arena role-plays and community posts within 30 days, and cancel any HIT Mentor subscription. If you earned a certificate, its record (name, ID and date) is kept so it can still be checked; ask us if you want it removed too. You will lose access to everything you bought. Payment records are kept as tax law requires.\n\nPress OK to send the request.')
  if (!ok) return
  try {
    await backend.sendMessage({ subject: 'Account deletion request', body: `Please delete my account (${user.email}) and my personal data, as described in the Privacy Policy.` })
    notify('Request sent. We will delete your account within 30 days and confirm by email.', 6000)
  } catch (e) { notify(`The request could not be sent: ${e.message} Please email info@humaninteractionstranslated.com instead.`, 8000) }
}

// Switch between the three sales pages: individuals (home), Business and universities.
// Desktop: two buttons for the other two pages. Phone: one "For" button with a small menu, so the top bar fits.
const SITES = [['landing', 'Individuals'], ['teams', 'Business'], ['universities', 'Universities']]
function SiteSwitch({ view, go }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', close); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  const here = view.name === 'teams' || view.name === 'universities' ? view.name : 'landing'
  const others = SITES.filter(([id]) => id !== here)
  return (
    <>
      {others.map(([id, label]) => <button key={id} className="btn btn-ghost btn-sm nav-courses nav-switch hide-phone" onClick={() => go(id)}>{label}</button>)}
      <div className="menu site-switch show-phone" ref={ref}>
        <button className="btn btn-ghost btn-sm nav-courses nav-switch" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((o) => !o)}>For <span className="menu-caret" aria-hidden="true">▾</span></button>
        {open && (
          <div className="menu-pop site-pop" role="menu">
            {SITES.map(([id, label]) => <button key={id} role="menuitem" aria-current={id === here ? 'page' : undefined} onClick={() => { setOpen(false); go(id) }}>{label}{id === here ? ' ✓' : ''}</button>)}
          </div>
        )}
      </div>
    </>
  )
}
