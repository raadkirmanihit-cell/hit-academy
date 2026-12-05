// Microphone check for every voice activity (The Arena, HIT Mentor, "Say it out loud").
// Everything is measured in the browser, on the same microphone path the activities use (the chosen
// input, the noise setting and the level boost below). Only the optional test transcription is sent
// to our speech service, and that uses a few seconds of the daily voice time, never messages or tokens.

// ---- The learner's microphone settings (per browser) ------------------------------------------
const PREFS_KEY = 'hit-mic-prefs' // { deviceId, label, clean, gain }
const RESULT_KEY = 'hit-mic-check' // { at, level, label, accuracy }
const SKIP_KEY = 'hit-mic-check-skip' // this visit only: "Skip for now"
export const MAX_GAIN = 4 // at most 12 dB of boost: more only lifts the background noise too

const read = (k, store = 'localStorage') => { try { return JSON.parse(window[store].getItem(k) || 'null') } catch { return null } }
const write = (k, v, store = 'localStorage') => { try { v == null ? window[store].removeItem(k) : window[store].setItem(k, JSON.stringify(v)) } catch { /* private mode */ } }

export function getMicPrefs() {
  const p = read(PREFS_KEY) || {}
  const gain = Number(p.gain)
  return { deviceId: typeof p.deviceId === 'string' ? p.deviceId : '', label: p.label || '', clean: p.clean === true ? true : p.clean === false ? false : null, gain: gain >= 1 && gain <= MAX_GAIN ? gain : 1 }
}
export function setMicPrefs(changes) {
  const next = { ...getMicPrefs(), ...changes }
  write(PREFS_KEY, next)
  // An open microphone (kept warm between Arena turns) must be reopened with the new settings.
  try { window.dispatchEvent(new Event('hit-mic-prefs')) } catch { /* old browser */ }
  return next
}

// The audio settings asked of the browser. clean: the browser's echo cancelling, noise suppression and
// level control. Raw sound keeps the voice measurements (pitch) exact; a noisy room or a phone needs clean.
export function micConstraints(cleanDefault = false) {
  const p = getMicPrefs()
  const clean = p.clean == null ? cleanDefault : p.clean
  return {
    ...(p.deviceId ? { deviceId: { ideal: p.deviceId } } : {}), // ideal: a missing device falls back to the default one
    channelCount: { ideal: 1 },
    echoCancellation: clean, noiseSuppression: clean, autoGainControl: clean,
  }
}

export const getMicResult = () => read(RESULT_KEY)
export function saveMicResult(r) { write(RESULT_KEY, { ...r, at: Date.now() }) }
export function skipMicCheck() { write(SKIP_KEY, true, 'sessionStorage') }

// Should the check be shown before the first voice turn? Not when it passed in this browser in the
// last 60 days, or when the learner chose to skip it on this visit.
export function needsMicCheck() {
  if (read(SKIP_KEY, 'sessionStorage')) return false
  const r = getMicResult()
  if (!r) return true
  if (Date.now() - (r.at || 0) > 60 * 86400000) return true
  if (r.level === 'poor' && !r.accepted) return true
  const p = getMicPrefs()
  return !!(r.label && p.label && r.label !== p.label) // a different microphone since the last check
}

// ---- The browser ------------------------------------------------------------------------------
export function browserInfo() {
  const nav = typeof navigator !== 'undefined' ? navigator : {}
  const ua = nav.userAgent || ''
  const w = typeof window !== 'undefined' ? window : {}
  const phone = /Android|iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1)
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1)
  const name = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /OPR\//.test(ua) ? 'Opera'
    : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'your browser'
  // Apps that open links inside themselves (Instagram, Facebook, LinkedIn, TikTok...) often block the microphone.
  const inApp = /FBAN|FBAV|Instagram|LinkedInApp|TikTok|Snapchat|Line\/|MicroMessenger|; wv\)/i.test(ua)
  let policyOk = true
  try { policyOk = document.featurePolicy?.allowsFeature ? document.featurePolicy.allowsFeature('microphone') : true } catch { policyOk = true }
  return {
    ua, name, phone, ios, inApp, policyOk,
    secure: w.isSecureContext !== false,
    getUserMedia: !!nav.mediaDevices?.getUserMedia,
    recorder: typeof w.MediaRecorder !== 'undefined',
    audioContext: !!(w.AudioContext || w.webkitAudioContext),
    recognition: !!(w.SpeechRecognition || w.webkitSpeechRecognition),
    pickDevice: !!nav.mediaDevices?.enumerateDevices && !ios, // iPhones and iPads choose the input themselves
  }
}

// Where to change the microphone permission, in this browser.
export function permissionHelp(b = browserInfo()) {
  if (b.ios) return b.name === 'Safari'
    ? 'On iPhone or iPad: open Settings, Apps, Safari, Microphone and choose Allow (or Ask). Then reload this page.'
    : `On iPhone or iPad: open Settings, find ${b.name} and switch Microphone on. Then reload this page.`
  if (/Android/i.test(b.ua)) return `Tap the lock or settings icon next to the web address, choose Permissions, and allow the microphone. If it is still blocked, open your phone's Settings, Apps, ${b.name}, Permissions, Microphone.`
  if (b.name === 'Safari') return 'In the Safari menu, choose Settings for this Website (or Settings, Websites, Microphone) and set the microphone to Allow. Then reload this page.'
  if (b.name === 'Firefox') return 'Click the microphone icon (crossed out) at the left of the web address, remove the block, then reload this page and choose Allow.'
  const mac = /Mac/.test(b.ua) ? ' On a Mac, also check System Settings, Privacy & Security, Microphone, and switch on ' + b.name + '.' : / Windows/.test(b.ua) ? ' On Windows, also check Settings, Privacy & security, Microphone, and let apps and desktop apps use it.' : ''
  return 'Click the lock or settings icon at the left of the web address, set Microphone to Allow, then reload this page.' + mac
}

// What a failed getUserMedia means, in plain words, with the fix.
export function explainMicError(err, b = browserInfo()) {
  const n = err?.name || ''
  if (n === 'NotAllowedError' || n === 'PermissionDeniedError' || n === 'SecurityError') return { title: 'Microphone access is blocked', fix: permissionHelp(b) }
  if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') return { title: 'No microphone was found', fix: 'Plug in a headset or microphone (or switch on the built-in one), then test again. If one is connected, choose it under Microphone below.' }
  if (n === 'NotReadableError' || n === 'TrackStartError' || n === 'AbortError') return { title: 'The microphone is busy or switched off', fix: 'Another app may be using it (Zoom, Teams, a call or a recording app). Close it, check any mute switch on your headset or keyboard, then test again.' }
  return { title: 'The microphone could not be opened', fix: 'Reload the page and test again. If it keeps failing, try ' + (b.name === 'Chrome' ? 'Edge or Safari' : 'Chrome or Edge') + ', or type instead.' }
}

// ---- Measuring --------------------------------------------------------------------------------
const db = (x) => (x > 0 ? 20 * Math.log10(x) : -120)
const pct = (arr, p) => { if (!arr.length) return -120; const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))] }

// One reading of the analyser (every ~50 ms): loudness, peak, clipped samples, digital silence and how
// much of the sound lies above 4.5 kHz (a voice's s, f and t sounds), which tells a full-quality
// microphone from a telephone-quality one (Bluetooth headsets in call mode cut everything above 4 kHz).
export function frameStats(time, freq, sampleRate) {
  let sum = 0, peak = 0, clipped = 0, zero = true
  for (let i = 0; i < time.length; i++) {
    const v = time[i], a = Math.abs(v)
    sum += v * v
    if (a > peak) peak = a
    if (a >= 0.985) clipped++
    if (v !== 0) zero = false
  }
  let lo = 0, hi = 0
  if (freq && sampleRate) {
    const bin = sampleRate / 2 / freq.length
    for (let i = 1; i < freq.length; i++) {
      const f = i * bin, p = Math.pow(10, freq[i] / 10)
      if (f >= 300 && f <= 3400) lo += p
      else if (f >= 4500 && f <= 7500) hi += p
    }
  }
  return { db: db(Math.sqrt(sum / time.length)), peak, clipped, zero, hf: lo > 0 && hi > 0 ? 10 * Math.log10(hi / lo) : -120, hiDb: hi > 0 ? 10 * Math.log10(hi) : -200 }
}

// The quiet part (learner silent for 3 seconds): background noise and a dead signal.
export function quietSummary(frames) {
  const dbs = frames.map((f) => f.db)
  return {
    noise: pct(dbs, 0.2), // the quieter moments: the room, not a cough or a click
    hfNoise: pct(frames.map((f) => f.hiDb ?? -200), 0.5), // the room's sound above 4.5 kHz
    peak: Math.max(0, ...frames.map((f) => f.peak)),
    dead: frames.length > 0 && frames.every((f) => f.zero || f.peak < 0.0001),
    n: frames.length,
  }
}

// The spoken part (learner reads the sentence aloud).
export function speechSummary(frames, noise, frameMs = 50, hfNoise = -200) {
  const floor = Math.max(noise, -95)
  const gate = Math.max(floor + 12, -62)
  const speech = frames.filter((f) => f.db > gate)
  const dbs = speech.map((f) => f.db)
  const clippedFrames = speech.filter((f) => f.clipped >= 2).length
  const started = frames.findIndex((f) => !f.zero)
  const dropouts = started < 0 ? 0 : frames.slice(started).filter((f) => f.zero).length
  // Telephone quality: even the hissiest moments (s, sh, f) have almost nothing above 4.5 kHz.
  const hfTop = speech.length ? pct(speech.map((f) => f.hf), 0.95) : -120
  // ...or the voice adds nothing above 4.5 kHz to what the room already had there.
  const hfRise = speech.length ? pct(speech.map((f) => f.hiDb ?? -200), 0.95) - hfNoise : 99
  return {
    speechSecs: (speech.length * frameMs) / 1000,
    level: dbs.length ? pct(dbs, 0.5) : -120, // typical loudness while speaking
    loud: dbs.length ? pct(dbs, 0.95) : -120,
    peak: Math.max(0, ...frames.map((f) => f.peak)),
    clippedShare: speech.length ? clippedFrames / speech.length : 0,
    clippedFrames,
    dropouts,
    narrow: speech.length >= 15 && (hfTop < -32 || (hfRise < 6 && noise <= -50)), // in a loud room the noise hides it: not judged
    hfTop,
    snr: dbs.length ? pct(dbs, 0.5) - floor : 0,
  }
}

// Word accuracy of a test transcription against the sentence the learner read (1 = every word right).
export function wordAccuracy(expected, heard) {
  const words = (s) => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean)
  // Fillers and sounds ("um", "hmm") are written down too, but are not mistakes in the reading.
  const FILL = /^(?:u+h*m*|u+m+|e+r+m*|h+m+|a{2,}h*|ah+|m{2,})$/
  const a = words(expected), b = words(heard).filter((w) => !FILL.test(w))
  if (!a.length) return 0
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  }
  return Math.max(0, 1 - d[a.length][b.length] / a.length)
}

// Sentences to read aloud: everyday negotiation words, with s, f, sh and t sounds (they show whether the
// microphone carries the full voice) and no numbers (which can be written down in several ways).
export const TEST_SENTENCES = [
  'Thank you for explaining your position. I understand the deadline matters, so let us look at what we can change together.',
  'I hear that the budget is tight this year. Before we decide, could you share which parts of the offer are most important to you?',
  'That proposal does not work for me yet. What would make it fair for both sides, if we shifted the start date slightly?',
]

// ---- The verdict ------------------------------------------------------------------------------
// Each check: { key, label, status: 'good' | 'fair' | 'poor' | 'skip', value, note }. Each tip: the most
// useful fixes first. auto: settings the check changed by itself (to be confirmed by testing again).
export function judge({ quiet, speech, accuracy = null, transcriber = '', device = {}, settings = {}, browser = browserInfo(), prefs = getMicPrefs() }) {
  const checks = [], tips = [], auto = {}
  const add = (key, label, status, value, note = '') => checks.push({ key, label, status, value, note })
  const tip = (t) => { if (!tips.includes(t)) tips.push(t) }
  const bt = /bluetooth|airpods|hands-?free|headset \(|buds|hfp/i.test(device.label || '')
  const virtual = /stereo mix|virtual|blackhole|vb-audio|loopback|soundflower|cable output|wave link/i.test(device.label || '')
  const clean = prefs.clean == null ? browser.phone : prefs.clean

  if (virtual) { add('device', 'Microphone', 'poor', device.label, 'This looks like a virtual or system sound input, not a microphone.'); tip('Choose your real microphone in the list above (built-in, USB or headset), then test again.') }

  if (quiet.dead) {
    add('signal', 'Signal', 'poor', 'Silent', 'The microphone sends complete silence.')
    tip('Check the mute switch on your headset or keyboard, and that the microphone is not muted in your computer\'s sound settings.')
    if (browser.pickDevice) tip('Choose a different microphone in the list above, then test again.')
    return finish()
  }
  add('signal', 'Signal', 'good', 'Working')

  // Background noise (the quiet part).
  const n = quiet.noise
  const noiseStatus = n <= -52 ? 'good' : n <= -40 ? 'fair' : 'poor'
  add('noise', 'Background noise', noiseStatus, n <= -52 ? 'Quiet' : n <= -40 ? 'Some noise' : 'Noisy', `${Math.round(n)} dB`)
  if (noiseStatus !== 'good') {
    if (!clean) { auto.clean = true; tip('We switched on noise reduction for this microphone. Test again to check the difference.') }
    tip('Move somewhere quieter, close the window, or switch off fans and music nearby.')
    if (noiseStatus === 'poor') tip('A headset with a microphone near your mouth helps most in a noisy place.')
  }

  // Did we hear the sentence?
  if (speech.speechSecs < 1) {
    add('speech', 'Your voice', 'poor', 'Not heard', 'We could hardly hear you while you read the sentence.')
    if (browser.pickDevice) tip('The wrong microphone may be selected (for example a webcam across the room). Choose the one you speak into above.')
    tip('Speak at a normal volume, about an arm\'s length or closer to the microphone, then test again.')
    if (bt) tip('Bluetooth headsets sometimes connect for listening only. Reconnect the headset, or use the built-in microphone.')
    return finish()
  }

  // Loudness while speaking (after any boost we already apply).
  const lv = speech.level
  const clipping = speech.clippedShare > 0.02 || speech.clippedFrames >= 4
  if (clipping) {
    add('level', 'Voice level', 'poor', 'Too loud', 'Your voice is so loud that it distorts, which causes wrong words.')
    if (prefs.gain > 1) { auto.gain = 1; tip('We removed the extra boost we had added. Test again.') }
    tip('Move the microphone a little further from your mouth, or lower the input volume in your sound settings.')
    if (!clean && !auto.clean) { auto.clean = true; tip('We switched on automatic level control. Test again to check the difference.') }
  } else if (lv < -52) {
    add('level', 'Voice level', 'poor', 'Very quiet', `${Math.round(lv)} dB`)
    tip('Move closer to the microphone (a hand\'s width to an arm\'s length) and speak at your normal meeting voice.')
    tip('Raise the input volume of the microphone in your computer\'s sound settings.')
    const g = Math.min(MAX_GAIN, Math.max(1, prefs.gain * Math.pow(10, (-28 - lv) / 20)))
    if (g > prefs.gain * 1.2 && speech.peak * (g / prefs.gain) < 0.7) { auto.gain = Math.round(g * 10) / 10; tip('We added a level boost for this microphone. Test again to check it.') }
  } else if (lv < -40) {
    add('level', 'Voice level', 'fair', 'A little quiet', `${Math.round(lv)} dB`)
    const g = Math.min(MAX_GAIN, Math.max(1, prefs.gain * Math.pow(10, (-28 - lv) / 20)))
    if (g > prefs.gain * 1.2 && speech.peak * (g / prefs.gain) < 0.7) { auto.gain = Math.round(g * 10) / 10; tip('We added a level boost for this microphone. Test again to check it.') }
    else tip('Move a little closer to the microphone, or raise its input volume in your sound settings.')
  } else add('level', 'Voice level', 'good', 'Good', `${Math.round(lv)} dB`)

  // Voice against the background.
  const snr = speech.snr
  const snrStatus = snr >= 25 ? 'good' : snr >= 15 ? 'fair' : 'poor'
  add('clarity', 'Voice above the background', snrStatus, snr >= 25 ? 'Clear' : snr >= 15 ? 'Fair' : 'Hard to separate', `${Math.round(snr)} dB`)
  if (snrStatus !== 'good') tip('Get closer to the microphone and away from the noise: your voice then stands out clearly.')

  // Sound quality (telephone-quality Bluetooth and dropouts).
  if (speech.narrow) {
    add('quality', 'Sound quality', 'fair', 'Telephone quality', 'High sounds (s, f, t) are missing, so similar words get mixed up.')
    tip(bt ? 'Your Bluetooth headset switches to telephone quality when its microphone is on. For better results use the built-in microphone, a wired headset, or a USB microphone.'
      : 'This microphone only carries telephone quality. A different microphone (built-in, wired or USB) gives clearer results.')
  } else if (speech.dropouts >= 3) {
    add('quality', 'Sound quality', 'fair', 'Cuts out', 'The sound dropped out for a moment while you spoke.')
    tip(bt ? 'Bluetooth can cut out: keep the phone or computer close, or use a wired headset.' : 'Close other apps or browser tabs that use a lot of power, then test again.')
  } else add('quality', 'Sound quality', 'good', 'Full voice')

  // The test transcription, written down the way the activities do it.
  if (accuracy == null) add('words', 'Words written down', 'skip', transcriber === 'none' ? 'Not available here' : 'Not tested')
  else if (accuracy === 0 && transcriber === 'device') add('words', 'Words written down', 'skip', 'No answer', 'Your browser\'s own speech recognition did not answer (it needs an internet connection). The sound itself was measured above.')
  else {
    const a = Math.round(accuracy * 100)
    const st = accuracy >= 0.9 ? 'good' : accuracy >= 0.75 ? 'fair' : 'poor'
    add('words', 'Words written down', st, `${a}% right`, transcriber === 'device' ? 'Written down by your browser\'s own speech recognition.' : 'Written down by our speech service, as in the activities.')
    if (st !== 'good') {
      if (checks.every((c) => c.key === 'words' || c.status === 'good')) tip('Your microphone sounds fine, so speak a little slower and finish each word clearly. Always check the words in the box before you send.')
      if (transcriber === 'device') tip(browser.name === 'Chrome' || browser.name === 'Edge' ? 'Your browser\'s own speech recognition is less accurate than our speech service, which comes with the Arena and HIT Mentor.' : 'Chrome or Edge usually write down speech more accurately than ' + browser.name + ' when our speech service is not available.')
    }
  }
  return finish()

  function finish() {
    const worst = checks.some((c) => c.status === 'poor') ? 'poor' : checks.some((c) => c.status === 'fair') ? 'fair' : 'good'
    if (worst === 'poor') tip('Until this is fixed, typing is the safer choice: a misheard turn still uses a message.')
    if (bt && !speech?.narrow && worst !== 'good') tip('If you use a Bluetooth headset, a wired headset or the built-in microphone is often clearer.')
    return { level: worst, checks, tips, auto }
  }
}

// Problems found before any sound is measured: no microphone support, a blocking app browser, no secure page.
export function browserProblems(b = browserInfo(), { service = false } = {}) {
  const out = []
  if (b.inApp) out.push({ hard: false, text: 'This page is open inside another app (for example Instagram, Facebook or LinkedIn), which often blocks the microphone. Open it in ' + (b.ios ? 'Safari' : 'Chrome') + ' for voice practice.' })
  if (!b.secure) out.push({ hard: true, text: 'The microphone only works on a secure page (https). Open the course from its normal web address.' })
  if (!b.policyOk) out.push({ hard: true, text: 'This preview does not allow the microphone. Open the course in its own browser tab.' })
  if (!b.getUserMedia || !b.audioContext) out.push({ hard: true, text: `${b.name} cannot use the microphone on this page. Please update it, or use Chrome, Edge or Safari.` })
  else if (!b.recorder && !b.recognition) out.push({ hard: true, text: `${b.name} cannot record speech here. Please use Chrome, Edge or Safari, or type instead.` })
  else if (!service && !b.recognition) out.push({ hard: false, text: `${b.name} has no speech recognition of its own, so spoken turns need our speech service (with the Arena or HIT Mentor). Otherwise use Chrome, Edge or Safari, or type.` })
  return out
}
