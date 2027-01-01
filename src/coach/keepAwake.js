import { useEffect } from 'react'

// Keeps the phone's screen on while an Arena role-play runs (Raad, 1 January 2027): in hands-free
// nobody touches the screen, so it used to dim and lock mid-conversation. Uses the Screen Wake Lock
// API (Chrome/Android, Safari/iOS 16.4+, Edge). The browser drops the lock whenever the page is
// hidden, so it is asked for again when the learner comes back. Where the API is missing, nothing
// happens and the screen follows the device's own settings, as before.
export function useKeepAwake(active) {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !navigator.wakeLock?.request) return
    let lock = null, gone = false
    const take = async () => {
      if (gone || lock || document.visibilityState !== 'visible') return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (gone) { lock.release().catch(() => {}); lock = null; return }
        lock.addEventListener?.('release', () => { lock = null })
      } catch { lock = null } // refused (battery saver, not allowed): the screen just behaves as usual
    }
    const onVisible = () => { if (document.visibilityState === 'visible') take() }
    take()
    document.addEventListener('visibilitychange', onVisible)
    // Some browsers only grant the lock after a tap on the page: try again on the next one.
    document.addEventListener('pointerdown', take, { passive: true })
    return () => {
      gone = true
      document.removeEventListener('visibilitychange', onVisible)
      document.removeEventListener('pointerdown', take)
      lock?.release().catch(() => {}); lock = null
    }
  }, [active])
}
