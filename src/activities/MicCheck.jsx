// The microphone test, offered before the first spoken turn in this browser and from a "Mic test" button
// in every voice activity. It tests the real path: the chosen microphone, the browser, its settings, and
// (where available) the speech service that writes the turns down. Measuring happens in the browser.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { openMic, micInput } from './speechMetrics.js'
import { wakeAudio, recorderOptions } from './audioShared.js'
import {
  browserInfo, browserProblems, explainMicError, permissionHelp, frameStats, quietSummary, speechSummary, wordAccuracy,
  judge, TEST_SENTENCES, getMicPrefs, setMicPrefs, saveMicResult, skipMicCheck, needsMicCheck, MAX_GAIN,
} from './micAnalysis.js'
import { sttReady, transcribeClip } from '../coach/voice.js'

const FRAME_MS = 50
const QUIET_MS = 3000
const SPEAK_MAX_MS = 16000
const STATUS = { good: ['✓', 'var(--good)'], fair: ['!', 'var(--orange-ink)'], poor: ['✕', 'var(--bad)'], skip: ['·', 'var(--muted)'] }
const HEAD = {
  good: ['Your microphone is ready', 'Your voice comes through clearly. Spoken turns should be written down accurately.'],
  fair: ['Your microphone works, with a tip', 'Voice will work, but the tips below will make the words come out more accurately.'],
  poor: ['Not ready for voice yet', 'Spoken turns may be misheard or not come through. Try the fixes below and test again, or type for now.'],
}

const MicIcon = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>

// A small "Mic test" button for any voice activity.
export function MicTestButton({ label = 'Mic test', className = 'btn btn-sm' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className={className + ' mic-test-btn'} onClick={() => setOpen(true)} title="Check your microphone before you speak"><MicIcon /> {label}</button>
      {open && <MicCheck onClose={() => setOpen(false)} />}
    </>
  )
}

// Runs fn at once when the microphone has been checked in this browser; otherwise shows the test first,
// and runs fn when the learner continues (or skips). Returns [gate, modal]: render modal somewhere.
export function useMicGate() {
  const [pending, setPending] = useState(null)
  const gate = (fn) => { if (needsMicCheck()) setPending(() => fn); else fn() }
  const modal = pending ? <MicCheck first onClose={() => setPending(null)} onContinue={() => { const fn = pending; setPending(null); fn() }} /> : null
  return [gate, modal]
}

export default function MicCheck({ onClose, onContinue, first = false }) {
  const browser = useRef(browserInfo()).current
  const [phase, setPhase] = useState('intro') // intro | quiet | speak | working | result | error
  const [service, setService] = useState(false)
  const [devices, setDevices] = useState([])
  const [prefs, setPrefs] = useState(getMicPrefs)
  const [blocked, setBlocked] = useState(false)
  const [level, setLevel] = useState(-120)
  const [progress, setProgress] = useState(0)
  const [sentence] = useState(() => TEST_SENTENCES[Math.floor(Math.random() * TEST_SENTENCES.length)])
  const [result, setResult] = useState(null)
  const [err, setErr] = useState(null)
  const run = useRef(null)
  const dialog = useRef(null)

  useEffect(() => {
    sttReady().then(setService).catch(() => {})
    navigator.permissions?.query({ name: 'microphone' }).then((p) => { setBlocked(p.state === 'denied'); if (p.state === 'granted') listDevices() }).catch(() => {})
    dialog.current?.focus()
    const esc = (e) => { if (e.key === 'Escape') close() }
    document.addEventListener('keydown', esc)
    // A headset plugged in or paired while the test is open shows up without a reload.
    const md = navigator.mediaDevices
    const refresh = () => listDevices()
    md?.addEventListener?.('devicechange', refresh)
    return () => { document.removeEventListener('keydown', esc); md?.removeEventListener?.('devicechange', refresh); stopRun() }
  }, [])

  async function listDevices() {
    try {
      const all = await navigator.mediaDevices.enumerateDevices()
      setDevices(all.filter((d) => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'communications'))
    } catch { /* not offered */ }
  }
  function stopRun() {
    const r = run.current; run.current = null
    if (!r) return
    r.cancelled = true
    clearInterval(r.timer)
    try { if (r.rec?.state === 'recording') r.rec.stop() } catch { /* stopped */ }
    try { r.sr?.abort() } catch { /* stopped */ }
    r.stream?.getTracks().forEach((t) => t.stop())
    for (const n of r.nodes || []) { try { n.disconnect() } catch { /* done */ } } // the shared sound engine stays on
  }
  function close() { stopRun(); onClose?.() }
  function change(p) { stopRun(); setPrefs(setMicPrefs(p)); setResult(null); setPhase('intro') }

  async function start() {
    stopRun(); setErr(null); setResult(null)
    const r = { frames: [], quiet: [], speech: [], chunks: [] }
    run.current = r
    try {
      r.stream = await openMic(browser.phone)
    } catch (e) {
      if (r.cancelled) return
      setErr(explainMicError(e, browser)); setPhase('error'); run.current = null
      return
    }
    if (r.cancelled) { r.stream.getTracks().forEach((t) => t.stop()); return }
    listDevices()
    const track = r.stream.getAudioTracks()[0]
    r.settings = track?.getSettings?.() || {}
    r.label = track?.label || ''
    // Remember which microphone this is, so a later change of microphone asks for a new test.
    if (r.label && r.label !== getMicPrefs().label) setPrefs(setMicPrefs({ label: r.label, ...(getMicPrefs().label ? { gain: 1 } : {}) })) // a boost was for the old microphone
    r.ctx = await wakeAudio() // the page's shared sound engine (iPhone and iPad allow only a few)
    if (r.cancelled) { r.stream.getTracks().forEach((t) => t.stop()); return }
    if (!r.ctx) { setErr(explainMicError(new Error('no-audio'), browser)); setPhase('error'); run.current = null; return }
    const { an, recordStream, nodes } = micInput(r.ctx, r.stream)
    r.nodes = nodes
    an.smoothingTimeConstant = 0
    const time = new Float32Array(an.fftSize), freq = new Float32Array(an.frequencyBinCount)
    r.recordStream = recordStream
    r.t0 = performance.now()
    setPhase('quiet')
    r.timer = setInterval(() => tick(r, an, time, freq), FRAME_MS)
  }

  function tick(r, an, time, freq) {
    if (r.cancelled) return
    an.getFloatTimeDomainData(time); an.getFloatFrequencyData(freq)
    const f = frameStats(time, freq, r.ctx.sampleRate)
    setLevel(f.db)
    const now = performance.now()
    if (!r.speaking) {
      r.quiet.push(f)
      setProgress(Math.min(1, (now - r.t0) / QUIET_MS))
      if (now - r.t0 >= QUIET_MS) beginSpeaking(r)
      return
    }
    r.speech.push(f)
    const t = now - r.t1
    setProgress(Math.min(1, t / SPEAK_MAX_MS))
    // Finished when the sentence has been read (at least 2.5 s of voice) and 1.8 s of quiet follows.
    const gate = Math.max(r.noise + 12, -62)
    if (f.db > gate) { r.voiced += FRAME_MS; r.lastVoice = now }
    if ((r.voiced >= 2500 && now - r.lastVoice > 1800) || t >= SPEAK_MAX_MS) finishSpeaking(r)
  }

  function beginSpeaking(r) {
    r.speaking = true; r.t1 = performance.now(); r.voiced = 0; r.lastVoice = 0
    r.noise = quietSummary(r.quiet).noise
    try {
      try { r.rec = new MediaRecorder(r.recordStream, recorderOptions(48000)) } catch { r.rec = new MediaRecorder(r.recordStream) }
      r.rec.ondataavailable = (e) => e.data.size && r.chunks.push(e.data)
      r.rec.start()
    } catch { r.rec = null }
    // The browser's own recognition, as a second opinion (phones allow only one use of the microphone).
    const R = window.SpeechRecognition || window.webkitSpeechRecognition
    if (R && !browser.phone && browser.name !== 'Safari') { // Safari's own recognition can stop the recording
      try {
        const sr = new R(); sr.lang = 'en-US'; sr.continuous = true; sr.interimResults = false
        r.words = ''
        sr.onresult = (e) => { let t = ''; for (let i = 0; i < e.results.length; i++) if (e.results[i].isFinal) t += ' ' + e.results[i][0].transcript; r.words = t.trim() }
        sr.onerror = () => {}
        sr.start(); r.sr = sr
      } catch { r.sr = null }
    }
    setPhase('speak'); setProgress(0)
  }

  async function finishSpeaking(r) {
    if (r.finishing || r.cancelled) return
    r.finishing = true
    clearInterval(r.timer)
    setPhase('working'); setLevel(-120)
    const blob = await new Promise((res) => {
      if (!r.rec || r.rec.state === 'inactive') return res(null)
      r.rec.onstop = () => res(new Blob(r.chunks, r.chunks[0]?.type || r.rec.mimeType ? { type: r.chunks[0]?.type || r.rec.mimeType } : undefined))
      r.rec.stop()
    })
    const deviceWords = await new Promise((res) => {
      if (!r.sr) return res(null)
      let done = false
      const fin = () => { if (!done) { done = true; res(r.words || '') } }
      r.sr.onend = fin
      try { r.sr.stop() } catch { fin() }
      setTimeout(fin, 1500)
    })
    if (r.cancelled) return
    const quiet = quietSummary(r.quiet)
    const speech = speechSummary(r.speech, quiet.noise, FRAME_MS, quiet.hfNoise)
    // The words, written down the way the activities do it: our speech service where it is available
    // (no extra context, so it can't guess the sentence), otherwise the browser's own recognition.
    let heard = null, transcriber = 'none', note = ''
    if (speech.speechSecs >= 1 && !quiet.dead) {
      if (service && blob) {
        const t = await transcribeClip(blob, '')
        if (!t.code) { heard = t.text; transcriber = 'service' }
        else note = t.code === 'voice_access' ? 'Our speech service comes with the Arena, so your browser\'s own recognition was tested.'
          : t.code === 'voice_limit' ? 'Today\'s voice time is used up, so your browser\'s own recognition was tested.' : ''
      }
      if (heard == null && deviceWords != null) { heard = deviceWords; transcriber = 'device' }
    }
    if (r.cancelled) return
    const accuracy = heard == null ? null : wordAccuracy(sentence, heard)
    const p = getMicPrefs()
    const out = judge({ quiet, speech, accuracy, transcriber: heard == null && !service && deviceWords == null ? 'none' : transcriber, device: { label: r.label }, settings: r.settings, browser, prefs: p })
    if (Object.keys(out.auto).length) setPrefs(setMicPrefs(out.auto))
    const url = blob ? URL.createObjectURL(blob) : null
    setResult({ ...out, heard, transcriber, note, url, label: r.label, sampleRate: r.settings.sampleRate })
    saveMicResult({ level: out.level, label: r.label, accuracy })
    stopRun()
    setPhase('result')
  }

  useEffect(() => () => { if (result?.url) URL.revokeObjectURL(result.url) }, [result])

  const problems = browserProblems(browser, { service })
  const hard = problems.some((p) => p.hard)
  const clean = prefs.clean == null ? browser.phone : prefs.clean
  const meter = Math.max(0, Math.min(1, (level + 70) / 60))
  const go = () => { if (result?.level === 'poor') saveMicResult({ level: result.level, label: result.label, accepted: true }); onContinue ? onContinue() : close() }

  return createPortal(
    <div className="mic-check-back" onMouseDown={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className="mic-check card" role="dialog" aria-modal="true" aria-labelledby="mic-check-title" tabIndex={-1} ref={dialog}>
        <div className="mic-check-head">
          <div>
            <span className="eyebrow">About 20 seconds</span>
            <h3 id="mic-check-title">Microphone test</h3>
          </div>
          <button type="button" className="btn btn-sm" onClick={close} aria-label="Close the microphone test">Close</button>
        </div>

        {phase === 'intro' && (
          <div className="stack" style={{ gap: '.8rem' }}>
            <p style={{ margin: 0 }}>{first ? 'Before your first spoken turn, let\'s make sure your words come through clearly, so no message is wasted on a misheard turn.' : 'Check that your microphone, browser and room give clear, accurately written words.'} You stay quiet for 3 seconds, then read one sentence aloud.</p>
            <p className="small mic-check-note" style={{ margin: 0 }}><strong>Please do not speak during the first 3 seconds.</strong> We first measure your room's background sound, and talking then spoils the result.</p>
            {problems.map((p, i) => <p key={i} className={'small mic-check-note' + (p.hard ? ' bad' : '')}>{p.text}</p>)}
            {blocked && <p className="small mic-check-note bad"><strong>Microphone access is blocked for this site.</strong> {permissionHelp(browser)}</p>}
            <Settings browser={browser} devices={devices} prefs={prefs} clean={clean} onChange={change} />
            <p className="small muted" style={{ margin: 0 }}>The test is free: it uses no messages and no Arena tokens.{service ? ' The test sentence is written down by our speech service, which counts about 8 seconds towards your daily voice time.' : ''} Nothing is saved.</p>
            <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={start} disabled={hard}>Start the test</button>
              {onContinue && <button type="button" className="btn" onClick={() => { skipMicCheck(); onContinue() }}>Skip for now</button>}
            </div>
          </div>
        )}

        {(phase === 'quiet' || phase === 'speak') && (
          <div className="stack" style={{ gap: '.8rem' }}>
            {phase === 'quiet'
              ? <><p className="mic-check-hush" role="alert">Do not speak yet</p><strong>Step 1 of 2: stay quiet for 3 seconds</strong><p className="small muted" style={{ margin: 0 }}>We are listening to your room's background sound. If you talk now, your voice is counted as background noise and the result will be wrong. We will tell you when to speak.</p></>
              : <><p className="mic-check-go">Now speak</p><strong>Step 2 of 2: read this aloud, in your normal voice</strong><p className="mic-check-sentence">"{sentence}"</p><p className="small muted" style={{ margin: 0 }}>Speak as you would in a meeting, at your usual distance from the microphone. The test ends by itself when you stop.</p></>}
            <div className="rec-level mic-check-meter" aria-hidden="true"><span style={{ width: Math.round(meter * 100) + '%', background: level > -3 ? 'var(--bad)' : 'var(--good)' }} /></div>
            <div className="mic-check-progress" aria-hidden="true"><span style={{ width: Math.round(progress * 100) + '%' }} /></div>
            <div className="row" style={{ gap: '.6rem' }}>
              {phase === 'speak' && <button type="button" className="btn btn-primary btn-sm" onClick={() => run.current && finishSpeaking(run.current)}>I have finished</button>}
              <button type="button" className="btn btn-sm" onClick={() => { stopRun(); setPhase('intro') }}>Cancel</button>
            </div>
          </div>
        )}

        {phase === 'working' && <p className="muted coach-thinking">Checking your microphone{service ? ' and the written words' : ''}…</p>}

        {phase === 'error' && err && (
          <div className="stack" style={{ gap: '.8rem' }}>
            <div className="mic-check-verdict poor"><strong>{err.title}</strong><p className="small" style={{ margin: 0 }}>{err.fix}</p></div>
            <Settings browser={browser} devices={devices} prefs={prefs} clean={clean} onChange={change} />
            <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={start}>Test again</button>
              <button type="button" className="btn" onClick={close}>Type instead</button>
            </div>
          </div>
        )}

        {phase === 'result' && result && (
          <div className="stack" style={{ gap: '.8rem' }}>
            <div className={'mic-check-verdict ' + result.level} role="status">
              <strong>{HEAD[result.level][0]}</strong>
              <p className="small" style={{ margin: 0 }}>{HEAD[result.level][1]}</p>
            </div>
            <ul className="mic-check-list">
              {result.checks.map((c) => (
                <li key={c.key}>
                  <span className="mic-check-mark" style={{ color: STATUS[c.status][1], borderColor: STATUS[c.status][1] }} aria-label={c.status}>{STATUS[c.status][0]}</span>
                  <span><strong>{c.label}:</strong> {c.value}{c.note ? <span className="small muted"> · {c.note}</span> : null}</span>
                </li>
              ))}
            </ul>
            {result.heard != null && (result.heard || result.transcriber === 'service') && (
              <div className="small mic-check-heard">
                <span className="eyebrow">What was written down</span>
                <p style={{ margin: 0 }}>{result.heard ? `"${result.heard}"` : <em>Nothing was written down.</em>}</p>
              </div>
            )}
            {result.note && <p className="small muted" style={{ margin: 0 }}>{result.note}</p>}
            {result.tips.length > 0 && (
              <div>
                <span className="eyebrow">{result.level === 'good' ? 'Good to know' : 'What to do'}</span>
                <ol className="mic-check-tips">{result.tips.map((t) => <li key={t}>{t}</li>)}</ol>
              </div>
            )}
            {result.url && <div className="voice-audio"><span className="eyebrow">Hear how you sound</span><audio controls src={result.url} /></div>}
            <Settings browser={browser} devices={devices} prefs={prefs} clean={clean} onChange={change} />
            <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
              {result.level !== 'poor' && <button type="button" className="btn btn-primary" onClick={go}>{onContinue ? 'Continue with voice' : 'Done'}</button>}
              <button type="button" className={'btn' + (result.level === 'poor' ? ' btn-primary' : '')} onClick={start}>Test again</button>
              {result.level === 'poor' && <button type="button" className="btn" onClick={close}>Type instead</button>}
              {result.level === 'poor' && onContinue && <button type="button" className="linklike small" onClick={go}>Use voice anyway</button>}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

// Which microphone, noise reduction and the level boost: changing any of them sends the learner back to
// the start, so the new setting is tested.
function Settings({ browser, devices, prefs, clean, onChange }) {
  const current = prefs.deviceId && devices.some((d) => d.deviceId === prefs.deviceId) ? prefs.deviceId : ''
  return (
    <div className="mic-check-settings">
      {browser.pickDevice && devices.length > 1 && (
        <label className="field" style={{ margin: 0 }}>
          <span className="small" style={{ fontWeight: 600 }}>Microphone</span>
          <select value={current} onChange={(e) => { const d = devices.find((x) => x.deviceId === e.target.value); onChange({ deviceId: e.target.value, label: d?.label || '', gain: 1, clean: null }) }}>
            <option value="">Browser default{!current && prefs.label ? ` (${prefs.label})` : ''}</option>
            {devices.filter((d) => d.deviceId !== 'default').map((d, i) => <option key={d.deviceId} value={d.deviceId}>{d.label || `Microphone ${i + 1}`}</option>)}
          </select>
        </label>
      )}
      {browser.pickDevice && devices.length <= 1 && (
        <p className="small muted" style={{ margin: 0 }}>
          {devices[0]?.label
            ? <>Microphone: <strong>{devices[0].label.replace(/^(Default|Standard) - /, '')}</strong>. It is the only one your computer offers the browser right now.</>
            : 'Your computer is not offering the browser a microphone yet. Start the test and allow the microphone, or check that one is connected and switched on.'}
        </p>
      )}
      <label className="row small" style={{ gap: '.45rem', alignItems: 'center' }}>
        <input type="checkbox" checked={clean} onChange={(e) => onChange({ clean: e.target.checked })} />
        <span>Noise reduction and automatic level{browser.phone ? ' (recommended on phones)' : ' (helps in noisy rooms)'}</span>
      </label>
      {prefs.gain > 1 && (
        <p className="small muted" style={{ margin: 0 }}>Level boost for a quiet microphone: ×{prefs.gain} (up to ×{MAX_GAIN}). <button type="button" className="linklike small" onClick={() => onChange({ gain: 1 })}>Remove the boost</button></p>
      )}
    </div>
  )
}
