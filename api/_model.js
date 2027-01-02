// The model conversation behind each new Level 1 role-play (Raad, 31 December 2026 and 2 January 2027).
// When it becomes AVAILABLE (Raad's words on the calls):
//   - a pass (65 or more) on any attempt: free;
//   - two proper attempts without a pass: free;
//   - one proper attempt without a pass: the learner may open it for MODEL_TOKENS (25) tokens;
//   - no proper attempt yet: locked.
// Available is not open: it stays closed until the learner chooses to open it, after a warning. Once opened,
// that role-play is PRACTICE ONLY for that learner: later attempts get a report but can't pass (blocked
// 'model'), so the pass for the level has to come from another role-play. Passes earned before opening are kept.
// A proper attempt got a report, reached the minimum replies for a pass (MIN_TURNS), and was not blocked (the
// conduct, cheating, too-short or ended rules) or stopped under the safety rules (those are never scored).
// Opening is kept in the user's app_metadata (model_talks), so no SQL is needed.
// If every model-talk role-play of a level has been opened without a pass, the learner can't pass that level
// here: the card warns before the last one, and we can reset it by hand (remove model_talks.<id> in Supabase).
import { db, chargeCoach, isAdmin } from './_lib.js'
import { MODEL_TALKS } from './_model-talks.js'
import { MIN_TURNS, MODEL_TOKENS } from '../src/coach/scoring.js'
import { scenarioById } from '../src/coach/scenarios.js'

export { MODEL_TOKENS }

const metaOf = async (user) => {
  const { data } = await db().auth.admin.getUserById(user.id)
  return data?.user?.app_metadata || user.app_metadata || {}
}
const opened = (meta, id) => !!meta?.model_talks?.[id]?.seenAt

// A proper attempt (see above). Exported for the free test.
export function isProper(a, level) {
  if (!a) return false
  if ((a.learner_turns || 0) < (MIN_TURNS[level] || 0)) return false
  if (a.report?.score?.blocked) return false
  return true
}

// The rule itself, on a list of this learner's attempts at one role-play (free test: scripts/arena-eval/model-test.mjs).
export function decide(list, level) {
  if (list.some((a) => a.passed)) return { state: 'available', why: 'passed', passed: true }
  const proper = list.filter((a) => isProper(a, level)).length
  if (proper >= 2) return { state: 'available', why: 'two-tries' }
  if (proper === 1) return { state: 'buy', tokens: MODEL_TOKENS }
  return { state: 'locked' }
}

// Whether opening this one would leave no role-play on its level that can still count (and the level isn't passed).
export function isLastCounting(scenarioId, level, meta, passedIds) {
  const same = Object.keys(MODEL_TALKS).filter((id) => scenarioById(id)?.level === level)
  if (same.some((id) => passedIds.has(id))) return false
  return same.filter((id) => id !== scenarioId && !opened(meta, id)).length === 0
}

// { state: 'none' | 'locked' | 'buy' | 'available' | 'open', why?, tokens?, passed?, last? }
export async function modelState(user, scenarioId, meta) {
  const sc = scenarioById(scenarioId)
  if (!sc || !MODEL_TALKS[scenarioId]) return { state: 'none' }
  meta ||= await metaOf(user)
  if (opened(meta, scenarioId)) return { state: 'open', ...(isAdmin(user) ? { admin: true } : {}) }
  if (isAdmin(user)) return { state: 'available', why: 'admin' }
  const { data, error } = await db().from('practice_attempts').select('scenario_id, passed, learner_turns, report').eq('user_id', user.id).eq('level', sc.level).limit(500)
  if (error) throw error
  const all = data || []
  const st = decide(all.filter((a) => a.scenario_id === scenarioId), sc.level)
  if (st.state === 'locked' || st.passed) return st
  const passedIds = new Set(all.filter((a) => a.passed).map((a) => a.scenario_id))
  return { ...st, last: isLastCounting(scenarioId, sc.level, meta, passedIds) }
}

async function remember(user, meta, scenarioId, patch) {
  const talks = { ...(meta.model_talks || {}) }
  talks[scenarioId] = { ...(talks[scenarioId] || {}), ...patch }
  const { error } = await db().auth.admin.updateUserById(user.id, { app_metadata: { ...meta, model_talks: talks } })
  if (error) throw error
}

// GET ?model=<scenarioId>: the state, and the talk itself only once the learner has opened it.
export async function modelGet(res, user, scenarioId) {
  const st = await modelState(user, scenarioId)
  return res.status(200).json(st.state === 'open' ? { ...st, talk: MODEL_TALKS[scenarioId] } : st)
}

// POST action 'model-open': the learner chose to open it (after the warning). Free when available, MODEL_TOKENS
// when it can only be bought. From now on this role-play is practice only for them.
export async function modelOpen(res, user, scenarioId) {
  const meta = await metaOf(user)
  const st = await modelState(user, scenarioId, meta)
  if (st.state === 'open') return modelGet(res, user, scenarioId)
  if (st.state !== 'available' && st.state !== 'buy') return res.status(409).json({ error: 'The model conversation becomes available after your first full attempt at this role-play.', code: 'model_locked' })
  if (st.state === 'buy') {
    const stop = await chargeCoach(user, { practice: true, amount: MODEL_TOKENS })
    if (stop) return res.status(stop.status).json(stop.body)
  }
  const now = new Date().toISOString()
  await remember(user, meta, scenarioId, { seenAt: now, ...(st.state === 'buy' ? { bought: now } : {}) })
  return res.status(200).json({ state: 'open', talk: MODEL_TALKS[scenarioId], ...(isAdmin(user) ? { admin: true } : {}) })
}

// Practice only: the learner has opened this role-play's model conversation (checked when a report is made,
// whenever the role-play started, so opening it in another tab mid-talk doesn't help).
export async function practiceOnly(user, scenarioId) {
  if (!MODEL_TALKS[scenarioId] || isAdmin(user)) return false // admins are never locked out of anything (Raad, 2 January 2027)
  return opened(await metaOf(user), scenarioId)
}

// The role-plays that are practice only for this learner (model conversation opened), for the Arena picker.
export async function practiceOnlyIds(user) {
  const talks = (await metaOf(user))?.model_talks || {}
  return Object.keys(talks).filter((id) => talks[id]?.seenAt && MODEL_TALKS[id])
}
