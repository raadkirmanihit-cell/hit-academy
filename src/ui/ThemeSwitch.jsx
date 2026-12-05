import { useEffect, useRef, useState } from 'react'
import { Icon } from './icons.jsx'
import { getTheme, setTheme, shownTheme } from '../platform/theme.js'

const OPTIONS = [
  { id: 'light', label: 'Light', icon: Icon.sun },
  { id: 'dark', label: 'Dark', icon: Icon.moon },
  { id: 'system', label: 'Match my device', icon: Icon.monitor },
]

// The saved mode and the colours on screen now, kept in step with other tabs and the device setting.
function useTheme() {
  const [mode, setMode] = useState(getTheme)
  const [shown, setShown] = useState(() => shownTheme())
  useEffect(() => {
    const sync = () => { setMode(getTheme()); setShown(shownTheme()) }
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    window.addEventListener('hit-theme', sync)
    window.addEventListener('storage', sync)
    mq?.addEventListener?.('change', sync)
    return () => {
      window.removeEventListener('hit-theme', sync)
      window.removeEventListener('storage', sync)
      mq?.removeEventListener?.('change', sync)
    }
  }, [])
  return [mode, shown]
}

// Small sun / moon button in the top bar. Opens a menu with Light, Dark and Match my device.
export default function ThemeSwitch({ className = '' }) {
  const [mode, shown] = useTheme()
  const [open, setOpen] = useState(false)
  const ref = useRef()

  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const esc = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', esc)
    }
  }, [])

  const pick = (id) => { setTheme(id); setOpen(false) }
  const Now = shown === 'dark' ? Icon.moon : Icon.sun

  return (
    <div className={'menu theme-switch ' + className} ref={ref}>
      <button className="btn btn-ghost btn-sm theme-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu"
        aria-label={`Colour mode: ${OPTIONS.find((o) => o.id === mode).label}. Change`} title="Light or dark mode">
        <Now aria-hidden="true" />
      </button>
      {open && (
        <div className="menu-pop theme-pop" role="menu" aria-label="Colour mode">
          {OPTIONS.map(({ id, label, icon: I }) => (
            <button key={id} role="menuitemradio" aria-checked={mode === id} onClick={() => pick(id)}>
              <I aria-hidden="true" /> <span>{label}</span>
              {mode === id && <Icon.check className="theme-tick" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// Three small buttons for the page footer: Light, Dark, Match my device.
export function ThemeChoice() {
  const [mode] = useTheme()
  return (
    <div className="theme-choice" role="radiogroup" aria-label="Colour mode">
      <span className="theme-choice-label">Colour mode</span>
      {OPTIONS.map(({ id, label, icon: I }) => (
        <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => setTheme(id)}>
          <I width="15" height="15" aria-hidden="true" /> {id === 'system' ? 'Device' : label}
        </button>
      ))}
    </div>
  )
}
