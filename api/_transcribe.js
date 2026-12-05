// Accurate speech-to-text for spoken turns (The Arena, HIT Mentor). Served at /api/practice?stt=1
// (a separate route would go over the Vercel Hobby plan's limit of 12 server functions).
// The browser records one turn, sends it here, and we pass it to OpenAI's transcription model.
// The audio is not stored: it is sent on once and then dropped.
//   GET  -> { enabled } (is the OPENAI_API_KEY setting present?)
// Natural voices for the role-play characters are served here too, at /api/practice?tts=1 (see speechHandler).
//   POST { audio: base64, type: 'audio/webm', context?: string, verbatim?: boolean } -> { text, echo? }
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { requireUser, readJson, fail, env, db, isAdmin, coachAccess } from './_lib.js'
import { isEcho } from '../src/coach/echo.js'

const MODEL = () => process.env.OPENAI_STT_MODEL || 'gpt-4o-transcribe'
const MAX_BYTES = 3 * 1024 * 1024 // a turn is at most 2.5 minutes; some phones record at a higher quality than asked

// A simple brake against misuse, per server instance: 120 turns an hour per learner.
const recent = new Map()
function tooMany(userId, max = 120) {
  const now = Date.now(), hour = 3600_000
  const list = (recent.get(userId) || []).filter((t) => now - t < hour)
  list.push(now); recent.set(userId, list)
  return list.length > max
}

// ---- Who may use the voice services, and how much --------------------------------------------
// The voices and the speech-to-text are paid per minute, so they are only for students who use the
// AI features (Raad, 2026-12-02): Arena access, a HIT Mentor subscription, HIT Mentor messages left,
// or a counted AI message today (so the reply to someone's last message is still spoken).
// The answer is kept for a few minutes per server, so a reply read in several parts checks only once.
const ACCESS_MS = 3 * 60 * 1000
const allowed = new Map() // userId -> { ok, until }
async function usedToday(userId) {
  const day = new Date().toISOString().slice(0, 10)
  for (const table of ['coach_usage', 'practice_usage']) {
    const { data } = await db().from(table).select('count').eq('user_id', userId).eq('day', day).maybeSingle()
    if (data?.count > 0) return true
  }
  return false
}
export async function voiceAllowed(user) {
  if (isAdmin(user)) { allowed.set(user.id, { ok: true, paid: true, until: Date.now() + ACCESS_MS }); return true }
  const hit = allowed.get(user.id)
  if (hit && hit.until > Date.now()) return hit.ok
  const a = await coachAccess(user)
  // Paid: Arena access or a HIT Mentor subscription. Free accounts (taster messages only) get a smaller daily allowance.
  const paid = !!(a.arenaAccess || a.subscribed)
  const ok = paid || a.left > 0 || await usedToday(user.id)
  allowed.set(user.id, { ok, paid, until: Date.now() + (ok ? ACCESS_MS : 30_000) }) // a 'no' is rechecked soon (they may have just bought)
  if (allowed.size > 5000) allowed.clear()
  return ok
}
// Whether the account has paid AI access (for the daily voice allowance). Uses the answer voiceAllowed
// just stored; when that has expired (a voice pass lasts longer), it is looked up again.
async function paidVoice(userId) {
  const hit = allowed.get(userId)
  if (hit && hit.until > Date.now()) return !!hit.paid
  const { data } = await db().auth.admin.getUserById(userId)
  if (isAdmin(data?.user)) return true
  const a = await coachAccess(data?.user || userId)
  return !!(a.arenaAccess || a.subscribed)
}
const NO_ACCESS = { error: 'Natural voices come with the Arena or HIT Mentor.', code: 'voice_access' }

// Daily voice limit per account, in minutes of speech (both directions together), counted in the
// database (update 14). 120 minutes is far more than a long day of practice, and costs under $2.
// (Some phones record at a higher quality than asked, so their minutes are counted on the generous side.)
// Past the limit the app quietly switches to the device's own voice and speech recognition.
export const VOICE_DAILY_MINUTES = Number(process.env.VOICE_DAILY_MINUTES || 120)
// Free accounts (only the free HIT Mentor messages) get less, so a throwaway account can't be used
// as a free voice service: 30 minutes covers their free messages read aloud with room to spare.
export const VOICE_FREE_DAILY_MINUTES = Number(process.env.VOICE_FREE_DAILY_MINUTES || 30)
const LIMIT = { error: 'You have reached today\'s limit for natural voices. Your device\'s own voice is used until midnight.', code: 'voice_limit' }
// Adds secs to today's count; true while the account is within its daily limit.
// Before update 14 is run the table is missing: the per-server brake (tooMany) is then the only limit.
async function withinDailyVoice(userId, secs, admin = false) {
  const { data, error } = await db().rpc('bump_voice_usage', { p_user: userId, p_secs: Math.ceil(secs) })
  if (error) { console.warn('voice usage not counted (run supabase/update-14-voice-usage.sql)', error.message); return true }
  const minutes = admin || await paidVoice(userId) ? VOICE_DAILY_MINUTES : VOICE_FREE_DAILY_MINUTES
  return data <= minutes * 60
}
// Seconds of speech: recordings are made at 48 kbit/s (6,000 bytes a second); a line of text is
// read at about 15 characters a second.
const recordedSecs = (bytes) => bytes / 6000
const spokenSecs = (text) => text.length / 15

const EXT = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-m4a': 'm4a', 'audio/aac': 'm4a' }

// Context makes names, places and numbers come out right (for example "ImmoScout", "€1,320"). Only the
// names, numbers and terms are passed on, never whole sentences: given a near-silent recording, the
// speech service could otherwise write out the character's last line as if the learner had said it.
const NOT_TERMS = new Set(('I A An The And But Or So If When What Why How Who Where Which That This These Those It Its Is Are Was Were Be ' +
  'Do Does Did Can Could Would Should Will We You He She They Me My Your Our Their His Her Them Us Not No Yes OK Okay ' +
  'Honestly Well Look Right Sure Then There Here Just Let Maybe Also Now Thanks Thank Please Sorry Oh Hi Hello Fine Good Great').split(' '))
export function contextTerms(context) {
  const c = String(context || '')
  const found = new Set()
  for (const m of c.matchAll(/€\s?\d[\d,.]*|\d[\d,.:]*\s?(?:%|per cent|euros?|hours?|days?|weeks?|months?|k)?|\b[A-Z][A-Za-z'’-]+(?:\s[A-Z][A-Za-z'’-]+)*/g)) {
    const t = m[0].trim().replace(/[.,:]+$/, '')
    if (!t || NOT_TERMS.has(t) || t.length > 40) continue
    found.add(t)
    if (found.size >= 40) break
  }
  return [...found]
}
// verbatim (The Arena, HIT Mentor, "Say it out loud"): every filler and hesitation sound is kept, because delivery is
// part of what is assessed (Raad, 2026-12-05: HIT Mentor too). Only the microphone test is written down cleanly.
const VERBATIM = 'Write a strict verbatim transcript, word for word: keep every filler word and hesitation sound ' +
  '(um, uh, erm, er, hmm, mm, aah), false starts, repeated words and unfinished sentences exactly where they are spoken. ' +
  'Never tidy up, shorten or correct the speech. Write a drawn-out "aaa" sound as "aah" and a thinking "mmm" as "hmm". '
export const VERBATIM_EXAMPLE = 'Um, so, hmm... I was, er, I was thinking we could, uh, look at Thursday.'
export function promptFor(context, verbatim = false) {
  const terms = contextTerms(context)
  return 'A learner on a negotiation course is speaking English, possibly with a non-native accent: a turn in a role-play, or a question to their mentor. ' +
    (verbatim ? VERBATIM + `Example of the style: "${VERBATIM_EXAMPLE}" Use normal punctuation and British English spelling. `
      : 'Write down exactly what they say, with normal punctuation and British English spelling. ') +
    'Money is in euros, written like €1,100 or €950. ' +
    'If the recording has no clear speech, return nothing. ' +
    (terms.length ? `Names, numbers and terms that may come up: ${terms.join(', ')}.` : '')
}

export async function transcribeHandler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (req.method === 'GET') return res.status(200).json({ enabled: !!process.env.OPENAI_API_KEY })
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
    const user = await requireUser(req)
    if (tooMany(user.id)) return res.status(429).json({ error: 'Too many voice turns in a short time. Please wait a little, or type.' })
    if (!await voiceAllowed(user)) return res.status(403).json(NO_ACCESS)
    const key = env('OPENAI_API_KEY')
    const { audio, type, context, verbatim } = await readJson(req)
    const buf = Buffer.from(String(audio || ''), 'base64')
    if (buf.length > MAX_BYTES) return res.status(413).json({ error: 'That recording is too long. Please speak in shorter turns.' })
    if (buf.length < 800) return res.status(200).json({ text: '' })
    if (!await withinDailyVoice(user.id, recordedSecs(buf.length), isAdmin(user))) return res.status(429).json(LIMIT)
    const mime = String(type || 'audio/webm').split(';')[0].trim().toLowerCase()
    const form = new FormData()
    form.append('file', new Blob([buf], { type: mime }), `turn.${EXT[mime] || 'webm'}`)
    form.append('model', MODEL())
    form.append('language', 'en')
    form.append('response_format', 'json')
    form.append('temperature', '0')
    form.append('prompt', promptFor(context, !!verbatim))
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: form })
    if (!r.ok) {
      console.error('transcribe failed', r.status, (await r.text().catch(() => '')).slice(0, 300))
      return res.status(502).json({ error: 'The speech service did not answer.' })
    }
    const data = await r.json()
    const text = String(data.text || '').trim()
    // The context or the style example written back instead of what was said: treated as nothing heard.
    if (isEcho(text, String(context || '')) || isEcho(text, VERBATIM_EXAMPLE)) return res.status(200).json({ text: '', echo: true })
    res.status(200).json({ text })
  } catch (e) {
    fail(res, e)
  }
}

// ---- Natural voice (text-to-speech) for the Arena characters ----------------------------------
// POST /api/practice?tts=1 { text, voice, style, tone } -> audio/mpeg
const VOICES = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse', 'marin', 'cedar']
const TTS_MODEL = () => process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts'
const clean = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n)

// Voice tickets: a short-lived signed pass (10 minutes) so the browser can stream a reply straight into
// its audio player with a plain GET (an <audio> element can't send an Authorization header). The first
// sentence of every reply is played this way and starts as soon as the first audio arrives.
const TICKET_MS = 10 * 60 * 1000
const secret = () => createHash('sha256').update('hit-voice-ticket:' + env('SUPABASE_SERVICE_ROLE_KEY')).digest()
const sign = (data) => createHmac('sha256', secret()).update(data).digest('base64url')
function makeTicket(userId) {
  const data = `${userId}.${Date.now() + TICKET_MS}`
  return `${Buffer.from(data).toString('base64url')}.${sign(data)}`
}
function readTicket(t) {
  const [b64, mac] = String(t || '').split('.')
  if (!b64 || !mac) return null
  const data = Buffer.from(b64, 'base64url').toString()
  const want = Buffer.from(sign(data)), got = Buffer.from(mac)
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null
  const [userId, exp] = data.split('.')
  return Number(exp) > Date.now() ? userId : null
}

function instructionsFor(style, tone) {
  return `You are ${style || 'a person in a professional conversation'}, speaking on a phone call. ` +
    'Sound like a real person on a call, not a narrator or an audiobook: a lively, natural conversational pace (never slow or drawn out), varied intonation, short natural pauses only where a person would pause. Match the emotion of the words fully: ' +
    'warm when friendly, firm and assertive when holding a position, impatient, irritated or openly aggressive when the line is confrontational ' +
    '(raised energy, sharper and faster delivery). Stay believable, never cartoonish.' +
    (tone ? ` In this line you are: ${tone}.` : '')
}

export async function speechHandler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    let userId, opts
    if (req.method === 'GET') {
      const q = new URL(req.url, 'http://x').searchParams
      userId = readTicket(q.get('k'))
      if (!userId) return res.status(401).json({ error: 'Please sign in again.' })
      opts = { text: q.get('text'), voice: q.get('v'), style: q.get('s'), tone: q.get('tone') }
    } else if (req.method === 'POST') {
      const user = await requireUser(req)
      // Checked here, and when a voice pass is given out (the pass then lasts 10 minutes).
      if (!await voiceAllowed(user)) return res.status(403).json(NO_ACCESS)
      const body = await readJson(req)
      if (body.ticket) return res.status(200).json({ ticket: makeTicket(user.id), ttl: TICKET_MS })
      userId = user.id; opts = body
    } else return res.status(405).json({ error: 'Method not allowed' })
    if (tooMany(userId + ':tts', 400)) return res.status(429).json({ error: 'Too many voice replies in a short time.' })
    const key = env('OPENAI_API_KEY')
    const text = clean(opts.text, 2000)
    if (!text) return res.status(400).json({ error: 'Nothing to say.' })
    if (!await withinDailyVoice(userId, spokenSecs(text))) return res.status(429).json(LIMIT)
    const voice = VOICES.includes(opts.voice) ? opts.voice : 'cedar'
    const r = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: TTS_MODEL(), voice, input: text, instructions: instructionsFor(clean(opts.style, 200), clean(opts.tone, 120)), response_format: 'mp3' }),
    })
    if (!r.ok || !r.body) {
      console.error('tts failed', r.status, (await r.text().catch(() => '')).slice(0, 300))
      return res.status(502).json({ error: 'The voice service did not answer.' })
    }
    // Passed on as it is generated, so playback can start before the whole line is ready.
    res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' })
    const reader = r.body.getReader()
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      res.write(Buffer.from(value))
    }
    res.end()
  } catch (e) {
    if (res.headersSent) { console.error(e); return res.end() }
    fail(res, e)
  }
}
