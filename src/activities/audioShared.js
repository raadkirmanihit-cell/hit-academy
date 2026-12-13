// Sound helpers shared by every voice feature, written for iPhone, iPad and Android as well as computers.
//
// One sound engine (AudioContext) for the whole visit. iPhones and iPads keep a sound engine switched off
// unless it was started from a tap, and they allow only a few engines per page. With a new engine for every
// spoken turn, the microphone level read zero on iPhone (the engine was never started), so the app never
// noticed the learner speaking and the turn ended as "nothing said". The shared engine is started on the
// learner's first tap and reused from then on, also in hands-free mode, where no tap comes before a turn.

const UA = () => (typeof navigator !== 'undefined' ? navigator.userAgent || '' : '')

// iPhone, iPad (which says it is a Mac) and Android.
export const isPhoneOrTablet = () => {
  const ua = UA()
  return /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1)
}
// Apple's browser engine: Safari on a Mac, and every browser on iPhone and iPad (Chrome there is Safari inside).
export const isAppleWebKit = () => {
  const ua = UA()
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1)) return true
  return /Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS|Android/.test(ua)
}

let shared = null
export function audioContext() {
  if (shared && shared.state !== 'closed') return shared
  const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null
  if (!AC) return null
  try { shared = new AC() } catch { shared = null }
  return shared
}
// Starts the engine if it is paused (iPhone pauses it when a call or another app takes the sound).
// Resolves within a short wait either way.
export function wakeAudio() {
  const ctx = audioContext()
  if (!ctx) return Promise.resolve(null)
  if (ctx.state === 'running') return Promise.resolve(ctx)
  return Promise.race([ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 400))]).then(() => ctx)
}
// Every tap or key press (re)starts the engine: a phone only allows that from a tap.
if (typeof document !== 'undefined') {
  const onGesture = () => { const ctx = audioContext(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}) }
  for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, onGesture, { capture: true, passive: true })
}

// The recording format to ask for: Chrome and Android record WebM (Opus); Safari, iPhone and iPad record MP4.
export function recorderOptions(bits) {
  const opts = bits ? { audioBitsPerSecond: bits } : {}
  const MR = typeof window !== 'undefined' ? window.MediaRecorder : null
  if (MR?.isTypeSupported) {
    for (const t of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']) {
      if (MR.isTypeSupported(t)) { opts.mimeType = t; break }
    }
  }
  return opts
}
// The type of a finished recording, judged from its first bytes when the browser didn't say.
export async function recordingType(blob, said = '') {
  const t = String(said || blob?.type || '').toLowerCase()
  if (t) return t
  try {
    const b = new Uint8Array(await blob.slice(0, 12).arrayBuffer())
    if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return 'audio/mp4' // "ftyp"
    if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'audio/webm'
    if (b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53) return 'audio/ogg'
  } catch { /* unknown */ }
  return 'audio/webm'
}

// iPhone, iPad and Safari recordings (MP4) are often refused or misheard by the speech service. They are
// turned into a plain WAV file (16 kHz, mono: the quality speech services work at) before sending.
// Long turns (over about 90 seconds) stay MP4, to keep within the upload size limit.
const WAV_RATE = 16000
const MAX_WAV_SECS = 90
export async function speechFile(blob) {
  const type = await recordingType(blob)
  if (!/mp4|m4a|aac|x-m4a/.test(type)) return blob
  try {
    const data = await blob.arrayBuffer()
    const ctx = audioContext()
    const audio = await new Promise((res, rej) => {
      const p = ctx.decodeAudioData(data, res, rej) // callback form: older Safari has no promise form
      if (p?.then) p.then(res, rej)
    })
    if (!audio || audio.duration > MAX_WAV_SECS) return blob
    return wavFrom(await resample(audio))
  } catch { return blob }
}
async function resample(audio) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext
  const len = Math.max(1, Math.ceil(audio.duration * WAV_RATE))
  if (OAC) {
    try {
      const off = new OAC(1, len, WAV_RATE)
      const src = off.createBufferSource(); src.buffer = audio; src.connect(off.destination); src.start()
      const out = await new Promise((res, rej) => { off.oncomplete = (e) => res(e.renderedBuffer); const p = off.startRendering(); if (p?.then) p.then(res, rej) })
      return out.getChannelData(0)
    } catch { /* simple resampling below */ }
  }
  // Mono mix, then simple resampling.
  const ch = audio.numberOfChannels, n = audio.length, mono = new Float32Array(n)
  for (let c = 0; c < ch; c++) { const d = audio.getChannelData(c); for (let i = 0; i < n; i++) mono[i] += d[i] / ch }
  const step = audio.sampleRate / WAV_RATE, out = new Float32Array(len)
  for (let i = 0; i < len; i++) { const x = i * step, j = Math.floor(x), f = x - j; out[i] = (mono[j] || 0) * (1 - f) + (mono[j + 1] || 0) * f }
  return out
}
function wavFrom(samples) {
  const buf = new ArrayBuffer(44 + samples.length * 2), v = new DataView(buf)
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  str(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE'); str(12, 'fmt ')
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, WAV_RATE, true)
  v.setUint32(28, WAV_RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) { const s = Math.max(-1, Math.min(1, samples[i])); v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true) }
  return new Blob([buf], { type: 'audio/wav' })
}
