// Live words while speaking, for phones and Safari in the scholarship challenge (Raad 2026-12-28).
// Desktop Chrome and Edge already show live words for free with the browser's own recogniser; on phones
// and Safari that recogniser stops the recording, so there the turn's audio is streamed to OpenAI's live
// transcription instead (see liveWordsHandler in api/_transcribe.js).
//
// Only shows words: the reply that is sent is still written down by the accurate service after the pause.
// Audio is sent only once speech has started (with a short lead-in so the first word isn't cut).
// Anything going wrong (no pass, the connection failing, no words coming back) switches live words off
// for the rest of the visit, quietly, and the turn carries on exactly as before.
import { audioContext } from './audioShared.js'

const RATE = 24000
const PREROLL_MS = 800 // audio kept from before speech was detected, so the first word is included
const CHUNK = 2400 // 100 ms at 24 kHz per message
const NO_WORDS_MS = 7000 // speech started, but no words back in this time: something is wrong, switch off

let off = false // switched off for this page visit
let fails = 0
let moduleP = null // the audio worklet, loaded once per sound engine

const WORKLET = `class P extends AudioWorkletProcessor{process(i){const c=i[0]&&i[0][0];if(c)this.port.postMessage(c.slice(0));return true}}registerProcessor('hit-live-words',P)`

export const liveWordsOn = () => !off && typeof WebSocket !== 'undefined' && typeof AudioWorkletNode !== 'undefined'

function giveUp() { if (++fails >= 2) off = true }

// stream: the open microphone. getKey(): resolves to a one-minute pass or null. onWords(text): the words so far.
export function startLiveWords({ stream, getKey, onWords }) {
  let ws = null, node = null, src = null, mute = null, stopped = false, speaking = false, gotWords = false
  let watchdog = 0, text = ''
  const pre = [] // Int16Array chunks kept before speech starts
  const queue = [] // chunks waiting for the connection to open
  let acc = new Int16Array(CHUNK), accN = 0, ratio = 1, pos = 0

  function fail() {
    if (stopped) return
    giveUp(); stop()
  }
  function sendChunk(c) {
    if (!speaking) { pre.push(c); while (pre.length * 100 > PREROLL_MS) pre.shift(); return }
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'input_audio_buffer.append', audio: b64(c) }))
    else queue.push(c)
  }
  // Float samples at the engine's rate -> 16-bit samples at 24 kHz, in 100 ms chunks.
  function take(f) {
    for (; pos < f.length; pos += ratio) {
      const v = Math.max(-1, Math.min(1, f[Math.floor(pos)]))
      acc[accN++] = v < 0 ? v * 0x8000 : v * 0x7fff
      if (accN === CHUNK) { sendChunk(acc); acc = new Int16Array(CHUNK); accN = 0 }
    }
    pos -= f.length
  }

  ;(async () => {
    try {
      const ctx = audioContext()
      if (!ctx || ctx.state !== 'running') return fail()
      ratio = ctx.sampleRate / RATE
      moduleP ||= ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' })))
      await moduleP
      if (stopped) return
      src = ctx.createMediaStreamSource(stream)
      node = new AudioWorkletNode(ctx, 'hit-live-words')
      mute = ctx.createGain(); mute.gain.value = 0
      src.connect(node); node.connect(mute); mute.connect(ctx.destination) // silent: keeps the node running
      node.port.onmessage = (e) => { if (!stopped) take(e.data) }
      const key = await getKey()
      if (stopped) return
      if (!key) return fail()
      ws = new WebSocket('wss://api.openai.com/v1/realtime?intent=transcription', ['realtime', 'openai-insecure-api-key.' + key])
      ws.onopen = () => { if (speaking) flush() }
      ws.onmessage = (m) => {
        let e = null
        try { e = JSON.parse(m.data) } catch { return }
        if (e.type === 'conversation.item.input_audio_transcription.delta' && e.delta) {
          gotWords = true; fails = 0; text += e.delta
          if (!stopped) onWords(text.trim())
        } else if (e.type === 'error' || e.type === 'conversation.item.input_audio_transcription.failed') fail()
      }
      ws.onerror = () => fail()
      ws.onclose = () => { if (!stopped) fail() }
    } catch { fail() }
  })()

  function flush() {
    for (const c of queue.splice(0)) ws.send(JSON.stringify({ type: 'input_audio_buffer.append', audio: b64(c) }))
  }
  function stop() {
    if (stopped) return
    stopped = true; clearTimeout(watchdog)
    try { node && (node.port.onmessage = null) } catch { /* gone */ }
    for (const n of [src, node, mute]) { try { n?.disconnect() } catch { /* gone */ } }
    try { ws && ws.close() } catch { /* closed */ }
  }
  return {
    // Called once the microphone level shows real speech: the lead-in and everything after it is sent.
    speechStarted() {
      if (speaking || stopped) return
      speaking = true
      queue.push(...pre.splice(0))
      if (ws && ws.readyState === 1) flush()
      watchdog = setTimeout(() => { if (!gotWords) fail() }, NO_WORDS_MS)
    },
    stop,
  }
}

function b64(i16) {
  const u8 = new Uint8Array(i16.buffer, i16.byteOffset, i16.byteLength)
  let s = ''
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000))
  return btoa(s)
}
