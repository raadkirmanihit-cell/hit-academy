// Keeps the lessons a student's modules loaded from the server (api/content.js) for this browser tab,
// so a refresh shows them at once instead of fetching them again. sessionStorage: it ends when the tab
// is closed, and sign-out clears it. Each website build has its own entries, so a new deploy reloads them.
const PREFIX = 'hit.lessons|'
const BUILD = import.meta.url // the script's address, which changes with every build
const keyOf = (userId, edition, id) => `${PREFIX}${BUILD}|${userId}|${edition}|${id}`

// { found: { [id]: module }, missing: [id] }
export function cachedLessons(userId, edition, ids) {
  const found = {}, missing = []
  for (const id of ids) {
    let m = null
    try { m = JSON.parse(sessionStorage.getItem(keyOf(userId, edition, id)) || 'null') } catch { m = null }
    if (m && typeof m === 'object' && !m.outline) found[id] = m
    else missing.push(id)
  }
  return { found, missing }
}

export function keepLessons(userId, edition, modules) {
  for (const [id, m] of Object.entries(modules || {})) {
    try { sessionStorage.setItem(keyOf(userId, edition, id), JSON.stringify(m)) } catch { /* full or blocked: just fetch next time */ }
  }
}

export function forgetLessons() {
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i)
      if (k && k.startsWith(PREFIX)) sessionStorage.removeItem(k)
    }
  } catch { /* nothing kept */ }
}
