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

// Levels 2 and 3 (Raad, 30 December 2026: "create level two and level three first, under the same conditions of
// level one", then tune their difficulty separately). Same idea, one setting per level, read by the app and the
// server: VITE_ARENA_LEVEL2 for Intermediate, VITE_ARENA_LEVEL3 for Advanced. old (or not set) = learners keep the
// old role-plays of that level and admins see the new five as "Preview"; new = learners get the new five.
// Vite only replaces import.meta.env.X when X is written out in full, so each name is spelt out once.
const v2 = (() => { try { return import.meta.env?.VITE_ARENA_LEVEL2 } catch { return undefined } })()
const v3 = (() => { try { return import.meta.env?.VITE_ARENA_LEVEL3 } catch { return undefined } })()
const node = (name) => (typeof process !== 'undefined' ? process.env?.[name] : undefined)
const isNew = (v) => String(v || 'old').trim().toLowerCase() === 'new'
export const newLevel2Live = isNew(v2 || node('VITE_ARENA_LEVEL2'))
export const newLevel3Live = isNew(v3 || node('VITE_ARENA_LEVEL3'))

// The rulebook designs, by level: which design a level uses and whether learners see it yet.
export const RULEBOOK_DESIGNS = { l1: 'Beginner', l2: 'Intermediate', l3: 'Advanced' }
export const designLive = { l1: newLevel1Live, l2: newLevel2Live, l3: newLevel3Live }
// True for a role-play or a saved report built on the rulebook (any level).
export const isRulebook = (x) => Object.hasOwn(RULEBOOK_DESIGNS, typeof x === 'string' ? x : x?.design)
// Is the new design live for learners at this level ('Beginner', 'Intermediate', 'Advanced')?
export const levelLive = (level) => Object.entries(RULEBOOK_DESIGNS).some(([d, l]) => l === level && designLive[d])
