// Server side of the Arena safety rules (src/coach/safety-flow.js decides; this file stores and answers).
// Used by the Arena role-plays (practice.js) and the scholarship challenge (_challenge.js).
//
// Where the state lives: one entry { role: 'meta', safety: {...} } at the start of a role-play's saved turns,
// so no database change is needed. It never reaches the browser, the character or the marker: every reader
// goes through playOf(), and the browser only ever gets "Ended early" for an ended role-play, never a reason.
import { db } from './_lib.js'
import { cardFor, freshState } from '../src/coach/safety-flow.js'

export const playOf = (turns) => (Array.isArray(turns) ? turns.filter((t) => t && (t.role === 'user' || t.role === 'assistant')) : [])
export const safetyOf = (turns) => ({ ...freshState(), ...((Array.isArray(turns) ? turns.find((t) => t?.role === 'meta') : null)?.safety || {}) })
export const withSafety = (play, state) => [{ role: 'meta', safety: state }, ...playOf(play)]

// The card a role-play is still waiting on.
export const pendingOutcome = (pending) => (pending === 'help' ? 'card:help' : `note:${pending}`)

// The JSON answer for a note, card or ending. Fixed text only, plus the session id.
export function sendEvent(res, outcome, { name, sessionId, saved = true, replay = false } = {}) {
  // replay: the learner's held line goes back into the talk; the browser sends it again (never its text from here).
  const event = outcome === 'carriesOn' ? { kind: 'carriesOn', ...(replay ? { replay: true } : {}) } : cardFor(outcome, name)
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Arena-Event': '1', ...(sessionId ? { 'X-Session-Id': String(sessionId), 'X-Session-Saved': saved ? '1' : '0' } : {}) })
  return res.end(JSON.stringify({ event }))
}

// The outcomes that show the learner a safety note, card or ending (for the admin count). The small reminder
// about made-up details and "carries on" are not counted.
export const countsAsNote = (outcome) => /^(note:(check1|check2|age|dangerous|slur|hidden|threat1|threat2self|threat2other)|card:help|end:\d)$/.test(outcome)

// The platform-wide count of safety notes (Raad, 30 December): a bare number on the admin board, no names, no
// words, never per team, company or learner. Needs supabase/update-21-safety-count.sql; until it is run, the
// count is simply skipped. Never blocks the learner.
export async function countSafetyNote() {
  try {
    const { error } = await db().rpc('bump_safety_note_count')
    if (error && !/function|does not exist|schema cache/i.test(error.message || '')) console.error(error)
  } catch (e) { console.error(e) }
}

export async function safetyNoteCount() {
  const { data, error } = await db().from('safety_note_count').select('n').eq('id', 1).maybeSingle()
  if (error) return null
  return Number(data?.n || 0)
}
