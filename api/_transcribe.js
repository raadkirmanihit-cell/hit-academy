import { unemphasise } from '../src/coach/stage.js'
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
import { MENTOR_ON } from '../src/content/pricing.js'
import { challengeVoiceUser, challengeVoiceWithin } from './_challenge.js'

// gpt-transcribe (Raad, 31 December 2026): OpenAI shuts gpt-4o-transcribe down on 26 February 2027. The new model
// takes keywords and a languages list instead of one long instruction; if it ever refuses a turn, the old model
// writes it down instead, until it is switched off.
const MODEL = () => process.env.OPENAI_STT_MODEL || 'gpt-transcribe'
const OLD_MODEL = 'gpt-4o-transcribe'
const isNew = (m) => m === 'gpt-transcribe'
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
  if (user?.challenge) return true // checked when the challenge link was read (challengeVoiceUser)
  if (isAdmin(user)) { allowed.set(user.id, { ok: true, paid: true, admin: true, until: Date.now() + ACCESS_MS }); return true }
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
const NO_ACCESS = { error: MENTOR_ON ? 'Natural voices come with the Arena or HIT Mentor.' : 'Natural voices come with the Arena.', code: 'voice_access' }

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
  if (String(userId).startsWith('ch:')) return challengeVoiceWithin(userId, secs) // scholarship challenge: its own allowance
  const { data, error } = await db().rpc('bump_voice_usage', { p_user: userId, p_secs: Math.ceil(secs) })
  if (error) { console.warn('voice usage not counted (run supabase/update-14-voice-usage.sql)', error.message); return true }
  const minutes = admin || await paidVoice(userId) ? VOICE_DAILY_MINUTES : VOICE_FREE_DAILY_MINUTES
  if (data <= minutes * 60) return true
  // Admins are never stopped by the daily voice limit (Raad, 2 January 2027, like the Arena token cap in PR 177):
  // their minutes are still counted, only the limit doesn't apply. Looked up only once past the limit.
  return admin || await adminVoice(userId)
}
async function adminVoice(userId) {
  if (allowed.get(userId)?.admin) return true
  const { data } = await db().auth.admin.getUserById(userId).catch(() => ({ data: null }))
  return isAdmin(data?.user)
}
// Why OpenAI refused, in a few words, for the admins' speed line and the Vercel log (never the key or the text).
// OpenAI's own error code where there is one (insufficient_quota = no credit left, invalid_api_key, model_not_found,
// rate_limit_exceeded), else the HTTP status.
export function openaiReason(status, body = '') {
  const code = (/"code"\s*:\s*"([\w.-]{2,60})"/.exec(String(body)) || [])[1] || ''
  if (code === 'insufficient_quota') return 'no OpenAI credit left (insufficient_quota)'
  if (code === 'invalid_api_key' || status === 401) return 'OpenAI key refused' + (code ? ` (${code})` : '')
  if (code) return code
  if (status === 429) return 'OpenAI rate limit (429)'
  return status ? `OpenAI answered ${status}` : 'could not reach OpenAI'
}
const failed = (reason) => ({ error: 'The voice service did not answer.', code: 'voice_failed', reason })
// Seconds of speech: recordings are made at 48 kbit/s (6,000 bytes a second); a line of text is
// read at about 15 characters a second.
// iPhone, iPad and Safari turns arrive as WAV (16 kHz, 16-bit mono: 32,000 bytes a second), read from its header.
const recordedSecs = (bytes, buf) => {
  if (buf && buf.length > 44 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WAVE') {
    const rate = buf.readUInt32LE(28)
    if (rate > 0) return (bytes - 44) / rate
  }
  return bytes / 6000
}
// The real format, from the file's first bytes (a browser can label a recording wrongly or not at all).
export function sniffType(buf, said) {
  if (buf.length >= 12) {
    if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WAVE') return 'audio/wav'
    if (buf.toString('ascii', 4, 8) === 'ftyp') return 'audio/mp4'
    if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return 'audio/webm'
    if (buf.toString('ascii', 0, 4) === 'OggS') return 'audio/ogg'
  }
  return String(said || 'audio/webm').split(';')[0].trim().toLowerCase()
}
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
export function promptFor(context, verbatim = false, lang = 'en') {
  const terms = contextTerms(context)
  if (lang === 'de') return promptForDe(terms, verbatim)
  return 'A learner on a negotiation course is speaking English, possibly with a non-native accent: a turn in a role-play, or a question to their mentor. ' +
    (verbatim ? VERBATIM + `Example of the style: "${VERBATIM_EXAMPLE}" Use normal punctuation and British English spelling. `
      : 'Write down exactly what they say, with normal punctuation and British English spelling. ') +
    'Money is in euros, written like €1,100 or €950. ' +
    'If the recording has no clear speech, return nothing. ' +
    (terms.length ? `Names, numbers and terms that may come up: ${terms.join(', ')}.` : '')
}

// German Arena trial (Raad, 31 December 2026, admins only): the same instructions in German, with German fillers.
const VERBATIM_DE = 'Schreibe ein strenges Wortprotokoll, Wort für Wort: Behalte jedes Füllwort und jeden Zögerlaut ' +
  '(äh, ähm, öh, hm, mhm), Satzabbrüche, Wiederholungen und unvollständige Sätze genau dort, wo sie gesprochen werden. ' +
  'Glätte, kürze oder korrigiere nichts. '
function promptForDe(terms, verbatim) {
  return 'Ein Teilnehmer eines Verhandlungskurses spricht Deutsch, eventuell mit Akzent: ein Beitrag in einem Rollenspiel. ' +
    (verbatim ? VERBATIM_DE + 'Beispiel für den Stil: "Ähm, also, hm... ich hatte, äh, ich hatte gedacht, wir könnten, äh, auf Donnerstag schauen." ' : 'Schreibe genau auf, was gesagt wird, mit normaler Zeichensetzung. ') +
    'Geldbeträge sind in Euro, geschrieben wie 1.100 € oder 950 €. ' +
    'Wenn die Aufnahme keine klare Sprache enthält, gib nichts zurück. ' +
    (terms.length ? `Namen, Zahlen und Begriffe, die vorkommen können: ${terms.join(', ')}.` : '')
}
export const FILLERS_DE = ['äh', 'ähm', 'öh', 'hm', 'mhm']

// The fillers are literal sounds that may be in the audio, so they go in as keywords for the new model, with
// the scene's names and numbers and the words of the character's last line (a reply often repeats them:
// "I'm not chasing you"). Keywords are only hints: the model writes one only when it is heard.
export const FILLERS = ['um', 'uh', 'erm', 'er', 'hmm', 'mm', 'aah']
const PLAIN = new Set(('about above after again against because before being below between both could does doing down during each ' +
  'from further have having here into itself just more most much myself only other ought ourselves over same should some such than ' +
  'that their theirs them themselves then there these they this those through under until very were what when where which while ' +
  'whom with would your yours yourself really still thing things think going want need know like make sure right okay well even ' +
  'said says something anything everything nothing someone people never always maybe mean actually').split(' '))
export function lastLineWords(context) {
  const said = String(context || '').split(/just said:/i)[1] || ''
  const out = new Set()
  for (const w of said.toLowerCase().match(/[a-z][a-z'’-]{4,}/g) || []) {
    if (PLAIN.has(w) || /['’]/.test(w)) continue
    out.add(w.replace(/['’]s$/, ''))
    if (out.size >= 20) break
  }
  return [...out]
}
export function keywordsFor(context, verbatim = false, lang = 'en') {
  const words = [...(verbatim ? (lang === 'de' ? FILLERS_DE : FILLERS) : []), ...contextTerms(context), ...lastLineWords(context)]
  return [...new Set(words)].slice(0, 60)
}
// Context for the new model: the setting only. OpenAI's guide says not to restate the transcription task there.
export function settingFor(verbatim = false, lang = 'en') {
  if (lang === 'de') {
    return 'Ein Teilnehmer eines Verhandlungskurses spricht Deutsch, eventuell mit Akzent, in einem gesprochenen Rollenspiel. ' +
      (verbatim ? 'Ein strenges Wortprotokoll für Sprech-Feedback: Zögerlaute (äh, ähm, öh, hm), Satzabbrüche und Wiederholungen bleiben genau wie gesprochen. ' : '') +
      'Geldbeträge in Euro, wie 1.100 €.'
  }
  return 'A learner on a negotiation course speaking English, possibly with a non-native accent, in a spoken role-play or to a mentor. ' +
    (verbatim ? 'This is a strict verbatim record for speaking feedback: hesitation sounds (um, uh, erm, hmm), false starts and repeated words are kept exactly as spoken. ' : '') +
    'British English spelling; money in euros, like €1,100.'
}

export async function transcribeHandler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (req.method === 'GET') return res.status(200).json({ enabled: !!process.env.OPENAI_API_KEY })
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
    const user = await challengeVoiceUser(req) || await requireUser(req)
    if (tooMany(user.id)) return res.status(429).json({ error: 'Too many voice turns in a short time. Please wait a little, or type.' })
    if (!await voiceAllowed(user)) return res.status(403).json(NO_ACCESS)
    const key = env('OPENAI_API_KEY')
    const { audio, type, context, verbatim, lang: asked } = await readJson(req)
    const lang = asked === 'de' ? 'de' : 'en' // German Arena trial: only admins can start one (api/practice.js)
    const buf = Buffer.from(String(audio || ''), 'base64')
    if (buf.length > MAX_BYTES) return res.status(413).json({ error: 'That recording is too long. Please speak in shorter turns.' })
    if (buf.length < 800) return res.status(200).json({ text: '' })
    if (!await withinDailyVoice(user.id, recordedSecs(buf.length, buf), isAdmin(user))) return res.status(429).json(LIMIT)
    const mime = sniffType(buf, type)
    const ask = async (model) => {
      const form = new FormData()
      form.append('file', new Blob([buf], { type: mime }), `turn.${EXT[mime] || 'webm'}`)
      form.append('model', model)
      form.append('response_format', 'json')
      form.append('temperature', '0')
      if (isNew(model)) {
        form.append('languages[]', lang)
        for (const k of keywordsFor(context, !!verbatim, lang)) form.append('keywords[]', k)
        form.append('prompt', settingFor(!!verbatim, lang))
      } else {
        form.append('language', lang)
        form.append('prompt', promptFor(context, !!verbatim, lang))
      }
      return fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: form })
    }
    let r = await ask(MODEL()), usedOld = !isNew(MODEL())
    if (!r.ok && isNew(MODEL()) && r.status >= 400 && r.status < 500 && r.status !== 429) {
      console.error('transcribe (new model) refused, using the old one', r.status, (await r.text().catch(() => '')).slice(0, 300))
      r = await ask(OLD_MODEL); usedOld = true
    }
    if (!r.ok) {
      const body = (await r.text().catch(() => '')).slice(0, 300)
      console.error('transcribe failed', r.status, body)
      return res.status(502).json({ error: 'The speech service did not answer.', code: 'stt_failed', reason: openaiReason(r.status, body) })
    }
    const data = await r.json()
    const text = String(data.text || '').trim()
    // The speech service's own example or setting written back instead of what was said: treated as
    // nothing heard. The new model only gets single keywords, so it can't write back a line; the old one
    // got the scenario and the character's lines as its prompt, so only its answers are checked against
    // them (and only when practically all of the lines came back). A learner mirroring the character's
    // words, even a whole line, is never caught by the new model (see src/coach/echo.js).
    const [setting, said = ''] = String(context || '').split(/just said:/i)
    if (isEcho(text, VERBATIM_EXAMPLE) || isEcho(text, settingFor(true)) ||
      (usedOld && (isEcho(text, said, { whole: true }) || isEcho(text, setting)))) return res.status(200).json({ text: '', echo: true })
    res.status(200).json({ text })
  } catch (e) {
    fail(res, e)
  }
}

// ---- Natural voice (text-to-speech) for the Arena characters ----------------------------------
// POST /api/practice?tts=1 { text, voice, style, tone } -> audio/wav (or audio/mpeg on the old model)
// OpenAI shuts down gpt-4o-mini-tts (and tts-1) on 6 January 2027. Its recommended replacement,
// gpt-realtime-2.1-mini, only works through the Realtime API (a WebSocket), so each line is read there by a
// short session and passed on as it arrives. Setting OPENAI_TTS_MODEL to an old "...tts..." model switches
// back to the Speech endpoint (works only until the shutdown).
const VOICES = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'sage', 'shimmer', 'verse', 'marin', 'cedar']
const RETIRED = { onyx: 'echo', nova: 'sage', fable: 'ballad' } // voices the new model doesn't have: nearest match
const TTS_MODEL = () => process.env.OPENAI_TTS_MODEL || 'gpt-realtime-2.1-mini'
const legacyTts = () => /tts/.test(TTS_MODEL())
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

function instructionsFor(style, tone, lang = 'en') {
  return `You are ${style || 'a person in a professional conversation'}, speaking on a phone call. ` +
    'Sound like a real person on a call, not a narrator or an audiobook: a lively, natural conversational pace (never slow or drawn out), varied intonation, short natural pauses only where a person would pause. Match the emotion of the words fully: ' +
    'warm when friendly, firm and assertive when holding a position, impatient, irritated or openly aggressive when the line is confrontational ' +
    '(raised energy, sharper and faster delivery). Stay believable, never cartoonish.' +
    (tone ? ` Your mood in this line (an acting note only, never say these words): ${tone}.` : '') +
    (lang === 'de' ? ' You speak German: natural standard German (Hochdeutsch), like a native speaker from Germany.' : '')
}

export async function speechHandler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const t0 = Date.now() // for the Server-Timing header (the admins' speed line reads it in the browser)
  try {
    let userId, opts, admin = false
    if (req.method === 'GET') {
      const q = new URL(req.url, 'http://x').searchParams
      userId = readTicket(q.get('k'))
      if (!userId) return res.status(401).json({ error: 'Please sign in again.' })
      opts = { text: q.get('text'), voice: q.get('v'), style: q.get('s'), tone: q.get('tone'), lang: q.get('l') }
    } else if (req.method === 'POST') {
      const user = await challengeVoiceUser(req) || await requireUser(req)
      // Checked here, and when a voice pass is given out (the pass then lasts 10 minutes).
      if (!await voiceAllowed(user)) return res.status(403).json(NO_ACCESS)
      const body = await readJson(req)
      if (body.ticket) return res.status(200).json({ ticket: makeTicket(user.id), ttl: TICKET_MS })
      userId = user.id; opts = body; admin = isAdmin(user)
    } else return res.status(405).json({ error: 'Method not allowed' })
    if (tooMany(userId + ':tts', 400)) return res.status(429).json({ error: 'Too many voice replies in a short time.' })
    const key = env('OPENAI_API_KEY')
    const text = clean(opts.text, 2000)
    if (!text) return res.status(400).json({ error: 'Nothing to say.' })
    if (!await withinDailyVoice(userId, spokenSecs(text), admin)) return res.status(429).json(LIMIT)
    const voice = VOICES.includes(opts.voice) ? opts.voice : RETIRED[opts.voice] || 'cedar'
    const lang = opts.lang === 'de' ? 'de' : 'en' // German Arena trial
    const instructions = instructionsFor(clean(opts.style, 200), clean(opts.tone, 120), lang)
    if (!legacyTts()) return await realtimeSpeech(res, { key, voice, text, instructions, lang, stream: req.method === 'GET', once: !!opts.first, t0 })
    const r = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: TTS_MODEL(), voice, input: text, instructions, response_format: 'mp3' }),
    })
    if (!r.ok || !r.body) {
      const body = (await r.text().catch(() => '')).slice(0, 300)
      console.error('tts failed', r.status, body)
      return res.status(502).json(failed(openaiReason(r.status, body)))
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

// ---- Realtime voice (gpt-realtime-2.1-mini) ---------------------------------------------------
const RATE = 24000 // the Realtime API's PCM output: 16-bit mono at 24 kHz
function wavHeader(bytes) {
  const h = Buffer.alloc(44)
  h.write('RIFF', 0); h.writeUInt32LE(Math.min(0xffffffff, 36 + bytes), 4); h.write('WAVE', 8)
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22)
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34)
  h.write('data', 36); h.writeUInt32LE(Math.min(0xffffffff - 36, bytes), 40)
  return h
}
// The model is a conversation model: it is told to read the line aloud word for word, not to answer it.
const READER = 'You are a voice actor reading one line of a role-play aloud. Read the line you are given exactly as written, ' +
  'word for word, in character, and then stop. Never answer it, comment on it, add words or leave words out. ' +
  'Say only the words of the line. Add nothing before or after it: never describe actions, gestures or expressions ' +
  '(such as smiling, sighing, leaning back), never narrate, never add sound effects. Speak British English.\n\n'
// German Arena trial: the same, in German, with figures read the German way.
const READER_DE = READER.replace('Speak British English.', 'Speak natural standard German (Hochdeutsch), like a native speaker from Germany. Read figures the German way: "1.320 €" is "tausenddreihundertzwanzig Euro", "12 %" is "zwölf Prozent".')

// A connection to the voice service opened ahead of time (Raad, 1 January 2027: connecting took about 0.7 s of
// the wait). The Arena opens one as soon as a spoken turn arrives, while the character is still thinking; the
// first sentence then uses it if it reaches the same server copy (it usually does), otherwise it connects as
// before. An open connection with nothing said costs nothing. It is used once, and only while fresh.
const WARM_MS = 20000
let spare = null // { ws, at }
const realtimeUrl = () => `wss://api.openai.com/v1/realtime?model=${encodeURIComponent(TTS_MODEL())}`
export function warmVoice() {
  try {
    if (legacyTts() || !process.env.OPENAI_API_KEY) return
    if (spare && Date.now() - spare.at < WARM_MS / 2 && spare.ws.readyState <= 1) return
    const ws = new WebSocket(realtimeUrl(), { headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` } })
    const mine = { ws, at: Date.now() }
    ws.onerror = () => { if (spare === mine) spare = null }
    ws.onclose = () => { if (spare === mine) spare = null }
    const old = spare; spare = mine
    try { old?.ws.close() } catch { /* already closed */ }
    const t = setTimeout(() => { if (spare === mine) spare = null; try { if (mine.ws !== takenWs) mine.ws.close() } catch { /* closed */ } }, WARM_MS)
    t.unref?.()
  } catch (e) { console.error('voice warm-up failed', e?.message || e) }
}
let takenWs = null
function takeWarm() {
  const s = spare
  if (!s || s.ws.readyState !== 1 || Date.now() - s.at >= WARM_MS) return null
  spare = null; takenWs = s.ws
  return s.ws
}

// Reads one line; calls onAudio with each piece of PCM as it arrives. Resolves with the words actually spoken.
// A warm connection that doesn't answer within 2 s (or fails before any sound) is dropped for a fresh one.
export async function realtimeSay(o) {
  const warm = takeWarm()
  if (warm) {
    let heard = false
    try { return await sayOn(warm, { ...o, onAudio: (b) => { heard = true; o.onAudio(b) }, warm: true }) } catch (e) {
      if (heard) throw e
      console.warn('warm voice connection failed, connecting again', e?.message || e)
    }
  }
  return sayOn(null, o)
}
function sayOn(existing, { key, voice, text, instructions, onAudio, onOpen, lang = 'en', timeoutMs = 30000, warm = false }) {
  return new Promise((resolve, reject) => {
    const ws = existing || new WebSocket(realtimeUrl(), { headers: { Authorization: `Bearer ${key}` } })
    let said = '', settled = false, answered = false
    const end = (err) => {
      if (settled) return; settled = true; clearTimeout(timer); clearTimeout(quiet)
      try { ws.close() } catch { /* already closed */ }
      err ? reject(err) : resolve(said)
    }
    const timer = setTimeout(() => end(new Error('voice timeout')), timeoutMs)
    let quiet = 0
    const send = (o) => ws.send(JSON.stringify(o))
    const start = () => {
      onOpen?.()
      send({ type: 'session.update', session: { type: 'realtime', output_modalities: ['audio'], instructions: (lang === 'de' ? READER_DE : READER) + instructions,
        audio: { output: { voice, format: { type: 'audio/pcm', rate: RATE } } } } })
      send({ type: 'conversation.item.create', item: { type: 'message', role: 'user', content: [{ type: 'input_text', text: `Read this line aloud:\n${text}` }] } })
      send({ type: 'response.create' })
      if (warm) quiet = setTimeout(() => { if (!answered) end(new Error('warm connection silent')) }, 2000)
    }
    ws.onmessage = (m) => {
      answered = true
      let ev; try { ev = JSON.parse(typeof m.data === 'string' ? m.data : Buffer.from(m.data).toString()) } catch { return }
      if (ev.type === 'response.output_audio.delta' || ev.type === 'response.audio.delta') { if (ev.delta) onAudio(Buffer.from(ev.delta, 'base64')) }
      else if (ev.type === 'response.output_audio_transcript.delta' || ev.type === 'response.audio_transcript.delta') said += ev.delta || ''
      else if (ev.type === 'response.done') {
        const st = ev.response?.status
        st && st !== 'completed' ? end(new Error('voice response ' + st + ' ' + JSON.stringify(ev.response?.status_details || {}).slice(0, 200))) : end()
      } else if (ev.type === 'error') end(new Error('voice error ' + JSON.stringify(ev.error || {}).slice(0, 300)))
    }
    ws.onerror = () => end(new Error('voice connection failed'))
    ws.onclose = () => end(settled ? null : new Error('voice connection closed'))
    if (existing) { try { start() } catch (e) { end(e) } } else ws.onopen = start
  })
}
// The realtime errors carry OpenAI's error event (with its code) or a connection problem (no details: a refused
// connection, for example no credit or a wrong key, often shows up only as this).
function realtimeReason(e) {
  const m = String(e?.message || '')
  if (/^voice (error|response)/.test(m)) return openaiReason(0, m) === 'could not reach OpenAI' ? m.slice(0, 80) : openaiReason(0, m)
  if (/connection failed|connection closed/.test(m)) return 'OpenAI voice connection refused or dropped'
  if (/timeout/.test(m)) return 'OpenAI voice took over 30 s'
  return m.slice(0, 80) || 'unknown'
}
const words = (t) => String(t).toLowerCase().replace(/\*[^*]*\*/g, ' ').match(/[a-z0-9€£$äöüß]+/g) || []
// How far what the voice said strays from the line: share of the line's words it left out, and the number of
// words it added (a described gesture such as "smiles and leans back" shows up as added words).
function drift(text, said) {
  const want = words(text), got = words(said), w = new Set(want), g = new Set(got)
  const missed = want.length ? want.filter((x) => !g.has(x)).length / want.length : 0
  const added = got.filter((x) => !w.has(x) && x.length > 2).length
  return { missed, added, bad: !!said && (added >= 2 || (want.length > 3 && missed > 0.3)) }
}
async function realtimeSpeech(res, { key, voice, text, instructions, lang = 'en', stream, once = false, t0 = Date.now() }) {
  // Stage directions (*smiles*) are never sent to be read; an unclosed asterisk is dropped too.
  text = unemphasise(text).replace(/\*[^*]*\*/g, ' ').replace(/\*/g, '').replace(/\s+/g, ' ').trim()
  if (!text) return res.status(400).json({ error: 'Nothing to say.' })
  if (stream) {
    // The first sentence plays as it arrives, so it can't be checked first; it is only logged.
    let started = false, opened = t0
    const onOpen = () => { opened = Date.now() }
    const onAudio = (b) => {
      // Streamed straight into the player: the length isn't known yet, so the header says "as long as it runs".
      if (!started) {
        started = true
        res.writeHead(200, { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', 'Server-Timing': `open;dur=${opened - t0}, audio;dur=${Date.now() - t0}` })
        res.write(wavHeader(0xffffffff))
      }
      res.write(b)
    }
    try {
      const said = await realtimeSay({ key, voice, text, instructions, lang, onAudio, onOpen })
      const d = drift(text, said); if (d.bad) console.warn('voice drifted from the line (streamed)', { added: d.added, missed: d.missed, said: said.slice(0, 160) })
    } catch (e) {
      console.error('realtime voice failed', e.message)
      if (!started) return res.status(502).json(failed(realtimeReason(e)))
    }
    if (!started) return res.status(502).json(failed('no sound came back'))
    return res.end()
  }
  // Later sentences are made whole before they are sent, so they are checked against the line: if the voice
  // added words (for example described a gesture) or skipped part of it, it is made once more and the
  // closer take is used. The first sentence of a reply (fetched whole on iPhone, iPad and Safari) is made only
  // once, like the streamed one elsewhere, so the character starts talking without waiting for a second take.
  let best = null, why = ''
  for (let i = 0; i < (once ? 1 : 2); i++) {
    const chunks = []
    try {
      const said = await realtimeSay({ key, voice, text, instructions, lang, onAudio: (b) => chunks.push(b) })
      const d = drift(text, said)
      const take = { chunks, d, score: d.added + d.missed * 10 }
      if (!best || take.score < best.score) best = take
      if (!d.bad) break
      console.warn('voice drifted from the line', { try: i + 1, added: d.added, missed: d.missed, said: said.slice(0, 160) })
    } catch (e) { console.error('realtime voice failed', e.message); why = realtimeReason(e) }
  }
  if (!best?.chunks.length) return res.status(502).json(failed(why || 'no sound came back'))
  const audio = Buffer.concat(best.chunks)
  res.setHeader('Content-Type', 'audio/wav')
  res.setHeader('Server-Timing', `audio;dur=${Date.now() - t0}`)
  res.status(200).send(Buffer.concat([wavHeader(audio.length), audio]))
}
