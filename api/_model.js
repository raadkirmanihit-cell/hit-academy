// The model conversation behind each new Level 1 role-play (Raad, 31 December 2026).
// Unlock rules (Raad's words on the call):
//   - a pass (65 or more) on any attempt: open, free;
//   - two proper attempts without a pass: open, free;
//   - one proper attempt without a pass: the learner may unlock it for MODEL_TOKENS (25) tokens;
//   - no proper attempt yet: locked.
// A proper attempt got a report, reached the minimum replies for a pass (MIN_TURNS), and was not stopped by the
// safety, off-topic or cheating rules (those are blocked or never scored). Viewing is remembered in the user's
// app_metadata (model_talks), so a later pass is marked "after model talk" for the admin board. No SQL needed.
import { db, chargeCoach, isAdmin } from './_lib.js'
import { MODEL_TALKS } from './_model-talks.js'
import { MIN_TURNS, MODEL_TOKENS } from '../src/coach/scoring.js'
import { scenarioById } from '../src/coach/scenarios.js'

export { MODEL_TOKENS }

const metaOf = async (user) => {
  const { data } = await db().auth.admin.getUserById(user.id)
  return data?.user?.app_metadata || user.app_metadata || {}
}

// A proper attempt (see above). Exported for the free test.
export function isProper(a, level) {
  if (!a) return false
  if ((a.learner_turns || 0) < (MIN_TURNS[level] || 0)) return false
  const s = a.report?.score
  if (s?.blocked) return false
  return true
}

// The rule itself, on a list of this learner's attempts at one role-play (free test: scripts/arena-eval/model-test.mjs).
export function decide(list, level) {
  if (list.some((a) => a.passed)) return { state: 'open', why: 'passed' }
  const proper = list.filter((a) => isProper(a, level)).length
  if (proper >= 2) return { state: 'open', why: 'two-tries' }
  if (proper === 1) return { state: 'buy', tokens: MODEL_TOKENS }
  return { state: 'locked' }
}

// { state: 'none' | 'locked' | 'buy' | 'open', why, tokens }
export async function modelState(user, scenarioId, meta) {
  const sc = scenarioById(scenarioId)
  if (!sc || !MODEL_TALKS[scenarioId]) return { state: 'none' }
  meta ||= await metaOf(user)
  if (isAdmin(user)) return { state: 'open', why: 'admin' }
  if (meta.model_talks?.[scenarioId]?.bought) return { state: 'open', why: 'bought' }
  const { data, error } = await db().from('practice_attempts').select('passed, learner_turns, report').eq('user_id', user.id).eq('scenario_id', scenarioId).limit(200)
  if (error) throw error
  return decide(data || [], sc.level)
}

async function remember(user, meta, scenarioId, patch) {
  const talks = { ...(meta.model_talks || {}) }
  talks[scenarioId] = { ...(talks[scenarioId] || {}), ...patch }
  await db().auth.admin.updateUserById(user.id, { app_metadata: { ...meta, model_talks: talks } })
}

// GET ?model=<scenarioId>: the state, and the talk itself when open (marks it as seen).
export async function modelGet(res, user, scenarioId) {
  const meta = await metaOf(user)
  const st = await modelState(user, scenarioId, meta)
  if (st.state !== 'open') return res.status(200).json(st)
  if (!meta.model_talks?.[scenarioId]?.seenAt) await remember(user, meta, scenarioId, { seenAt: new Date().toISOString() }).catch((e) => console.error('model seen', e))
  return res.status(200).json({ ...st, talk: MODEL_TALKS[scenarioId] })
}

// POST action 'model-unlock': spend MODEL_TOKENS, only when the state is 'buy'.
export async function modelUnlock(res, user, scenarioId) {
  const meta = await metaOf(user)
  const st = await modelState(user, scenarioId, meta)
  if (st.state === 'open') return modelGet(res, user, scenarioId)
  if (st.state !== 'buy') return res.status(409).json({ error: 'The model conversation opens after your first full attempt at this role-play.', code: 'model_locked' })
  const stop = await chargeCoach(user, { practice: true, amount: MODEL_TOKENS })
  if (stop) return res.status(stop.status).json(stop.body)
  await remember(user, meta, scenarioId, { bought: new Date().toISOString() })
  return modelGet(res, user, scenarioId)
}

// Whether this user had seen the model before a role-play started (for the admin note on a pass).
export const seenModelBefore = (user, scenarioId, startedAt) => {
  const seen = user?.app_metadata?.model_talks?.[scenarioId]?.seenAt
  return !!seen && (!startedAt || new Date(seen) <= new Date(startedAt))
}
