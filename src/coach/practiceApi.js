// The Arena calls to our server (live site only). See api/practice.js.
import { backend } from '../platform/backend.js'

const err = (code, message) => Object.assign(new Error(message), { code })

async function call(method, body, signal, query = '') {
  const token = await backend.getToken()
  if (!token) throw err('not_granted', 'Please sign in to practise.')
  let r
  try {
    r = await fetch('/api/practice' + query, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal,
    })
  } catch (e) {
    if (e?.name === 'AbortError') throw err('cancelled', 'Cancelled')
    throw err('network', 'Connection problem. Please check your internet and try again.')
  }
  if (!r.ok) {
    const data = await r.json().catch(() => ({}))
    throw err(data.code || (r.status === 429 ? 'rate_limited' : 'server'), data.error || 'Something went wrong.')
  }
  return r
}

// One learner turn. Streams the counterpart's reply into onText. Returns { text, sessionId, saved, note }
// (note: 'private' when the app adds its small reminder about made-up details). When the safety rules answer
// instead of the character (a note, a help card or an ending, src/coach/safety-flow.js), it returns
// { event, sessionId, saved } and no text: fixed text from the server, never read aloud, no token used.
export async function practiceTurn({ scenarioId, sessionId, message, press, delivery, turns, onText, signal, voice = false }) {
  const r = await call('POST', { action: 'turn', scenarioId, sessionId, ...(press ? { press } : { message, delivery, turns, voice }) }, signal)
  const meta = { sessionId: r.headers.get('X-Session-Id') || sessionId, saved: r.headers.get('X-Session-Saved') === '1' }
  if (r.headers.get('X-Arena-Event') === '1') {
    const data = await r.json().catch(() => ({}))
    return { ...meta, event: data.event || null, text: '' }
  }
  const reader = r.body.getReader()
  const dec = new TextDecoder()
  let text = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      text += dec.decode(value, { stream: true })
      onText?.(text)
    }
  } catch (e) {
    if (e?.name === 'AbortError') throw err('cancelled', 'Cancelled')
    throw err('network', 'The connection dropped. Please try again.')
  }
  return { ...meta, text, note: r.headers.get('X-Arena-Note') || null, timing: r.headers.get('X-Arena-Timing') || '' }
}

export async function practiceScore({ sessionId, scenarioId, turns }) {
  const r = await call('POST', { action: 'score', sessionId, scenarioId, turns })
  return r.json()
}

export async function practiceHistory() {
  const r = await call('GET')
  return r.json()
}

// The learner's saved role-plays, newest first: [{ id, scenario_id, turns, scored, created_at, updated_at, attempt }].
export async function practiceSessions() {
  const r = await call('GET', null, undefined, '?sessions=1')
  return (await r.json()).sessions || []
}

// The model conversation for one role-play (Raad, 31 December 2026). Returns { state, why?, tokens?, talk? }.
export async function modelTalk(scenarioId) {
  const r = await call('GET', null, undefined, `?model=${encodeURIComponent(scenarioId)}`)
  return r.json()
}

// Opens it (free when available, tokens when it can only be bought). The role-play is practice only afterwards.
export async function openModelTalk(scenarioId) {
  const r = await call('POST', { action: 'model-open', scenarioId })
  return r.json()
}

// "Need a hint?" (api/_hint.js): one short hint for the next reply. Each hint takes points off this role-play's score.
export async function askHint(sessionId, expect) {
  const r = await call('POST', { action: 'hint', sessionId, expect })
  return r.json()
}

// Starts writing the hint while the learner reads the points warning (nothing taken off, no text returned).
export async function prepHint(sessionId) {
  const r = await call('POST', { action: 'hint-prep', sessionId })
  return r.json()
}

// The role-plays that are practice only for this learner (they opened the model conversation). [] if unknown.
export async function practiceOnlyList() {
  const r = await call('GET', null, undefined, '?models=1')
  return (await r.json()).practiceOnly || []
}
