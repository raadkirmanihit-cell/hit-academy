// Which Level 1 learners see (Raad, 29 December 2026: "at any point, if it's not functioning well, we can always
// fall back to the old design"). One setting, VITE_ARENA_LEVEL1 in Vercel, read by the app and the server:
//   old (or not set): learners see the old Level 1 ("The frustrated colleague", "The rent increase"). Admins also
//                     see the five new role-plays, marked "Preview", to test them. This is the setting until the
//                     go-live rule is met (repeated test talks land where expected and it is clearly better).
//   new:              learners see the five new role-plays instead. Admins still see the old two, marked "Old
//                     design", so they can compare. Setting it back to old (and redeploying) switches back.
// Saved results of both designs always stay readable, whatever the setting.
const fromVite = (() => { try { return import.meta.env?.VITE_ARENA_LEVEL1 } catch { return undefined } })()
const fromNode = typeof process !== 'undefined' ? process.env?.VITE_ARENA_LEVEL1 : undefined
export const LEVEL1_DESIGN = String(fromVite || fromNode || 'old').trim().toLowerCase() === 'new' ? 'new' : 'old'
export const newLevel1Live = LEVEL1_DESIGN === 'new'
