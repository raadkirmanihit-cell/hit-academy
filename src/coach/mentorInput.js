// Builds what HIT Mentor sends to the AI, from the learner's own words.
// On the live site this runs ON THE SERVER (api/coach.js), so the browser only sends the learner's
// messages and the server adds HIT Mentor's rules: nobody can swap the rules for their own.
// The claude.ai preview runs the same code in the browser, so both give exactly the same prompt.
//
// kinds:
//   coach     { messages, where?, moduleId?, stepId?, profile?, history? }  -> chat messages (rules first)
//   setup     { parent, profile? }                                        -> one prompt asking for JSON (the "Who you're facing" card)
//   rehearse  { parent, messages?, profile?, setup? }                     -> chat messages (rules first)
//   debrief   { parent, rehearsal, setup?, previous? }                    -> one prompt asking for JSON (rehearsal turns may carry delivery)
//   prep      { chat, profile? }                                          -> one prompt asking for JSON
//   voice     { moduleId, blockId, transcript, metrics? }                 -> one prompt asking for JSON
import { retrieve, formatExcerpts } from './knowledge.js'
import { insightLibrary } from './insights.js'
import { COACH_RULES, REHEARSE_RULES, REHEARSE_FEEDBACK, PREP_PROMPT, SETUP_PROMPT, SPAR_TOUGHNESS, SPAR_FOCUS, rehearseNote } from './prompts.js'
import { numberLedger } from './ledger.js'
import { voiceOf, deliveryOf } from './delivery.js'
import { VOICE_PROMPT } from './practicePrompts.js'
import { lessonList } from './lessons.js'
import { movesAsText } from './moves.js'

export const MENTOR_KINDS = ['coach', 'setup', 'rehearse', 'debrief', 'prep', 'voice']
export const JSON_KINDS = new Set(['prep', 'voice', 'setup', 'debrief'])
export const JSON_ONLY = '\n\nReply with the JSON object only, no other text.'

// Size limits for what the browser may send (generous: real chats are far smaller).
const MAX_MESSAGE = 40_000 // characters in one message (a long plan with its case file stays well under this)
const MAX_MESSAGES = 60 // messages in one chat or rehearsal
const MAX_FIELD = 2_000 // where, history
// What the AI gets in one call (rules + chat), measured as the server measures it (api/coach.js MAX_CHARS).
// A long chat is shortened from the oldest end to fit, instead of being refused (Raad, 2026-12-06).
export const MAX_PROMPT = 120_000
const SAFETY_MARGIN = 6_000
const OLD_REPLY = 1_500 // older Mentor replies keep their opening, the newest two stay whole
export const SHORTENED_NOTE = '\n\nNOTE: This chat is long, so its oldest messages were shortened or left out to fit. Rely on the latest case file and the messages you can see. If you need a detail you can no longer see, ask for it briefly instead of guessing.'

export const say = (m) => m.role === 'user' || m.role === 'assistant' // what the model sees
// The coach ends each reply with its hidden case file (<case>{…}</case>). It is never shown.
export const stripCase = (t) => String(t).replace(/<case>[\s\S]*?(<\/case>|$)/g, '').replace(/<c(a(s(e)?)?)?$/, '').trim()

// For the model: only the latest case file is kept, older ones are dropped to save tokens.
export function forModel(messages) {
  const list = messages.filter(say)
  const last = list.map((m) => m.role).lastIndexOf('assistant')
  return list.map((m, i) => (m.role === 'assistant' && i !== last ? { role: m.role, content: stripCase(m.content) } : { role: m.role, content: m.content }))
}

// Keeps the newest messages whole and shortens or drops the oldest ones until the chat fits the budget.
// Returns { list, shortened }. The learner's latest message is always kept whole.
export function fitChat(list, budget) {
  const size = (m) => JSON.stringify(m).length + 1
  const out = list.map((m) => ({ ...m }))
  let total = out.reduce((a, m) => a + size(m), 0)
  if (total <= budget) return { list: out, shortened: false }
  // 1. Shorten older Mentor replies (all but the newest two), oldest first.
  const assistants = out.map((m, i) => (m.role === 'assistant' ? i : -1)).filter((i) => i >= 0)
  for (const i of assistants.slice(0, -2)) {
    if (total <= budget) break
    const m = out[i]
    if (m.content.length <= OLD_REPLY) continue
    const before = size(m)
    m.content = m.content.slice(0, OLD_REPLY).replace(/\s+\S*$/, '') + ' (shortened)'
    total += size(m) - before
  }
  // 2. Still too long: drop the oldest messages, never the latest one.
  while (total > budget && out.length > 1) total -= size(out.shift())
  // 3. A single huge message: cut it to what is left.
  if (total > budget) out[0].content = out[0].content.slice(-Math.max(1_000, budget - 200))
  return { list: out, shortened: true }
}

export function chatText(messages) {
  return messages.filter(say).map((m) => `${m.role === 'user' ? 'LEARNER' : 'COACH'}: ${movesAsText(stripCase(m.content))}`).join('\n\n').slice(-14000)
}
export function rehearsalText(messages) {
  return messages.filter(say).map((m) => `${m.role === 'user' ? (m.delivery?.secs > 0 ? 'LEARNER (spoken)' : 'LEARNER') : 'OTHER SIDE'}: ${m.content}`).join('\n').slice(-12000)
}

// Older profiles stored some answers as lists of tapped options; show and send them as text.
const asText = (x) => (Array.isArray(x) ? x.join(', ') : String(x || ''))
export function profileText(p) {
  if (!p || typeof p !== 'object') return ''
  const v = (id) => asText(p[id]).trim()
  return [['Role', 'role'], ['Industry', 'industry'], ['Usually negotiates with', 'with'], ['Finds hardest', 'challenge'], ['Wants from HIT Mentor', 'goal'], ['Also', 'note']]
    .filter(([, id]) => v(id)).map(([l, id]) => `${l}: ${v(id).slice(0, 300)}`).join('. ')
}

// Only well-formed chat messages, within the size limits (anything else is dropped).
export function cleanMessages(list) {
  return (Array.isArray(list) ? list : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE) }))
}
const field = (x) => String(x || '').slice(0, MAX_FIELD)
const short = (x, n = 300) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, n)

// The "Who you're facing" card as the learner left it: short text fields and known choices only.
export function cleanSetup(st) {
  if (!st || typeof st !== 'object') return null
  return {
    name: short(st.name, 40), role: short(st.role, 160), wants: short(st.wants), pressure: short(st.pressure), style: short(st.style, 160),
    pushback: (Array.isArray(st.pushback) ? st.pushback : []).map((p) => short(p, 200)).filter(Boolean).slice(0, 5),
    notes: short(st.notes, 400),
    level: SPAR_TOUGHNESS.some((t) => t.id === st.level) ? st.level : 'Intermediate',
    focus: st.focus === 'moment' || SPAR_FOCUS.some((f) => f.id === st.focus) ? st.focus : 'whole',
    moment: short(st.moment, 240),
  }
}

// Rehearsal turns for the debrief: like cleanMessages, but spoken turns keep their measurements (numbers only).
function cleanTurns(list) {
  const src = (Array.isArray(list) ? list : []).filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim()).slice(-MAX_MESSAGES)
  return src.map((m) => {
    const secs = Number(m.delivery?.secs)
    const voice = voiceOf(m.delivery?.voice)
    return { role: m.role, content: m.content.slice(0, MAX_MESSAGE), ...(m.role === 'user' && secs > 0 && secs < 600 ? { delivery: { secs, ...(voice ? { voice } : {}) } } : {}) }
  })
}
const ident = (x) => (/^[a-z0-9-]{1,40}$/i.test(String(x || '')) ? String(x) : undefined)

function findBlock(modules, moduleId, blockId) {
  for (const s of modules[moduleId]?.sections || []) for (const st of s.steps) for (const b of st.blocks || []) if (b.id === blockId && b.t === 'sayItAloud') return b
  return null
}

// Returns { messages } for a chat-style call, or { prompt } for a single prompt (json: reply is a JSON object),
// or { error } when the request doesn't make sense.
// env: { modules, kb, owned } — kb from buildChunks(modules) + library, owned = Set of module ids.
export function buildMentorInput(kind, data = {}, { modules, kb, owned }) {
  if (kind === 'coach') {
    const messages = cleanMessages(data.messages)
    if (!messages.length || messages[messages.length - 1].role !== 'user') return { error: 'Nothing to answer.' }
    // Search with the learner's recent messages together, so follow-ups keep their topic.
    const users = messages.filter((m) => m.role === 'user').map((m) => m.content)
    const q = users[users.length - 1].trim()
    const prevQ = users.slice(0, -1).slice(-3).join(' ')
    const found = retrieve(kb, q + ' ' + q + ' ' + prevQ, { moduleId: ident(data.moduleId), stepId: ident(data.stepId) })
    const rules = COACH_RULES({ where: field(data.where), library: kb.library, lessons: lessonList(modules, owned), excerpts: formatExcerpts(found), insights: insightLibrary(), profile: profileText(data.profile), history: field(data.history) })
    const room = MAX_PROMPT - SAFETY_MARGIN - JSON.stringify({ role: 'user', content: rules + SHORTENED_NOTE }).length
    const { list, shortened } = fitChat(forModel(messages).slice(-16), Math.max(8_000, room))
    return { messages: [{ role: 'user', content: shortened ? rules + SHORTENED_NOTE : rules }, ...list] }
  }
  if (kind === 'setup') {
    const chat = cleanMessages(data.parent)
    if (!chat.length) return { error: 'Nothing to rehearse yet.' }
    return { prompt: SETUP_PROMPT(chatText(chat), profileText(data.profile)) + JSON_ONLY, json: true }
  }
  if (kind === 'rehearse') {
    const setup = cleanSetup(data.setup)
    const rules = { role: 'user', content: REHEARSE_RULES(chatText(cleanMessages(data.parent)), profileText(data.profile), setup) }
    // The whole rehearsal (no time limit, Raad 14 Dec 2026), shortened from the oldest end only if it gets very long.
    const turns = cleanMessages(data.messages)
    if (turns.length && turns[turns.length - 1].role !== 'user') return { error: 'Nothing to answer.' }
    if (turns.length) {
      const last = turns[turns.length - 1]
      turns[turns.length - 1] = { ...last, content: last.content + rehearseNote(numberLedger(turns, setup?.name || 'Other side')) }
    }
    const room = MAX_PROMPT - SAFETY_MARGIN - JSON.stringify(rules).length
    return { messages: [rules, ...fitChat(turns, Math.max(8_000, room)).list] }
  }
  if (kind === 'debrief') {
    const turns = cleanTurns(data.rehearsal)
    const reh = rehearsalText(turns)
    if (!reh) return { error: 'Nothing to review yet.' }
    const excerpts = formatExcerpts(retrieve(kb, reh, {}, 6))
    const opts = { setup: cleanSetup(data.setup), delivery: deliveryOf(turns), previous: field(data.previous) }
    return { prompt: REHEARSE_FEEDBACK(chatText(cleanMessages(data.parent)), reh, excerpts, opts) + JSON_ONLY, json: true }
  }
  if (kind === 'prep') {
    const chat = cleanMessages(data.chat)
    if (!chat.length) return { error: 'Nothing to prepare from yet.' }
    return { prompt: PREP_PROMPT(chatText(chat), profileText(data.profile)) + JSON_ONLY, json: true }
  }
  if (kind === 'voice') {
    const b = findBlock(modules, ident(data.moduleId), ident(data.blockId))
    if (!b) return { error: 'Unknown exercise.' }
    const transcript = String(data.transcript || '').trim().slice(0, 4000)
    if (!transcript) return { error: 'Nothing to answer.' }
    return { prompt: VOICE_PROMPT(b, transcript, cleanMetrics(data.metrics)) + JSON_ONLY, json: true }
  }
  return { error: 'Unknown request.' }
}

// The delivery numbers measured in the browser (see activities/speechMetrics.js): numbers and short lists only.
function cleanMetrics(m) {
  if (!m || typeof m !== 'object') return null
  return JSON.parse(JSON.stringify(m, (k, v) => (typeof v === 'string' ? v.slice(0, 200) : Array.isArray(v) ? v.slice(0, 400) : v)))
}
