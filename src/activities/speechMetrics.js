// Delivery measurements for "say it out loud" practice, all computed in the browser.
// Nothing is uploaded: the recording and the measurements stay on the learner's device.
import { micConstraints, getMicPrefs } from './micAnalysis.js'
import { wakeAudio, recorderOptions } from './audioShared.js'
const FRAME_MS = 30

// Joins the browser recogniser's results into one text. Rebuilt from the start each time, because
// Chrome on Android repeats earlier words in later results (each result holds everything so far),
// which otherwise made a turn appear twice.
export function addSegment(prev, t) {
  t = (t || '').trim(); if (!t) return prev
  const a = prev.toLowerCase(), b = t.toLowerCase()
  if (!a) return t
  if (b.startsWith(a)) return t
  if (a.endsWith(b)) return prev
  return prev + ' ' + t
}
export function joinResults(results) {
  let final = '', interim = ''
  for (let i = 0; i < results.length; i++) {
    const t = results[i][0]?.transcript || ''
    if (results[i].isFinal) final = addSegment(final, t)
    else interim = addSegment(interim, t)
  }
  return { final, interim }
}

// Raw voice: the browser's voice clean-up can flatten pitch. Where the voice isn't measured (phones), clean
// gives the speech service a clearer recording: background noise and echo from the speaker are removed.
// The microphone the learner chose in the microphone check, and its noise setting, are used when set
// (see micAnalysis.js). If the chosen settings can't be met, the browser's default microphone is opened.
export async function openMic(clean = false) {
  try { return await navigator.mediaDevices.getUserMedia({ audio: micConstraints(clean) }) } catch (e) {
    if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError') throw e
    return navigator.mediaDevices.getUserMedia({ audio: clean ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true } : { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
  }
}

// The sound path: microphone -> level boost (from the microphone check, for quiet microphones) -> analyser.
// With a boost, the recording is made from the boosted sound, so the speech service hears it too.
export function micInput(ctx, stream, gain = getMicPrefs().gain) {
  const src = ctx.createMediaStreamSource(stream)
  const an = ctx.createAnalyser()
  an.fftSize = 2048
  let out = stream
  const nodes = [src, an]
  if (gain > 1 && ctx.state === 'running' && ctx.createMediaStreamDestination) {
    const g = ctx.createGain(); g.gain.value = gain
    src.connect(g); g.connect(an)
    const dest = ctx.createMediaStreamDestination(); g.connect(dest)
    out = dest.stream
    nodes.push(g)
  } else src.connect(an)
  return { an, recordStream: out, nodes }
}

const pairOf = ([pitch, g]) => ({ pitch, g })

// Records the microphone, samples loudness and pitch every 30 ms, and transcribes where the browser can.
// stream: an open microphone to reuse (it is then left open on stop), so recording starts instantly.
// onWordsEnd: the live recogniser stopped on its own before the recording did (so its silence means nothing).
export async function startCapture({ onLevel, onWords, onWordsEnd, recognise = true, bits, stream: given } = {}) {
  const stream = given || await openMic()
  // The page's one shared sound engine, started by the learner's tap (see audioShared.js). A new engine per
  // turn stayed switched off on iPhone and iPad, so the microphone level read zero there.
  const ctx = await wakeAudio()
  if (!ctx) throw new Error('no-audio')
  const { an, recordStream, nodes } = micInput(ctx, stream)
  const buf = new Float32Array(an.fftSize)
  const frames = []
  const t0 = performance.now()
  const timer = setInterval(() => {
    an.getFloatTimeDomainData(buf)
    let sum = 0
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i]
    const rms = Math.sqrt(sum / buf.length)
    frames.push({ t: (performance.now() - t0) / 1000, rms, ...pairOf(rms > 0.0015 ? pitchPair(buf, ctx.sampleRate) : [0, 0]) }) // quiet voice counts too: sentence endings often fade out
    onLevel?.(Math.min(1, rms * 8))
  }, FRAME_MS)

  let rec = null, chunks = []
  try {
    try { rec = new MediaRecorder(recordStream, recorderOptions(bits)) } catch { rec = new MediaRecorder(recordStream) }
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
    rec.start()
  } catch { rec = null }

  // Live transcript (Chrome, Edge, Safari). Other browsers: the learner types what they said.
  const R = window.SpeechRecognition || window.webkitSpeechRecognition
  let sr = null, finalText = '', interim = '', stopping = false
  if (R && recognise) {
    try {
      sr = new R()
      sr.lang = 'en-US'; sr.continuous = true; sr.interimResults = true
      sr.onresult = (e) => {
        ({ final: finalText, interim } = joinResults(e.results))
        onWords?.(addSegment(finalText, interim))
      }
      sr.onerror = () => {}
      sr.onend = () => { if (!stopping) onWordsEnd?.() }
      sr.start()
    } catch { sr = null }
  }

  return {
    hasTranscript: !!sr,
    async stop() {
      clearInterval(timer)
      stopping = true
      const blob = await new Promise((res) => {
        if (!rec || rec.state === 'inactive') return res(null)
        rec.onstop = () => res(new Blob(chunks, chunks[0]?.type || rec.mimeType ? { type: chunks[0]?.type || rec.mimeType } : undefined))
        rec.stop()
      })
      // Give the recogniser a moment to deliver its last words.
      const text = await new Promise((res) => {
        if (!sr) return res('')
        let done = false
        const finish = () => { if (!done) { done = true; res((finalText + ' ' + interim).replace(/\s+/g, ' ').trim()) } }
        sr.onend = finish
        try { sr.stop() } catch { finish() }
        setTimeout(finish, 1200)
      })
      if (!given) stream.getTracks().forEach((t) => t.stop())
      // The full pitch track is computed from the finished recording; the live readings are only a
      // fallback for browsers that cannot decode their own recording.
      let out = frames
      try {
        if (blob) {
          const audio = await ctx.decodeAudioData(await blob.arrayBuffer())
          const tracked = trackPitch(audio.getChannelData(0), audio.sampleRate)
          if (tracked.length > 20) out = tracked
        }
      } catch { /* keep the live frames */ }
      for (const n of nodes) { try { n.disconnect() } catch { /* already disconnected */ } } // the shared engine stays on
      return { blob, frames: out, transcript: text }
    },
  }
}

// Pitch estimate in the human speaking range (45–600 Hz, low creaky endings, so high notes count too), or 0 when the frame isn't clearly voiced.
// Normalised autocorrelation with "first strong peak" picking (McLeod & Wyvill's method), which
// avoids most octave errors. Hissy sounds (s, f, sh, breath) are skipped: they have no pitch.
export function detectPitch(buf, rate) { return pitchPair(buf, rate)[0] }

// [pitch, strongest-peak pitch]. In a low creaky voice the strongest peak sits at the creak's slow,
// irregular beat, well below the clean reading, which is how a creaky fall is recognised.
export function pitchPair(buf, rate) {
  const n = buf.length
  let zc = 0
  for (let i = 1; i < n; i++) if ((buf[i - 1] < 0) !== (buf[i] < 0)) zc++
  if (zc / (n / rate) > 5000) return [0, 0] // too many zero crossings: a fricative or noise, not a voice
  const minLag = Math.floor(rate / 600), maxLag = Math.min(Math.floor(rate / 45), n - 64)
  const nsdf = new Float32Array(maxLag + 2)
  for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
    let ac = 0, m = 0
    for (let i = 0; i < n - lag; i++) { ac += buf[i] * buf[i + lag]; m += buf[i] * buf[i] + buf[i + lag] * buf[i + lag] }
    nsdf[lag] = m ? (2 * ac) / m : 0
  }
  // Local peaks, then the first one that is nearly as strong as the strongest.
  const peaks = []
  for (let lag = minLag; lag <= maxLag; lag++) if (nsdf[lag] > 0 && nsdf[lag] >= nsdf[lag - 1] && nsdf[lag] > nsdf[lag + 1]) peaks.push(lag)
  if (!peaks.length) return [0, 0]
  const top = Math.max(...peaks.map((l) => nsdf[l]))
  if (top < 0.5) return [0, 0]
  const lag = peaks.find((l) => nsdf[l] >= 0.88 * top)
  // Parabolic interpolation for a finer estimate.
  const a = nsdf[lag - 1], b = nsdf[lag], c = nsdf[lag + 1]
  const shift = (a - 2 * b + c) ? (a - c) / (2 * (a - 2 * b + c)) : 0
  const gl = peaks.find((l) => nsdf[l] === top)
  return [rate / (lag + shift), rate / gl]
}

// Pitch track of a whole recording, the way the speech-science tool Praat does it (Boersma, 1993):
// every 30 ms, several pitch candidates from the autocorrelation of the sound, plus "no voice";
// then the smoothest, strongest path through them. Choosing the path over the whole recording,
// instead of frame by frame, avoids the octave slips (reading a high note at half its pitch) and
// the noise readings that a frame-by-frame detector makes.
export function trackPitch(x, rate, step = 0.03) {
  const D = Math.max(1, Math.floor(rate / 12000)), sr = rate / D
  const y = new Float32Array(Math.floor(x.length / D))
  for (let i = 0; i < y.length; i++) { let s = 0; for (let k = 0; k < D; k++) s += x[i * D + k]; y[i] = s / D }
  const floor = 60, ceil = 600, VT = 0.45, ST = 0.03, OC = 0.01, OJ = 0.35, VU = 0.14, corr = 0.01 / step
  const W = Math.round(sr * 3 / floor), half = W >> 1
  const win = new Float32Array(W); for (let i = 0; i < W; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * (i + 0.5) / W)
  const minLag = Math.floor(sr / ceil), maxLag = Math.ceil(sr / floor)
  const rw = new Float32Array(maxLag + 2)
  for (let l = 0; l <= maxLag + 1; l++) { let s = 0; for (let i = 0; i < W - l; i++) s += win[i] * win[i + l]; rw[l] = s }
  let gpk = 0; for (const v of y) gpk = Math.max(gpk, Math.abs(v))
  const nF = Math.floor((y.length - W) / (sr * step)) + 1
  const frames = [], cands = []
  const seg = new Float32Array(W), r = new Float32Array(maxLag + 2)
  for (let f = 0; f < nF; f++) {
    const s0 = Math.round(f * sr * step)
    let mean = 0; for (let i = 0; i < W; i++) mean += y[s0 + i]; mean /= W
    let lpk = 0, e = 0
    for (let i = 0; i < W; i++) { const v = y[s0 + i] - mean; lpk = Math.max(lpk, Math.abs(v)); e += v * v; seg[i] = v * win[i] }
    const t = (s0 + half) / sr
    const rms = Math.sqrt(e / W)
    let r0 = 0; for (let i = 0; i < W; i++) r0 += seg[i] * seg[i]
    const c = [[0, VT + Math.max(0, 2 - (lpk / (gpk || 1)) / (ST / (1 + VT)))]]
    if (r0 > 0) {
      for (let l = minLag - 1; l <= maxLag + 1; l++) { let s = 0; for (let i = 0; i < W - l; i++) s += seg[i] * seg[i + l]; r[l] = s / r0 / rw[l] * rw[0] }
      for (let l = minLag; l <= maxLag; l++) if (r[l] > 0.5 * VT && r[l] >= r[l - 1] && r[l] > r[l + 1]) {
        const a = r[l - 1], b = r[l], cc = r[l + 1], den = a - 2 * b + cc
        const sh = den ? (a - cc) / (2 * den) : 0, lag = l + Math.max(-0.5, Math.min(0.5, sh))
        const rr = Math.min(1, b - 0.25 * (a - cc) * sh)
        c.push([sr / lag, rr - OC * Math.log2(floor * lag / sr)])
      }
    }
    c.sort((p, q) => q[1] - p[1]); cands.push(c.slice(0, 15)); frames.push({ t, rms })
  }
  // Viterbi
  let prev = cands[0].map((c) => c[1]), back = []
  for (let f = 1; f < nF; f++) {
    const cur = [], bk = []
    for (const [fc, sc] of cands[f]) {
      let best = -1e9, bi = 0
      cands[f - 1].forEach(([fp], j) => {
        const cost = (fc === 0) !== (fp === 0) ? VU * corr : fc && fp ? OJ * corr * Math.abs(Math.log2(fc / fp)) : 0
        const v = prev[j] - cost; if (v > best) { best = v; bi = j }
      })
      cur.push(best + sc); bk.push(bi)
    }
    back.push(bk); prev = cur
  }
  let j = prev.indexOf(Math.max(...prev))
  for (let f = nF - 1; f >= 0; f--) { frames[f].pitch = cands[f][j][0]; if (f) j = back[f - 1][j] }
  return frames
}

const median = (xs) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)] }
const pct = (xs, p) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor((s.length - 1) * p)] || 0 }

export const HEDGES = ['um', 'uh', 'erm', 'er', 'hmm', 'aah', 'kind of', 'sort of', 'i guess', 'maybe', 'just', 'i mean', 'you know', 'actually', 'sorry', 'i was wondering', 'a little bit', 'hopefully',
  // German Arena trial (31 December 2026), umlauts written out (see plainLetters): fillers, then softeners.
  'aeh', 'aehm', 'oeh', 'irgendwie', 'vielleicht', 'eigentlich', 'sozusagen', 'quasi', 'ein bisschen', 'eventuell', 'hoffentlich', 'ich glaube', 'ich wollte fragen', 'ich weiss nicht']

// Fillers written in different ways ("umm", "uhm", "errm", "hmmm", "aaah") are counted as one word each.
export function fillerForms(t) {
  return String(t)
    .replace(/\b(?:u+h*m+|u+m+)\b/g, 'um').replace(/\bu+h+\b/g, 'uh').replace(/\be+r+m+\b/g, 'erm').replace(/\be+r{2,}\b/g, 'er')
    .replace(/\bh+m{2,}\b|\bhm\b/g, 'hmm').replace(/\ba{2,}h*\b|\bah{2,}\b/g, 'aah')
}
// German letters written out, so German fillers (äh, ähm, öh) are counted too instead of losing their first letter.
const plainLetters = (t) => t.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/\bae+h+\b/g, 'aeh').replace(/\bae+h*m+\b/g, 'aehm').replace(/\boe+h+m*\b/g, 'oeh')
export function countHedges(text) {
  const t = ' ' + fillerForms(plainLetters(String(text).toLowerCase()).replace(/[^a-z' ]+/g, ' ')).replace(/\s+/g, ' ') + ' '
  const found = []
  for (const h of HEDGES) {
    const m = t.split(' ' + h + ' ').length - 1
    if (m) found.push({ word: h, n: m })
  }
  return found
}

// Turns the raw frames into pace, pauses, phrase endings and hedges.
export function analyse(frames, transcript) {
  const out = { ok: false }
  if (frames.length < 20) return out
  const rmsAll = frames.map((f) => f.rms)
  // Speech vs silence, relative to this recording: 20 dB below the loudest speech, and well above the
  // background noise. A fixed level would cut quiet syllables out on a quiet microphone.
  const thr = Math.max(pct(rmsAll, 0.1) * 2.5, pct(rmsAll, 0.95) * 0.12, 0.0015)
  const speech = frames.map((f) => f.rms > thr)
  const first = speech.indexOf(true), last = speech.lastIndexOf(true)
  if (first < 0 || last - first < 10) return out
  const speechSec = frames[last].t - frames[first].t

  // Breaks of 0.2 s or more split the speech into phrases, and every phrase ending is judged (0.25 s
  // missed sentences that run quickly into the next one). Breaks of 0.4 s or more also count as pauses.
  const minBreak = Math.round(200 / FRAME_MS), minGap = Math.round(400 / FRAME_MS)
  const segments = [], gapsF = []
  let segStart = first, gap = 0
  for (let i = first; i <= last; i++) {
    if (speech[i]) {
      if (gap >= minBreak) { segments.push([segStart, i - gap - 1]); gapsF.push(gap); segStart = i }
      gap = 0
    } else gap++
  }
  segments.push([segStart, last])
  const pauses = gapsF.filter((g) => g >= minGap).map((g) => g * FRAME_MS / 1000)

    // Pitch, in semitones around the speaker's typical pitch. A very low reading (8+ semitones below
  // it) is a creaky voice ("vocal fry"): many speakers drop into it as a firm sentence fades.
  const voiced = frames.slice(first, last + 1).filter((f) => f.pitch > 0).map((f) => f.pitch)
  // Typical pitch of the normal (modal) voice. Some speakers spend much of the time in creak, far
  // below their normal voice; a plain median would then land in the creak and make every normal
  // syllable look high. So the creak is set aside first, measured from the upper part of the range.
  const top = pct(voiced, 0.85)
  const base = median(voiced.filter((p) => p > top * 0.55)) || median(voiced)
  const creakHz = base * 0.63
  const semis = (p) => 12 * Math.log2(p / base)
  // A sentence often ends in a quiet syllable below the speech threshold that still has a pitch;
  // each stretch is extended over those frames (up to 0.3 s).
  const ext = segments.map(([a, b]) => { let e = b; while (e + 1 < frames.length && e - b < 10 && frames[e + 1].pitch > 0) e++; return [a, e] })
  const track = []
  // A voiced blip of one or two frames (60 ms) is a click or a consonant, not a syllable: skipped.
  const run = (i) => { let a = i, b = i; while (a > 0 && frames[a - 1].pitch > 0) a--; while (b + 1 < frames.length && frames[b + 1].pitch > 0) b++; return b - a + 1 }
  const maxHz = base * 3 // 19 semitones above the typical pitch: higher readings are hiss (s, sh), not a voice
  for (const [a, b] of ext) for (let i = a; i <= b; i++) if (frames[i].pitch > 0 && frames[i].pitch < maxHz && run(i) >= 3) track.push({ i, t: frames[i].t, st: semis(frames[i].pitch), creak: frames[i].pitch < creakHz })
  for (let k = 0; k < track.length; k++) { // 3-point median filter against single-frame blips
    const w = track.slice(Math.max(0, k - 1), k + 2).filter((x) => Math.abs(x.i - track[k].i) <= 2 && x.creak === track[k].creak).map((x) => x.st)
    track[k].sm = median(w)
  }

  // Sentence endings, judged at every pause and at the very end, on the note the voice finishes on,
  // against the speaker's typical pitch (calibrated on real "upward" and "downward" recordings):
  // - up: the voice is still climbing on the last syllable and finishes 4+ semitones above the typical
  //   pitch, or climbs 5+ semitones there from a low start, or finishes clearly above the speaker's
  //   own accent height (recalibrated 2026-12-21 on Raad's recordings: a flat high last word is an accent);
  // - down: it finishes below the typical pitch, falls by 1.5+ semitones, or drops into creak;
  // - level: anything in between (a small lift onto the last stressed word included).
  const endings = []
  const accentTop = pct(track.filter((x) => !x.creak).map((x) => x.sm), 0.9) // how high this speaker's stressed words go
  for (const [k, [a, b]] of ext.entries()) {
    const p = track.filter((x) => x.i >= a && x.i <= b)
    const clean = p.filter((x) => !x.creak)
    if (clean.length < 6) continue // too short to judge
    const end = median(clean.slice(-3).map((x) => x.sm))
    const lastClean = clean[clean.length - 1]
    const before = clean.filter((x) => x.t < lastClean.t - 0.25 && x.t > lastClean.t - 1.2).map((x) => x.sm)
    const tailCreak = p.filter((x) => x.creak && x.i > lastClean.i).length >= 2
    let dir = 'level'
    // A rise that breaks into creak at the top (the breath runs out on a high, questioning note) is
    // still heard as a rise; firm endings break into creak from much lower (2-3 semitones at most).
    // The final stretch of continuous voice: it stops at a gap (a voiceless sound) or at a jump of
    // 4+ semitones between neighbouring readings (a pitch-reading slip, or a new syllable on a new note).
    let s0 = clean.length - 1
    while (s0 > 0 && clean[s0].i - clean[s0 - 1].i <= 1 && Math.abs(clean[s0].sm - clean[s0 - 1].sm) < 4) s0--
    const rise = end - Math.min(...clean.slice(s0).map((x) => x.sm))
    // Up = the voice is still climbing at the finish, or it finishes clearly above the speaker's own
    // accent height. A last stressed word lifted onto a high, flat note (as high as the speaker's other
    // stressed words) is an accent, not a question: listeners hear it as level or falling.
    const climbing = (rise >= 1.5 && end >= 4) || (rise >= 5 && end >= 2)
    if (climbing || end >= Math.max(4, accentTop + 1.5) || (tailCreak && end >= 3.2)) dir = 'up'
    else if (tailCreak || end <= -1.5 || (before.length >= 3 && end - median(before) <= -1.5)) dir = 'down'
    endings.push({ k, dir, t: p[p.length - 1].t - frames[first].t, d: Math.round(end * 10) / 10, creak: tailCreak })
  }

  // Pauses, judged by where they fall:
  // - strategic: 0.7 s or more after a complete thought (a stretch of 1 s or more that ends level
  //   or falling). It lets the point land and builds attention for what comes next;
  // - hesitant: after a rising, unfinished-sounding note (it waits for approval), or a long pause
  //   (0.7 s or more) that breaks a short, unfinished fragment off mid-thought;
  // - breath: a short pause between phrases, neither good nor bad.
  const pauseList = []
  let thoughtStart = segments[0][0]
  gapsF.forEach((g, k) => {
    if (g < minGap) return
    const [, b] = segments[k], len = g * FRAME_MS / 1000
    const before = frames[b].t - frames[thoughtStart].t // speech since the last pause
    const dir = endings.find((e) => e.k === k)?.dir
    let kind = 'breath', why = 'complete'
    if (dir === 'up') { kind = 'hesitant'; why = 'rising' }
    else if (len >= 0.7) {
      if (before >= 1 || dir === 'down') kind = 'strategic' // a firm short phrase then a pause is emphasis
      else { kind = 'hesitant'; why = 'fragment' }
    }
    pauseList.push({ t: Math.round((frames[b].t - frames[first].t) * 100) / 100, len: Math.round(len * 10) / 10, kind, why })
    thoughtStart = segments[k + 1][0]
  })

  const words = String(transcript).trim().split(/\s+/).filter(Boolean).length
  // Typical loudness while speaking (dBFS, median of the speech frames): only ever compared with the same
  // speaker's other lines on the same microphone (see raisedVoice).
  const loud = median(frames.filter((f, i) => speech[i] && f.rms > 0).map((f) => f.rms))
  const db = loud > 0 ? Math.round(20 * Math.log10(loud) * 10) / 10 : null
  const wpm = words && speechSec > 1 ? Math.round(words / speechSec * 60) : null
  return {
    ok: true,
    offset: frames[first].t, // seconds from the start of the recording to the first word
    speech: segments.map(([a, b]) => [Math.round((frames[a].t - frames[first].t) * 100) / 100, Math.round((frames[b].t - frames[first].t) * 100) / 100]),
    seconds: Math.round(speechSec * 10) / 10,
    words, wpm,
    pauses: pauses.length,
    pauseList,
    strategic: pauseList.filter((x) => x.kind === 'strategic').length,
    hesitant: pauseList.filter((x) => x.kind === 'hesitant').length,
    longestPause: pauses.length ? Math.round(Math.max(...pauses) * 10) / 10 : 0,
    endings: endings.map((e) => e.dir),
    endMarks: endings,
    down: endings.filter((e) => e.dir === 'down').length,
    up: endings.filter((e) => e.dir === 'up').length,
    level: endings.filter((e) => e.dir === 'level').length,
    medianPitch: Math.round(base),
    db,
    contour: track.filter((x) => !x.creak).map((x) => [Math.round((x.t - frames[first].t) * 100) / 100, Math.round(x.sm * 10) / 10]), // creaky readings are left out: they are not a note
    hedges: countHedges(transcript),
  }
}

// Estimated timing of each word: the browser's transcript has no timings, so the words are spread
// over the stretches of speech in proportion to their length (a rough stand-in for syllables).
export function wordTimes(text, speech) {
  const words = String(text).trim().split(/\s+/).filter(Boolean)
  if (!words.length || !speech?.length) return []
  const total = speech.reduce((a, [s, e]) => a + (e - s), 0) || 1
  const weight = words.map((w) => Math.max(2, w.replace(/[^a-z0-9€]/gi, '').length))
  const W = weight.reduce((a, x) => a + x, 0)
  const at = (u) => { // u = share of the speaking time, 0..1 -> seconds
    let left = u * total
    for (const [s, e] of speech) { if (left <= e - s) return s + left; left -= e - s }
    return speech[speech.length - 1][1]
  }
  let acc = 0
  return words.map((w, i) => { const s = at(acc / W); acc += weight[i]; return { w, s, e: at(acc / W) } })
}

// The voice measurements of one spoken turn, in a small form that can be stored and sent to the server.
export function voiceSummary(m) {
  if (!m?.ok) return null
  return {
    wpm: m.wpm, up: m.up, down: m.down, level: m.level, pauses: m.pauses, strategic: m.strategic, hesitant: m.hesitant,
    hedges: m.hedges.reduce((a, h) => a + h.n, 0), hedgeWords: m.hedges.map((h) => h.word).slice(0, 6),
    // Fillers and sounds only (a subset of the hedges), and silences of 2.5 s or more inside the turn.
    fillers: m.hedges.filter((h) => FILLERS.includes(h.word)).reduce((a, h) => a + h.n, 0), wc: m.words,
    long: (m.pauseList || []).filter((x) => x.len >= 2.5).length,
    // Typical pitch (Hz) and loudness (dBFS) of this line, for the raised-voice guide.
    hz: m.medianPitch > 0 ? m.medianPitch : null, db: Number.isFinite(m.db) ? m.db : null,
  }
}

// "Raised voice" guide (Raad 2026-12-13): each spoken line compared with the learner's OWN normal voice in
// the same role-play (same person, microphone and room), never with a fixed standard. A line counts as
// raised only when at least two signals jump together (pitch 2+ semitones higher, pace 15%+ faster,
// 4+ dB louder), because loudness alone is unreliable (phones even out volume; leaning in changes it).
// Needs 4+ measured spoken lines. A guide only: it never changes a score.
export const RAISED = { minLines: 4, minWords: 5, semitones: 2, pace: 0.15, db: 4 }
export function raisedVoice(turns) {
  const lines = []
  turns.forEach((t, i) => {
    const v = t.role === 'user' && t.delivery?.voice
    if (v && v.hz > 0 && (v.wc || 0) >= RAISED.minWords) lines.push({ i, v, before: turns[i - 1]?.role !== 'user' ? turns[i - 1]?.content : '' })
  })
  if (lines.length < RAISED.minLines) return null
  const base = { hz: median(lines.map((l) => l.v.hz)), wpm: median(lines.map((l) => l.v.wpm).filter(Boolean)), db: median(lines.map((l) => l.v.db).filter(Number.isFinite)) }
  const raised = []
  for (const l of lines) {
    const what = []
    if (12 * Math.log2(l.v.hz / base.hz) >= RAISED.semitones) what.push('higher')
    if (base.wpm && l.v.wpm && l.v.wpm / base.wpm - 1 >= RAISED.pace) what.push('faster')
    if (Number.isFinite(base.db) && Number.isFinite(l.v.db) && l.v.db - base.db >= RAISED.db) what.push('louder')
    if (what.length >= 2) raised.push({ i: l.i, what, after: excerpt(l.before) })
  }
  return { lines: lines.length, raised }
}
const excerpt = (t) => {
  const w = String(t || '').replace(/\*[^*]*\*/g, ' ').trim().split(/\s+/).filter(Boolean)
  return w.length ? w.slice(0, 9).join(' ') + (w.length > 9 ? '…' : '') : ''
}
const andList = (xs) => (xs.length > 1 ? xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1] : xs[0])
// Plain sentences for the report and the PDF.
export function raisedVoiceText(r) {
  if (!r) return null
  if (!r.raised.length) return { tone: 'good', v: 'Steady', t: 'Your voice stayed at your own normal level throughout.', items: [] }
  return {
    tone: 'warn', v: `Rose ${r.raised.length} ${r.raised.length === 1 ? 'time' : 'times'}`,
    t: (r.raised.length === 1 ? 'A moment' : 'Moments') + ' where you may have sounded more heated. Worth listening for next time.',
    items: r.raised.map((x) => `${x.after ? `After "${x.after}"` : 'One reply'}: ${andList(x.what)} than your normal voice`),
  }
}
export const RAISED_NOTE = 'Compared with your own normal voice in this role-play. A guide only: microphones and phones can even out or exaggerate volume, so it never changes your score.'
export const FILLERS = ['um', 'uh', 'erm', 'er', 'hmm', 'aah', 'aeh', 'aehm', 'oeh'] // the last three: German (äh, ähm, öh)
// How many fillers is "a lot" (Raad, 2026-12-05), counted per 100 spoken words so long and short answers
// compare fairly: up to 3 is natural, 4 to 6 is noticeable, 7 or more is a lot. At a key moment (the turn
// that states a number, a limit or a no), 2 or more fillers already sound unsure.
export const FILLER_BANDS = [{ max: 3, label: 'natural' }, { max: 6, label: 'noticeable' }, { max: Infinity, label: 'a lot' }]
export const fillerRate = (fillers, words) => (words > 0 ? Math.round(fillers / words * 1000) / 10 : 0)
export const fillerBand = (rate) => FILLER_BANDS.find((b) => rate <= b.max).label

// Several spoken turns combined into one set of measurements that readings() can describe.
export function combineVoice(list) {
  const v = list.filter(Boolean)
  if (!v.length) return null
  const sum = (k) => v.reduce((a, x) => a + (x[k] || 0), 0)
  const paced = v.filter((x) => x.wpm)
  const words = new Map()
  for (const x of v) for (const w of x.hedgeWords || []) words.set(w, (words.get(w) || 0) + 1)
  return {
    turns: v.length,
    wpm: paced.length ? Math.round(paced.reduce((a, x) => a + x.wpm, 0) / paced.length) : null,
    pauses: sum('pauses'), strategic: sum('strategic'), hesitant: sum('hesitant'),
    endings: [...Array(sum('down')).fill('down'), ...Array(sum('level')).fill('level'), ...Array(sum('up')).fill('up')],
    words: 1, hedges: sum('hedges') ? [...words].map(([word, n]) => ({ word, n })) : [],
    ...(v.some((x) => x.wc) ? { fillers: sum('fillers'), wc: sum('wc') } : {}),
  }
}

// One of the learner's own sentences with a hedge, and the same sentence said plainly (Raad 2026-12-08).
// Only hedges that can simply be dropped are rewritten ("I was wondering", "sorry" would need new wording).
const DROPPABLE = ['maybe', 'just', 'kind of', 'sort of', 'i guess', 'i mean', 'you know', 'actually', 'a little bit', 'hopefully', ...['um', 'uh', 'erm', 'er', 'hmm', 'aah']]
const DROP_RE = new RegExp(`(^|[\\s,])(?:${DROPPABLE.map((h) => h.replace(/ /g, '\\s+')).join('|')})(?=[\\s,.!?]|$)(?!\\s+(?:about|now|in case|as|before|after|like)\\b),?`, 'gi')
const PAREN_RE = new RegExp(`\\s*,\\s*(?:${DROPPABLE.map((h) => h.replace(/ /g, '\\s+')).join('|')})\\s*,\\s*`, 'gi') // "We, um, can" -> "We can"
export function hedgeExample(texts) {
  const sentences = (texts || []).flatMap((t) => String(t || '').replace(/\*[^*]*\*/g, ' ').match(/[^.!?]+[.!?]*/g) || [])
    .map((x) => x.replace(/\s+/g, ' ').trim()).filter((x) => x.length >= 12 && x.length <= 140)
  const fixed = sentences.map((said) => {
    let plain = fillerForms(said).replace(PAREN_RE, ' ').replace(DROP_RE, '$1').replace(/\s+,/g, ',').replace(/,(\s*,)+/g, ',').replace(/^[\s,]+/, '').replace(/,\s*([.!?])/g, '$1').replace(/\s{2,}/g, ' ').trim()
    plain = plain.charAt(0).toUpperCase() + plain.slice(1)
    return { said, plain }
  }).filter((x) => x.plain !== x.said && x.plain.split(' ').length >= 3)
  // Prefer a sentence with a number, a limit or a no: that is where hedges cost the most.
  return fixed.find((x) => /[0-9€£$%]|\b(no|not|can't|cannot|won't|limit|budget)\b/i.test(x.said)) || fixed[0] || null
}

// Plain-language reading of each measurement. Tone: 'good' | 'warn'.
// texts: what the learner said, so the hedges reading can show one of their own sentences said plainly.
export function readings(m, texts = []) {
  const r = []
  if (m.wpm == null) r.push({ k: 'Pace', v: 'Not measured', tone: 'neutral', t: 'Add the words you said in the box below to measure your pace.' })
  else if (m.wpm < 100) r.push({ k: 'Pace', v: `${m.wpm} words/min`, tone: 'warn', t: 'Slow. Calm is good, but this may sound unsure. Aim for about 120–160.' })
  else if (m.wpm > 170) r.push({ k: 'Pace', v: `${m.wpm} words/min`, tone: 'warn', t: 'Fast. Rushing can sound nervous. Slow down to about 120–160.' })
  else r.push({ k: 'Pace', v: `${m.wpm} words/min`, tone: 'good', t: 'A steady, confident pace.' })

  const S = m.strategic ?? 0, H = m.hesitant ?? 0
  const pv = [S && `${S} strategic`, H && `${H} hesitant`].filter(Boolean).join(', ') || `${m.pauses} short`
  if (m.pauses === 0) r.push({ k: 'Pauses', v: 'None', tone: 'warn', t: 'Add one deliberate pause after your key point, so it lands.' })
  else if (m.strategic == null) r.push({ k: 'Pauses', v: `${m.pauses}`, tone: 'neutral', t: 'Pause after a complete point, not in the middle of one.' })
  else if (H >= 2 && H > S) r.push({ k: 'Pauses', v: pv, tone: 'warn', t: 'Several pauses came after a rising note or broke a thought in half, which sounds unsure. Finish the thought, let your voice settle, then pause.' })
  else if (S) r.push({ k: 'Pauses', v: pv, tone: 'good', t: `${S === 1 ? 'Your pause came' : 'Your longer pauses came'} after a complete point: that lets it land and makes the other person lean in.${H ? ' Watch the hesitant one.' : ''}` })
  else r.push({ k: 'Pauses', v: pv, tone: 'neutral', t: 'Only short breathing pauses. Try one deliberate pause (about a second) right after your key point.' })

  const E = m.endings.length, up = m.endings.filter((e) => e === 'up').length, down = m.endings.filter((e) => e === 'down').length
  const v = E ? [down && `${down} down`, E - up - down && `${E - up - down} level`, up && `${up} up`].filter(Boolean).join(', ') : 'Not measured'
  if (!E) r.push({ k: 'Sentence endings', v, tone: 'neutral', t: 'Not enough clear voice to read the pitch. Try again a little closer to the microphone.' })
  else if (up > down && up >= E / 3) r.push({ k: 'Sentence endings', v, tone: 'warn', t: 'Your voice went up at the end, which can sound like asking permission. On your position, let the pitch drop. A rise is fine on a yes/no question.' })
  else if (up >= 2 && up >= E / 3) r.push({ k: 'Sentence endings', v, tone: 'warn', t: 'Mixed: several endings rose, which can sound like asking permission. Let the pitch settle or drop at the end of each point.' })
  else if (down) r.push({ k: 'Sentence endings', v, tone: 'good', t: 'Downward endings sound sure of your position.' })
  else r.push({ k: 'Sentence endings', v, tone: 'neutral', t: 'Your endings stayed level: calm, but not yet firm. Let the pitch drop slightly on your key point.' })

  if (m.wc) {
    const rate = fillerRate(m.fillers, m.wc), band = fillerBand(rate)
    r.push({ k: 'Filler words', v: `${m.fillers} in ${m.wc} words (${rate} per 100)`, tone: band === 'natural' ? 'good' : 'warn',
      t: band === 'natural' ? 'Natural: a few um and uh sounds are normal in speech.' : band === 'noticeable' ? 'Noticeable (4 to 6 per 100 words). Replace them with a short silent pause.' : 'A lot (7 or more per 100 words): they cost credibility. Pause in silence instead, above all before a number or a no.' })
  }
  // Raad 2026-12-08: a fuller explanation of what hedges are and when they matter.
  const ex = hedgeExample(texts)
  const HEDGE_TIP = 'Softeners like "maybe", "I think" or "just" make numbers, limits and refusals sound negotiable. State those plainly.' +
    (ex ? ` You said: "${ex.said}" Plainer: "${ex.plain}"` : '')
  // With fillers shown on their own, this reading covers the other hedges ("just", "maybe", "sort of").
  if (m.wc) m = { ...m, hedges: m.hedges.filter((h) => !FILLERS.includes(h.word)) }
  const hl = m.wc ? 'Hedges' : 'Hedges and fillers'
  const n = m.hedges.reduce((a, h) => a + h.n, 0)
  if (!m.words) r.push({ k: hl, v: 'Not measured', tone: 'neutral', t: 'Add the words you said to check for hedges.' })
  else if (n >= 2) r.push({ k: hl, v: `${n}: ${m.hedges.map((h) => `"${h.word}"`).join(', ')}`, tone: 'warn', t: HEDGE_TIP })
  else if (n === 1) r.push({ k: hl, v: `1: "${m.hedges[0].word}"`, tone: 'warn', t: HEDGE_TIP })
  else r.push({ k: hl, v: 'None', tone: 'good', t: 'Clean, direct wording.' })
  return r
}
