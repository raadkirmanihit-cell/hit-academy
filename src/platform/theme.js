// Colour mode: 'light', 'dark' or 'system' (follow the device). Saved per browser.
// index.html applies the saved choice before the app loads, so the page never flashes the wrong colours.
const KEY = 'hit-theme'
const MODES = ['light', 'dark', 'system']

export function getTheme() {
  try { const t = localStorage.getItem(KEY); return MODES.includes(t) ? t : 'system' } catch { return 'system' }
}

export function setTheme(mode) {
  const t = MODES.includes(mode) ? mode : 'system'
  try { t === 'system' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, t) } catch { /* private mode */ }
  applyTheme(t)
  window.dispatchEvent(new CustomEvent('hit-theme', { detail: t }))
}

export function applyTheme(mode) {
  const root = document.documentElement
  if (mode === 'light' || mode === 'dark') root.dataset.theme = mode
  else delete root.dataset.theme
}

// What the page is showing right now, after "system" is resolved.
export function shownTheme(mode = getTheme()) {
  if (mode !== 'system') return mode
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
