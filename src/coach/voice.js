import { unemphasise, speakable } from './stage.js'
// Voice for HIT Mentor and The Arena. Spoken replies use the browser's own voices. Speech-to-text uses
// our speech service (api/_transcribe.js) on the live site when it is set up, else the browser's recogniser.
import { useEffect, useRef, useState } from 'react'
import { startCapture, openMic, analyse, voiceSummary, joinResults, addSegment } from '../activities/speechMetrics.js'
import { isLive, backend } from '../platform/backend.js'
import { turnEnd } from './turnEnd.js'
import { isPhoneOrTablet, isAppleWebKit, speechFile, recordingType } from '../activities/audioShared.js'

const synth = () => (typeof window !== 'undefined' ? window.speechSynthesis : null)
const Recognition = () => (typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null)

export { speakable } from './stage.js'

// Prefer natural-sounding English voices where the browser has them (German ones in the German Arena trial).
function pickVoice(alt, lang = 'en') {
  const s = synth(); if (!s) return null
  const voices = s.getVoices().filter((v) => (lang === 'de' ? /^de[-_]/i : /^en[-_]/i).test(v.lang))
  if (!voices.length) return null
  const rank = (v) => (/natural|neural|online/i.test(v.name) ? 0 : /google|samantha|daniel|serena|karen|moira|aria|jenny|guy|libby|ryan/i.test(v.name) ? 1 : 2)
  const sorted = [...voices].sort((a, b) => rank(a) - rank(b))
  return sorted[alt && sorted.length > 1 ? 1 : 0]
}

// Voice measurements need a second use of the microphone next to speech recognition. Phones often
// allow only one, so they get pace only.
const canMeasureVoice = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== 'undefined' && !isPhoneOrTablet()

const micAllowedByPage = () => {
  try { return document.featurePolicy?.allowsFeature ? document.featurePolicy.allowsFeature('microphone') : true } catch { return true }
}

// How long the learner can pause before their spoken turn is sent, and how long to wait for them to start.
export const PAUSE_MS = 2000 // silence that ends a spoken turn (Raad 2026-12-08: 4 s felt too long; 1 January 2027: 2 s cut off soft endings, so 2.5 s; 2 January 2027: back to 2 s, with soft endings and live words counted as speech, see turnEnd.js)
export const PAUSE_LABEL = `${PAUSE_MS / 1000}-second`
const NOTHING_MS = 25000
// Splits text at sentence ends into parts of at most about 600 characters (short first part, so the
// voice starts quickly).
export function splitForSpeech(text, first = 250, max = 600) {
  const sentences = String(text).match(/[^.!?…]+(?:[.!?…]+[\"'”’)]*\s*|$)/g) || []
  const parts = []; let cur = ''
  for (const s of sentences) {
    const lim = parts.length ? max : first
    if (cur && (cur + s).length > lim) { parts.push(cur.trim()); cur = '' }
    cur += s
    while (cur.length > max * 1.5) { const cut = cur.lastIndexOf(' ', max) > 0 ? cur.lastIndexOf(' ', max) : max; parts.push(cur.slice(0, cut).trim()); cur = cur.slice(cut) }
  }
  if (cur.trim()) parts.push(cur.trim())
  return parts.filter(Boolean)
}
const GENDER_KEY = 'hit-voice-gender'
const RATE_KEY = 'hit-voice-rate'
export const SPEEDS = [{ rate: 1, label: 'Normal' }, { rate: 1.1, label: 'Faster' }, { rate: 1.25, label: 'Fastest' }]
const DEFAULT_RATE = 1.1
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='
const MAX_TURN_MS = 150000
const MIC_IDLE_MS = 45000 // how long the microphone stays open after a turn, ready for the next one // one spoken turn is at most 2.5 minutes

// Phones and tablets (iPads say they are Macs, so they are recognised by touch).
const isPhone = isPhoneOrTablet
const canRecord = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== 'undefined'

// Is our speech service set up (live site, OPENAI_API_KEY present)? Asked once per page load.
let sttCheck = null
export function sttReady() {
  if (!isLive || !canRecord()) return Promise.resolve(false)
  sttCheck ||= fetch('/api/practice?stt=1').then((r) => (r.ok ? r.json() : {})).then((d) => !!d.enabled).catch(() => false)
  return sttCheck
}

async function transcribe(blob, context, verbatim, lang) {
  const r = await transcribeClip(blob, context, { verbatim, lang })
  // No voice access, or today's voice limit reached: the device's own recognition takes over.
  if (r.code === 'voice_access' || r.code === 'voice_limit') sttOff = r.code
  return r
}
// One recording written down by our speech service: { text, code } (code: '' when it worked, else
// 'voice_access', 'voice_limit', 'signed_out' or 'error'). Also used by the microphone check and by
// "Say it out loud". Counts towards the daily voice time only, never messages or Arena tokens.
// verbatim: keep every filler and hesitation sound (um, hmm, aah), for activities that assess delivery.
// lang: 'de' in the German Arena trial (admins), else English.
export async function transcribeClip(blob, context = '', { verbatim = false, lang = 'en' } = {}) {
  try {
    const token = await backend.getToken()
    if (!token) return { text: '', code: 'signed_out' }
    blob = await speechFile(blob) // iPhone, iPad and Safari recordings (MP4) become WAV, which the service reads reliably
    const b64 = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(',')[1] || ''); fr.onerror = rej; fr.readAsDataURL(blob) })
    const r = await fetch('/api/practice?stt=1', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ audio: b64, type: await recordingType(blob), context: String(context || '').slice(-700), verbatim, ...(lang === 'de' ? { lang } : {}) }) })
    if (!r.ok) {
      const j = await r.json().catch(() => ({}))
      const code = r.status === 403 || r.status === 429 ? j.code : ''
      return { text: '', code: code === 'voice_access' || code === 'voice_limit' ? code : 'error', reason: j.reason || (code === 'voice_limit' ? 'daily voice limit reached' : `answered ${r.status}`) }
    }
    const d = await r.json()
    return { text: String(d.text || '').trim(), code: '', echo: !!d.echo }
  } catch { return { text: '', code: 'error', reason: 'could not reach the speech service' } }
}
let sttOff = '' // set when the speech service said no for this page visit

// Where the wait after a spoken turn goes (shown to admins in the Arena, Raad 1 January 2027): when the pause
// ended the turn, when the words came back written down, and when the character's voice started playing.
// Times are performance.now() milliseconds; onAudio is called once, when the first sound of a reply plays.
export const voiceTiming = { paused: 0, written: 0, sentence: 0, audio: 0, onAudio: null, fail: '', sttFail: '', device: false, endedBy: '' } // endedBy: what ended the spoken turn (pause, words, tap, max)
// fail / sttFail: why the natural voice / the speech service failed for the last reply (admins' speed line), '' when it worked // sentence: the first sentence was ready and sent to the voice service

// Natural-voice audio already made on this visit, so "Listen" and replays don't pay for the same line
// again. Keyed by the line and how it is spoken; the oldest are dropped past MAX_CLIPS.
const clips = new Map()
const MAX_CLIPS = 80
const RETRY_MS = 3000 // the longest extra wait for the one retry of a failed voice part
const streamedLines = new Set() // lines already streamed once (a replay fetches them whole and keeps them)
const clipKey = (o) => [o.voice, o.style, o.tone, o.text].join('|')
function keepClip(key, blob) {
  if (!blob) return
  clips.delete(key); clips.set(key, blob)
  while (clips.size > MAX_CLIPS) clips.delete(clips.keys().next().value)
  if (streamedLines.size > 500) streamedLines.clear()
}

// A short-lived voice pass from the server, so the first sentence of a reply can stream straight into the
// audio player (which can't send a sign-in header). Fetched ahead of time and renewed before it runs out.
let ticket = null // { p: Promise<string|null>, until }
// The scholarship challenge page swaps the sign-in for its link: a pass fetched for one must not serve the other.
export function resetVoiceTicket() { ticket = null }
function voiceTicket() {
  if (ticket && ticket.until > Date.now()) return ticket.p
  const p = backend.getToken()
    .then((token) => (token ? fetch('/api/practice?tts=1', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ ticket: true }),
    }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.ticket || null) : null))
    .catch(() => null)
  const t = { p, until: Date.now() + 8 * 60 * 1000 }
  ticket = t
  p.then((k) => { if (!k && ticket === t) ticket = null })
  return p
}

// natural: { voices: { male, female, default }, style, choose, key } of a role-play character or HIT Mentor,
// for the natural voice service (live site). With choose, the learner can pick a male or female voice; the
// choice is remembered on this device under key (HIT Mentor and rehearsals each have their own).
// lang: 'de' for a German Arena role-play (admin trial): German voices, German speech-to-text.
export function useVoice({ alt = false, natural = null, lang = 'en' } = {}) {
  const langRef = useRef(lang); langRef.current = lang
  const [naturalReady, setNaturalReady] = useState(false)
  const naturalRef = useRef(natural); naturalRef.current = natural
  const key = natural?.key || GENDER_KEY
  const [picks, setPicks] = useState({})
  let picked = picks[key]
  if (picked === undefined) { try { picked = localStorage.getItem(key) || '' } catch { picked = '' } }
  const gender = natural?.choose && (picked === 'male' || picked === 'female') ? picked : natural?.voices?.default || 'male'
  const genderRef = useRef(gender); genderRef.current = gender
  const setGender = (g) => { genderRef.current = g; setPicks((p) => ({ ...p, [key]: g })); try { localStorage.setItem(key, g) } catch { /* private mode */ } }
  const canChooseVoice = naturalReady && !!natural?.choose
  // Speaking speed, chosen by the learner and remembered on this device (default a little faster than normal).
  const [rate, setRateState] = useState(() => { try { const r = Number(localStorage.getItem(RATE_KEY)); return SPEEDS.some((x) => x.rate === r) ? r : DEFAULT_RATE } catch { return DEFAULT_RATE } })
  const rateRef = useRef(rate); rateRef.current = rate
  const setRate = (r) => { rateRef.current = r; setRateState(r); try { localStorage.setItem(RATE_KEY, String(r)) } catch { /* private mode */ } if (audioEl.current) { audioEl.current.defaultPlaybackRate = r; audioEl.current.playbackRate = r } }
  const canSpeak = !!synth() || naturalReady
  const naturalOk = useRef(false)
  const speakId = useRef(0)
  const fetching = useRef(null)
  const audioEl = useRef(null)
  const stopAudio = useRef(null)
  const [canListen, setCanListen] = useState(() => !!Recognition() && micAllowedByPage())
  const [listening, setListeningState] = useState(false)
  const [transcribing, setTranscribingState] = useState(false) // the recorded turn is being written down
  // Also kept in refs: listen() can be called from an older render (hands-free opens the microphone when the
  // reply has been spoken), where the state values are out of date and wrongly said "still busy".
  const listeningRef = useRef(false), transcribingRef = useRef(false)
  const setListening = (v) => { listeningRef.current = v; setListeningState(v) }
  const setTranscribing = (v) => { transcribingRef.current = v; setTranscribingState(v) }
  const accurate = useRef(false)
  const [voiceOn, setVoiceOn] = useState(false)
  const [speaking, setSpeakingState] = useState(false)
  // The microphone is never on while the character speaks (Raad, 13 December 2026): kept in a ref so
  // listen() sees it even when called from an older render.
  const speakingRef = useRef(false)
  const setSpeaking = (v) => { speakingRef.current = v; setSpeakingState(v) }
  const [micNote, setMicNote] = useState('')
  const rec = useRef(null)
  const mic = useRef(null) // the open microphone (a promise of the stream), reused between turns
  const micIdle = useRef(0)
  function closeMic() { const m = mic.current; mic.current = null; m?.then((st) => st.getTracks().forEach((t) => t.stop())).catch(() => {}) }
  function closeMicLater() { clearTimeout(micIdle.current); micIdle.current = setTimeout(closeMic, MIC_IDLE_MS) }
  const cap = useRef(null) // the voice-measurement recording of the current turn

  // A new microphone or setting chosen in the microphone check: the warm microphone is reopened with it.
  useEffect(() => {
    const changed = () => { clearTimeout(micIdle.current); closeMic() }
    window.addEventListener('hit-mic-prefs', changed)
    return () => window.removeEventListener('hit-mic-prefs', changed)
  }, [])
  // Turns in a row where nothing usable was heard: after two, the microphone check is suggested.
  const misses = useRef(0)
  // (Hands-free waits a long time for the learner to start: silence there is not a microphone fault.)
  const missed = (waitMs = NOTHING_MS) => {
    if (waitMs > NOTHING_MS) return
    misses.current++
    if (misses.current >= 2) setMicNote('Your last two spoken turns did not come through. Run the microphone test to find out why, or type instead.')
  }
  const heardOk = () => { if (misses.current >= 2) setMicNote(''); misses.current = 0 }

  useEffect(() => {
    const s = synth()
    s?.getVoices() // some browsers load the voice list lazily
    return () => { s?.cancel(); clearTimeout(micIdle.current); closeMic(); speakId.current++; fetching.current?.abort(); audioEl.current?.pause(); const r = rec.current; rec.current = null; r?.cancel ? r.cancel() : r?.abort?.(); Promise.resolve(cap.current).then((c) => c?.stop()).catch(() => {}) }
  }, [])
  useEffect(() => {
    let on = true
    sttReady().then((ok) => {
      if (!on || !ok) return
      if (natural) {
        naturalOk.current = true; setNaturalReady(true)
        voiceTicket()
        // Phones only let a page play sound it started from a tap. Playing a moment of silence on the first
        // tap unlocks the player, so later replies can play by themselves (hands-free).
        const unlock = () => {
          const a = audioEl.current ||= new Audio()
          if (!a.src) { a.src = SILENCE; a.play().catch(() => {}) }
        }
        document.addEventListener('pointerdown', unlock, { once: true, capture: true })
      }
      if (micAllowedByPage()) { accurate.current = true; setCanListen(true) }
    })
    return () => { on = false }
  }, [])

  // onEnd runs when the reply has been spoken (used by hands-free mode to open the microphone).
  // hold: a promise; the voice is prepared at once but only starts when it resolves (the Arena's countdown).
  function speak(text, onEnd, opts) {
    const st = speakStream(onEnd, opts)
    st.push(text); st.done()
  }
  // Speaks a reply while it is still being written: push() the text so far as it streams in, done() when
  // it is complete. With the natural voice, each finished sentence is sent to the voice service at once,
  // so the character starts talking about a second after their first sentence appears.
  function speakStream(onEnd, { hold = null } = {}) {
    stopSpeaking()
    // The character is about to speak: the warm microphone is closed, so it is never on while they talk
    // (it reopens, a moment later, when the learner's turn starts).
    clearTimeout(micIdle.current); closeMic()
    if (!(naturalRef.current && naturalOk.current)) {
      let full = ''
      const id = speakId.current
      return { push: (t) => { full = String(t) }, done: () => Promise.resolve(hold).then(() => { if (speakId.current === id) speakDevice(full, onEnd) }), cancel: stopSpeaking }
    }
    return speakNatural(onEnd, hold)
  }
  function speakDevice(text, onEnd) {
    const s = synth(); if (!s) { onEnd?.(); return }
    s.cancel()
    const u = new SpeechSynthesisUtterance(speakable(text))
    const de = langRef.current === 'de'
    const v = pickVoice(alt, langRef.current); if (v) { u.voice = v; u.lang = v.lang } else u.lang = de ? 'de-DE' : 'en-GB'
    u.rate = rateRef.current; u.pitch = alt ? 0.95 : 1
    const id = speakId.current // stopped on purpose (a tap on the microphone): onEnd must not reopen hands-free
    u.onstart = () => {
      setSpeaking(true)
      if (!voiceTiming.audio) { voiceTiming.audio = performance.now(); const f = voiceTiming.onAudio; voiceTiming.onAudio = null; f?.() }
    }
    u.onend = () => { setSpeaking(false); if (speakId.current === id) onEnd?.() }
    u.onerror = () => setSpeaking(false)
    s.speak(u)
  }
  // A natural, human-sounding voice from our voice service. The *stage direction* in the reply (for example
  // *sighs*) sets the tone. Parts are fetched as soon as they are complete and played in order; if the
  // service fails, the device's own voice reads the rest.
  function speakNatural(onEnd, hold = null) {
    const id = ++speakId.current
    const ac = new AbortController(); fetching.current = ac
    const live = () => speakId.current === id
    const nat = naturalRef.current || {}
    const parts = [] // { text, src: Promise<string|Blob|null> }
    let raw = '', sent = 0, finished = false, wake = null, tone = ''
    const tokenP = backend.getToken().catch(() => null)
    const ticketP = voiceTicket()
    const voiceName = () => nat.voices?.[genderRef.current] || nat.voice || ''
    const lang = langRef.current === 'de' ? 'de' : ''
    const keyOf = (t) => clipKey({ voice: voiceName(), style: nat.style || '', tone, text: lang + t })
    // first: the opening sentence of a reply, made in one take (no second take to check it), so it starts sooner.
    const get = (t, first = false) => {
      const key = keyOf(t)
      if (clips.has(key)) return Promise.resolve(clips.get(key)) // made before on this visit: no new cost
      return tokenP.then((token) => (token ? fetch('/api/practice?tts=1', {
        method: 'POST', signal: ac.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text: t, voice: voiceName(), style: nat.style, tone, ...(lang ? { lang } : {}), ...(first ? { first: true } : {}) }),
      }).then(async (r) => {
        if (r.ok) return r.blob()
        const j = await r.json().catch(() => ({}))
        voiceTiming.fail = j.reason || (j.code === 'voice_limit' ? 'daily voice limit reached' : `answered ${r.status}`)
        lastCode = j.code || ''
        return null
      }) : ((voiceTiming.fail = 'signed out'), null))).then((b) => { keepClip(key, b); return b }).catch(() => { if (!ac.signal.aborted) voiceTiming.fail ||= 'could not reach the voice service'; return null })
    }
    // One more try (Raad, 2 January 2027) when a part fails for a reason that may pass in a moment (OpenAI busy or
    // a dropped connection), never when it can't work (no credit, wrong key, daily limit). It gets at most
    // RETRY_MS, so the browser voice starts at most that much later than before.
    let lastCode = '', retried = false
    const lasting = () => lastCode === 'voice_limit' || lastCode === 'voice_access' || /credit|key refused|quota|signed out/i.test(voiceTiming.fail)
    const retry = (t) => {
      if (retried || lasting()) return Promise.resolve(null)
      retried = true
      return Promise.race([get(t), new Promise((r) => setTimeout(() => r(null), RETRY_MS))])
    }
    // The first part streams straight into the player (sound starts with the first audio the service makes);
    // later parts are fetched whole in the background while the earlier ones play, so there are no gaps.
    // A streamed part can't be kept, so on a replay it is fetched whole once and kept from then on.
    // Safari, iPhone and iPad don't play a stream of unknown length (they first ask for a byte range), which
    // held the voice back for about 5 seconds; there the first part is fetched whole like the others.
    const streamUrl = (t) => (streamedLines.has(keyOf(t)) || isAppleWebKit() ? get(t, true)
      : ticketP.then((k) => (k ? (streamedLines.add(keyOf(t)), '/api/practice?' + new URLSearchParams({
        tts: '1', k, text: t, v: voiceName(), s: nat.style || '', tone, ...(lang ? { l: lang } : {}),
      })) : get(t))))
    // Held back (a countdown): the first part is fetched whole meanwhile, so it plays the moment it is released.
    const add = (t) => { t = t.trim(); if (!t) return; if (!parts.length && !voiceTiming.sentence) voiceTiming.sentence = performance.now(); const p = { text: t, src: parts.length || hold ? get(t) : streamUrl(t) }; parts.push(p); wake?.() }
    // Takes the newly finished sentences (never half a sentence, never inside an open *stage direction*).
    function take(final) {
      if (!tone) tone = (unemphasise(raw).match(/\*([^*\n]{2,80})\*/) || [])[1] || ''
      let cut = raw.length
      if (!final) {
        let end = -1
        for (const m of raw.matchAll(/[.!?…]+["'”’)]*\s/g)) end = m.index + m[0].length
        if (end < 0) return
        cut = end
        const open = (raw.slice(0, cut).match(/\*/g) || []).length % 2
        if (open) cut = raw.lastIndexOf('*', cut - 1)
      }
      const said = speakable(raw.slice(0, cut))
      if (said.length <= sent) return
      const fresh = said.slice(sent)
      if (!final && parts.length && fresh.length < 60) return // wait for a bit more, fewer tiny parts
      sent = said.length
      for (const piece of splitForSpeech(fresh, parts.length ? 600 : 250)) add(piece)
    }
    if (!hold) setSpeaking(true)
    ;(async () => {
      let i = 0
      if (hold) { await hold; if (!live()) return; setSpeaking(true) }
      try {
        for (;;) {
          if (!live()) return
          if (i < parts.length) {
            let src = await parts[i].src
            if (!live()) return
            let ok = !!src && await playBlob(src, live)
            if (!ok && typeof src === 'string' && live()) { src = await get(parts[i].text); ok = !!src && live() && await playBlob(src, live) } // stream failed: fetch it whole
            if (!ok && live()) { src = await retry(parts[i].text); ok = !!src && live() && await playBlob(src, live) } // one more try, if it may help
            if (!live()) return
            if (!ok) break // service failed or playback blocked
            i++
          } else if (finished) { setSpeaking(false); onEnd?.(); return } else await new Promise((r) => { wake = r })
        }
        // Fallback: the device's own voice reads what is left, once the reply is complete.
        voiceTiming.fail ||= 'sound could not play'; voiceTiming.device = true
        while (!finished && live()) await new Promise((r) => { wake = r })
        if (live()) speakDevice(parts.slice(i).map((p) => p.text).join(' '), onEnd)
      } catch { if (live()) { setSpeaking(false); onEnd?.() } }
    })()
    return {
      push(t) { if (!live() || finished) return; raw = String(t); take(false) },
      done() { if (!live() || finished) return; take(true); finished = true; wake?.() },
      cancel: stopSpeaking,
    }
  }
  // Plays one audio file (a downloaded file, or the address of a stream); resolves true when it finished,
  // false if it could not play.
  function playBlob(blob, live) {
    return new Promise((resolve) => {
      const own = typeof blob !== 'string'
      const url = own ? URL.createObjectURL(blob) : blob
      const a = audioEl.current ||= new Audio()
      let done = false, stall = 0
      const end = (ok) => {
        if (done) return; done = true; clearTimeout(stall)
        a.onended = null; a.onerror = null; a.onplaying = null; if (own) URL.revokeObjectURL(url)
        resolve(ok)
      }
      // A stream that breaks after it was mostly heard counts as heard (never repeat it); one that never
      // starts within a few seconds is given up, so it can be fetched whole instead.
      const failed = () => end(!own && a.currentTime > 0.5)
      a.onended = () => end(true)
      a.onerror = failed
      a.onplaying = () => {
        a.onplaying = null
        if (!voiceTiming.audio) { voiceTiming.audio = performance.now(); const f = voiceTiming.onAudio; voiceTiming.onAudio = null; f?.() }
      }
      if (!own) stall = setTimeout(() => { if (a.currentTime === 0) { a.pause(); failed() } }, 5000)
      a.src = url
      a.defaultPlaybackRate = rateRef.current; a.playbackRate = rateRef.current; a.preservesPitch = true // loading a new file resets the rate to the default
      a.play().catch(() => { if (!own) a.pause(); end(false) })
      stopAudio.current = () => end(true) // stopSpeaking ends the wait; live() then turns false
      if (!live()) end(true)
    })
  }
  function stopSpeaking() {
    speakId.current++
    fetching.current?.abort(); fetching.current = null
    const a = audioEl.current; if (a) a.pause()
    stopAudio.current?.(); stopAudio.current = null
    synth()?.cancel(); setSpeaking(false)
  }

  // Listens for one turn; streams the words into onText and calls onFinal with the full text, how long
  // the learner spoke ({ secs }), measured from the first to the last word heard, and { overlap }: true
  // when the character's voice was playing while the turn was recorded (the only time an echo is checked).
  // The turn ends after a silence of pauseMs (so a short, deliberate pause doesn't cut the learner off),
  // or when the learner taps the microphone again.
  // On the live site the turn is recorded and written down by our speech service (much more accurate than
  // the browser's own recogniser, which misheard accents and invented words); the browser's words are only
  // a live preview, and the fallback if the service can't be reached. context: the conversation so far,
  // which helps the service get names and numbers right.
  // onQuiet(n): while the learner is silent after speaking, the whole seconds left before the turn is sent
  // (0 when they speak again). verbatim: fillers and sounds are written down too (The Arena).
  // auto: opened by hands-free rather than a tap. It never starts while the character is speaking; a tap
  // on the microphone does, and stops the character first.
  function listen(onText, onFinal, onNothing, { pauseMs = PAUSE_MS, measure = false, context = '', nothingMs = NOTHING_MS, onStart, onQuiet, verbatim = false, auto = false } = {}) {
    if (transcribingRef.current) return
    if (auto && speakingRef.current) return
    if (listeningRef.current || rec.current) { rec.current?.stop(); return } // a second tap ends the turn
    if (accurate.current && !sttOff) return listenAccurate(onText, onFinal, onNothing, { pauseMs, measure, context, nothingMs, onStart, onQuiet, verbatim })
    const R = Recognition(); if (!R) return
    stopSpeaking()
    const r = new R()
    r.lang = langRef.current === 'de' ? 'de-DE' : 'en-US'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1
    let finalText = '', first = 0, last = 0, timer = 0, capture = null, overlap = false
    const stopAfter = (ms) => { clearTimeout(timer); timer = setTimeout(() => { try { r.stop() } catch { /* already stopped */ } }, ms) }
    stopAfter(nothingMs) // give up if nothing is said at all
    r.onresult = (e) => {
      if (rec.current !== r) return // the turn was sent or cancelled: late words must not refill the box
      const now = performance.now(); if (!first) first = now; last = now
      if (speakingRef.current) overlap = true
      stopAfter(pauseMs)
      const j = joinResults(e.results)
      finalText = j.final
      onText(addSegment(j.final, j.interim))
    }
    r.onerror = (e) => {
      if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) {
        setCanListen(false)
        setMicNote('The microphone isn\'t available here. Please type instead, or check your browser\'s microphone permission.')
      }
    }
    r.onend = async () => {
      clearTimeout(timer)
      if (rec.current !== r) return // only one ending per turn
      rec.current = null
      setListening(false)
      const c = await capture
      if (cap.current === capture) cap.current = null
      const rec2 = c ? await c.stop().catch(() => null) : null
      const text = finalText.trim()
      if (!text) { missed(nothingMs); return onNothing?.() }
      heardOk()
      // The first result arrives about half a second after speech starts.
      const secs = first ? Math.max(0.5, (last - first) / 1000 + 0.5) : 0
      let voice = null
      try { voice = rec2 ? voiceSummary(analyse(rec2.frames, text)) : null } catch { voice = null }
      onFinal(text, { secs, startedAt: first ? first - 500 : 0, ...(voice ? { voice } : {}) }, { overlap })
    }
    rec.current = r
    try { r.start(); setListening(true); setMicNote(''); onStart?.() } catch { rec.current = null; setListening(false); return }
    if (measure && canMeasureVoice()) capture = cap.current = startCapture({ recognise: false }).catch(() => null)
  }

  // Records the turn, ends it after pauseMs of silence (judged from the microphone level), then has it
  // written down on the server.
  function listenAccurate(onText, onFinal, onNothing, { pauseMs, measure, context, nothingMs, onStart, onQuiet, verbatim }) {
    stopSpeaking()
    const turn = { stop: () => finish('tap') } // stands in rec.current while this turn runs
    rec.current = turn
    setMicNote('')
    let c = null, done = false, timer = 0, quietShown = -1, overlap = false
    const t0 = performance.now()
    const te = turnEnd({ pauseMs, nothingMs, maxMs: MAX_TURN_MS, t0 }) // see turnEnd.js
    const onLevel = (lv) => {
      if (done) return
      if (speakingRef.current) overlap = true // the character's voice played while this turn was recorded
      const { end, left } = te.step(lv, performance.now())
      if (onQuiet && left !== quietShown) { quietShown = left; onQuiet(left) }
      if (end) finish(end)
    }
    const preview = (t) => {
      if (done || rec.current !== turn) return
      te.words(String(t || '').split(/\s+/).filter(Boolean).length, performance.now())
      onText(t)
    }
    const wordsEnd = () => te.words(-1)
    // The microphone stays open between turns for a short while, so the next turn records from the very
    // first word (opening it takes up to half a second, which used to cut off the start of a sentence).
    clearTimeout(micIdle.current)
    const streamP = mic.current ||= openMic(!canMeasureVoice()).catch((e) => { mic.current = null; throw e })
    // (No live preview from Safari's own recogniser: running next to the recording, it can stop the recording.)
    streamP.then((stream) => startCapture({ stream, onLevel, onWords: preview, onWordsEnd: wordsEnd, recognise: !isPhone() && !isAppleWebKit(), bits: 48000 })).then((x) => {
      if (done || rec.current !== turn) { x.stop().catch(() => {}); return }
      c = x; cap.current = x
      setListening(true); onStart?.() // shown only once recording really runs: "speak now" is then true
    }).catch(() => {
      rec.current = null; setListening(false); done = true
      setMicNote('The microphone isn\'t available here. Please type instead, or check your browser\'s microphone permission.')
    })
    timer = setTimeout(() => finish('max'), MAX_TURN_MS + 1000)

    async function finish(how = 'tap') {
      if (done) return
      done = true; clearTimeout(timer); closeMicLater(); onQuiet?.(0)
      if (rec.current === turn) rec.current = null
      setListening(false)
      if (!c) return
      if (cap.current === c) cap.current = null
      const heard = te.heard()
      if (!heard) { c.stop().catch(() => {}); missed(nothingMs); return onNothing?.() }
      voiceTiming.paused = performance.now(); voiceTiming.written = 0; voiceTiming.endedBy = how
      setTranscribing(true); onText('')
      let r = null, text = '', echo = false
      try {
        r = await c.stop()
        if (turn.cancelled) return
        const w = r.blob ? await transcribe(r.blob, context, verbatim, langRef.current) : null
        text = w?.text || ''; echo = !!w?.echo
        voiceTiming.sttFail = w?.code ? w.reason || w.code : ''
      } catch { text = '' }
      finally { setTranscribing(false); voiceTiming.written = performance.now() }
      if (turn.cancelled) return
      if (sttOff && accurate.current) {
        // From now on the device's own recognition writes the turns down (this visit).
        accurate.current = false
        setCanListen(!!Recognition() && micAllowedByPage())
        setMicNote(sttOff === 'voice_limit'
          ? 'You have reached today\'s limit for the accurate speech service, so your device\'s own speech recognition is used until midnight. If a turn didn\'t come through, tap the microphone and say it again.'
          : 'The accurate speech service comes with the Arena, so your device\'s own speech recognition is used. If a turn didn\'t come through, tap the microphone and say it again.')
      }
      // Service unreachable: the browser's own words. Not when the service found an echo (the character's
      // own line coming back): the browser heard the same sound, so nothing was said.
      if (!text && !echo) text = (r?.transcript || '').trim()
      if (!text) { missed(nothingMs); return onNothing?.() }
      heardOk()
      const secs = Math.max(0.5, (te.last - te.first) / 1000)
      let voice = null
      try { voice = measure && r ? voiceSummary(analyse(r.frames, text)) : null } catch { voice = null }
      onFinal(text, { secs, startedAt: te.first, ...(voice ? { voice } : {}) }, { overlap })
    }
    turn.cancel = () => { turn.cancelled = true; done = true; onQuiet?.(0); closeMicLater(); clearTimeout(timer); if (rec.current === turn) rec.current = null; setListening(false); setTranscribing(false); c?.stop().catch(() => {}) }
  }

  // Ends the spoken turn now, as if the learner had paused: what was said is written down and handed on.
  function endTurn() { rec.current?.stop() }

  // Drops the current spoken turn without sending it (used when the learner sends a typed message).
  function cancelListen() {
    const r = rec.current
    if (!r) return
    rec.current = null
    setListening(false)
    if (r.cancel) { r.cancel(); cap.current = null; return }
    try { r.abort() } catch { /* already ended */ }
    Promise.resolve(cap.current).then((x) => x?.stop()).catch(() => {})
    cap.current = null
  }

  // Where the page can't use the microphone itself, the device's own dictation still works in the text box.
  function dictationTip() {
    const ua = navigator.userAgent || ''
    const how = /iPhone|iPad|Android/i.test(ua) ? 'tap the microphone on your keyboard'
      : /Mac/i.test(ua) ? 'click in the text box and press the Fn key twice (or Globe+D) to start dictation'
      : /Windows/i.test(ua) ? 'click in the text box and press Windows key + H to start dictation'
      : 'use your device\'s dictation feature in the text box'
    setMicNote(`The microphone can't be used directly in this preview. To speak instead of typing, ${how}. Replies can still be read aloud with Voice on.`)
  }

  return { speakStream, rate, setRate, canSpeak, naturalReady, canChooseVoice, gender, setGender, canListen, listening, transcribing, cancelListen, endTurn, voiceOn, setVoiceOn, speaking, speak, stopSpeaking, listen, micNote, dictationTip }
}
