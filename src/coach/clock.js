// The 20-minute role-play clock (Raad, 30 December 2026). It counts talk time only: it starts with the learner's
// first reply, and any wait longer than IDLE_CAP between two lines counts as IDLE_CAP, so a learner who leaves
// and continues a saved role-play later loses at most that much. Browser and server use this same rule.
// Time never changes the score: when it runs out, the role-play stops and the report can be asked for as usual.
export const TALK_MINUTES = 20
export const WRAP_MINUTES = 2 // the "time to wrap up" note
export const IDLE_CAP_MS = 2 * 60000
export const TALK_MS = TALK_MINUTES * 60000
export const SERVER_GRACE_MS = 30000 // a line sent in the last seconds still goes through

// times: when each line of the role-play happened (ms), from the learner's first reply on.
// now: the current time, while the role-play is open; leave it out for a closed one.
export function talkMs(turns, now) {
  const list = Array.isArray(turns) ? turns : []
  const first = list.findIndex((t) => t?.role === 'user' && Number.isFinite(t.at))
  if (first < 0) return 0
  const times = list.slice(first).map((t) => t?.at).filter(Number.isFinite)
  if (now != null) times.push(now)
  let ms = 0
  for (let i = 1; i < times.length; i++) ms += Math.min(Math.max(0, times[i] - times[i - 1]), IDLE_CAP_MS)
  return ms
}

export const timeLeftMs = (turns, now) => Math.max(0, TALK_MS - talkMs(turns, now))
export const timeUp = (turns, now) => talkMs(turns, now) >= TALK_MS
// The server refuses a new line only once the clock is past the limit plus a little grace.
export const pastLimit = (turns, now) => talkMs(turns, now) > TALK_MS + SERVER_GRACE_MS
