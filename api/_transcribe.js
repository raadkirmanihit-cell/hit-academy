// Accurate speech-to-text for spoken turns (The Arena, HIT Mentor). Served at /api/practice?stt=1
// (a separate route would go over the Vercel Hobby plan's limit of 12 server functions).
// The browser records one turn, sends it here, and we pass it to OpenAI's transcription model.
// The audio is not stored: it is sent on once and then dropped.
//   GET  -> { enabled } (is the OPENAI_API_KEY setting present?)
// Natural voices for the role-play characters are served here too, at /api/practice?tts=1 (see speechHandler).
//   POST { audio: base64, type: 'audio/webm', context?: string } -> { text }
import { requireUser, readJson, fail, env } from './_lib.js'

const MODEL = () => process.env.OPENAI_STT_MODEL || 'gpt-4o-transcribe'
const MAX_BYTES = 3 * 1024 * 1024 // about 3 minutes of speech; Vercel accepts request bodies up to 4.5 MB

// A simple brake against misuse, per server instance: 120 turns an hour per learner.
const recent = new Map()
function tooMany(userId) {
  const now = Date.now(), hour = 3600_000
  const list = (recent.get(userId) || []).filter((t) => now - t < hour)
  list.push(now); recent.set(userId, list)
  return list.length > 120
}

const EXT = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-m4a': 'm4a', 'audio/aac': 'm4a' }

// Context makes names, places and numbers come out right (for example "ImmoScout", "€1,320").
function promptFor(context) {
  const c = String(context || '').replace(/\s+/g, ' ').slice(0, 700)
  return 'A learner on a negotiation course is speaking English, possibly with a non-native accent: a turn in a role-play, or a question to their mentor. ' +
    'Write down exactly what they say, with normal punctuation. Money is in euros, written like €1,100 or €950. ' +
    (c ? `The conversation so far ends with: ${c}` : '')
}

export async function transcribeHandler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (req.method === 'GET') return res.status(200).json({ enabled: !!process.env.OPENAI_API_KEY })
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
    const user = await requireUser(req)
    if (tooMany(user.id)) return res.status(429).json({ error: 'Too many voice turns in a short time. Please wait a little, or type.' })
    const key = env('OPENAI_API_KEY')
    const { audio, type, context } = await readJson(req)
    const buf = Buffer.from(String(audio || ''), 'base64')
    if (buf.length > MAX_BYTES) return res.status(413).json({ error: 'That recording is too long. Please speak in shorter turns.' })
    if (buf.length < 800) return res.status(200).json({ text: '' })
    const mime = String(type || 'audio/webm').split(';')[0].trim().toLowerCase()
    const form = new FormData()
    form.append('file', new Blob([buf], { type: mime }), `turn.${EXT[mime] || 'webm'}`)
    form.append('model', MODEL())
    form.append('language', 'en')
    form.append('response_format', 'json')
    form.append('temperature', '0')
    form.append('prompt', promptFor(context))
    const r = await fetch('https://api.openai.com/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: form })
    if (!r.ok) {
      console.error('transcribe failed', r.status, (await r.text().catch(() => '')).slice(0, 300))
      return res.status(502).json({ error: 'The speech service did not answer.' })
    }
    const data = await r.json()
    res.status(200).json({ text: String(data.text || '').trim() })
  } catch (e) {
    fail(res, e)
  }
}

// ---- Natural voice (text-to-speech) for the Arena characters ----------------------------------
// POST /api/practice?tts=1 { text, voice, style, tone } -> audio/mpeg
const VOICES = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable', 'nova', 'onyx', 'sage', 'shimmer', 'verse', 'marin', 'cedar']
const TTS_MODEL = () => process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts'
const clean = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n)

export async function speechHandler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
    const user = await requireUser(req)
    if (tooMany(user.id + ':tts')) return res.status(429).json({ error: 'Too many voice replies in a short time.' })
    const key = env('OPENAI_API_KEY')
    const body = await readJson(req)
    const text = clean(body.text, 2000)
    if (!text) return res.status(400).json({ error: 'Nothing to say.' })
    const voice = VOICES.includes(body.voice) ? body.voice : 'cedar'
    const style = clean(body.style, 200), tone = clean(body.tone, 120)
    const instructions = `You are ${style || 'a person in a professional conversation'}, speaking on a phone call. ` +
      'Sound like a real person on a call, not a narrator or an audiobook: a lively, natural conversational pace (never slow or drawn out), varied intonation, short natural pauses only where a person would pause. Match the emotion of the words fully: ' +
      'warm when friendly, firm and assertive when holding a position, impatient, irritated or openly aggressive when the line is confrontational ' +
      '(raised energy, sharper and faster delivery). Stay believable, never cartoonish.' +
      (tone ? ` In this line you are: ${tone}.` : '')
    const r = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: TTS_MODEL(), voice, input: text, instructions, response_format: 'mp3' }),
    })
    if (!r.ok) {
      console.error('tts failed', r.status, (await r.text().catch(() => '')).slice(0, 300))
      return res.status(502).json({ error: 'The voice service did not answer.' })
    }
    const audio = Buffer.from(await r.arrayBuffer())
    res.setHeader('Content-Type', 'audio/mpeg')
    res.status(200).send(audio)
  } catch (e) {
    fail(res, e)
  }
}
