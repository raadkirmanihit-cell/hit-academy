import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../App.jsx'
import { moduleState } from '../platform/progress.js'
import { useMentor, noteError, errorText } from '../coach/Coach.jsx'
import { useCoachPlan, usedSayCheck, TopUpCard } from '../coach/plan.jsx'
import { SAY_FREE_CHECKS, TOPUP_MESSAGES, TOPUP_PRICE } from '../content/pricing.js'
import { isLive } from '../platform/backend.js'
import { startCapture, analyse, readings, wordTimes } from './speechMetrics.js'
import { isPhoneOrTablet, isAppleWebKit } from './audioShared.js'
import { speakable, sttReady, transcribeClip } from '../coach/voice.js'
import { MicTestButton, useMicGate } from './MicCheck.jsx'

const MAX_SEC = 45
const VERDICT = { 'Assertive': 'var(--b-assertive)', 'Mostly assertive': 'var(--b-assertive)', 'Passive': 'var(--b-passive)', 'Aggressive': 'var(--b-aggressive)', 'Manipulative': 'var(--b-manipulative)' }

// Say-it-out-loud practice: the browser measures delivery (pace, pauses, pitch at phrase ends,
// hedges); the AI coach judges the wording from the transcript (one coach message per check).
// The most natural-sounding English voice the device offers. Neural/"natural" voices (Edge, Chrome,
// Safari's enhanced voices) sound far less mechanical than the basic system ones.
const NATURAL = /natural|neural|online|enhanced|premium|siri|google us english|aria|jenny|guy|andrew|ava|emma|brian|christopher|samantha|alex|allison|evan|nathan|zoe/i
function bestVoice(voices) {
  const en = voices.filter((x) => /^en/i.test(x.lang))
  const score = (x) => (NATURAL.test(x.name) ? 4 : 0) + (/^en[-_]US/i.test(x.lang) ? 2 : 0) + (/natural|neural|online/i.test(x.name) ? 2 : 0) + (x.localService ? 0 : 1)
  return en.sort((a, b) => score(b) - score(a))[0] || null
}
if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.getVoices() // starts loading the voice list early

export default function SayItAloud({ b, module }) {
  const { progress, saveActivity } = useApp()
  const saved = moduleState(progress, module.id).activities[b.id]
  const [phase, setPhase] = useState(saved?.metrics ? 'done' : 'idle') // idle | recording | working | done
  const [level, setLevel] = useState(0)
  const [secs, setSecs] = useState(0)
  const [text, setText] = useState(saved?.transcript || '')
  const [frames, setFrames] = useState(null)
  const [metrics, setMetrics] = useState(saved?.metrics || null)
  const [audioUrl, setAudioUrl] = useState(null)
  const [err, setErr] = useState('')
  const [fb, setFb] = useState(saved?.feedback || null)
  const [asking, setAsking] = useState(false)
  const cap = useRef(null), tick = useRef(null)
  const { ready, mentor } = useMentor()
  const sample = mentor // truthy when HIT Mentor can answer here
  // AI feedback: SAY_FREE_CHECKS included checks per exercise, then 1 token each (never HIT Mentor messages).
  const { plan } = useCoachPlan()
  const sayKey = `${module.id}:${b.id}`
  const counted = isLive && plan && !plan.preview && plan.sayChecks
  const freeLeft = counted ? Math.max(0, (plan.sayFree ?? SAY_FREE_CHECKS) - (plan.sayChecks[sayKey] || 0)) : SAY_FREE_CHECKS
  const tokensLeft = counted && Number.isFinite(plan.arenaLeft) ? plan.arenaLeft : 0
  const needsTokens = !!counted && freeLeft === 0 && tokensLeft <= 0
  const [showPack, setShowPack] = useState(false)
  // Arena owners who run out of included checks are first offered an extra pack, so their Arena tokens stay
  // for role-plays; they can still choose to use an Arena token (remembered for this visit).
  const [useArena, setUseArena] = useState(false)
  const pushPack = !!counted && freeLeft === 0 && tokensLeft > 0 && !!plan.arenaAccess && !(plan.topups > 0) && (!useArena || showPack)
  const canRecord = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== 'undefined'
  const [gate, micCheck] = useMicGate()
  // On the course website the recording is written down by our speech service (far more accurate than the
  // browser's own recognition, and it works in Firefox too). It counts towards the daily voice time only.
  const [service, setService] = useState(false)
  useEffect(() => { let on = true; sttReady().then((ok) => on && setService(ok)).catch(() => {}); return () => { on = false } }, [])

  useEffect(() => () => { clearInterval(tick.current); cap.current?.stop().catch(() => {}) }, [])
  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl) }, [audioUrl])

  async function record() {
    setErr(''); setFb(null); setText(''); setMetrics(null); setFrames(null); setAudioUrl(null)
    try {
      cap.current = await startCapture({ onLevel: setLevel, onWords: setText, bits: 48000, recognise: !(service && (isPhoneOrTablet() || isAppleWebKit())) }) // with our service, no second use of the microphone where it can break the recording
    } catch {
      setErr('The microphone could not be opened. Please allow microphone access in your browser, or type your line below instead.')
      return
    }
    setPhase('recording'); setSecs(0)
    const t0 = Date.now()
    tick.current = setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000)
      setSecs(s)
      if (s >= MAX_SEC) stop()
    }, 250)
  }

  async function stop() {
    clearInterval(tick.current)
    const c = cap.current; cap.current = null
    if (!c) return
    setPhase('working'); setLevel(0)
    const r = await c.stop()
    let t = r.transcript || ''
    if (service && r.blob && r.frames?.some((f) => f.rms > 0.01)) {
      const w = await transcribeClip(r.blob, `${b.situation} ${b.task}`, { verbatim: true })
      if (!w.code && w.text) t = w.text
    }
    setText((old) => t || old)
    setFrames(r.frames)
    if (r.blob) setAudioUrl(URL.createObjectURL(r.blob))
    const m = analyse(r.frames, t)
    if (!m.ok) { setErr('We couldn\'t hear enough speech. Try again a little closer to the microphone, or run the microphone test below to find out why.'); setPhase(saved?.metrics ? 'done' : 'idle'); return }
    setMetrics(m); setPhase('done')
    saveActivity(module.id, b.id, { transcript: t, metrics: strip(m), done: true, at: new Date().toISOString() })
  }

  // When the learner corrects or types the transcript, pace and hedges are measured again.
  function editText(v) {
    setText(v)
    if (frames) { const m = analyse(frames, v); if (m.ok) setMetrics(m) }
  }
  function saveText() { saveActivity(module.id, b.id, { transcript: text, ...(metrics ? { metrics: strip(metrics) } : {}), done: true }) }

  async function getFeedback() {
    if (!sample || asking || !text.trim()) return
    setAsking(true); setErr('')
    try {
      // The server adds the exercise and HIT Mentor's rules (see coach/mentorInput.js).
      const r = await mentor('voice', { moduleId: module.id, blockId: b.id, transcript: text.trim(), metrics: metrics ? strip(metrics) : null }, { cache: false })
      usedSayCheck(sayKey)
      if (!r || typeof r !== 'object') throw Object.assign(new Error(), { code: 'invalid_json' })
      setFb(r)
      saveActivity(module.id, b.id, { transcript: text, feedback: r, done: true })
    } catch (e) {
      noteError(e)
      setErr(e?.code === 'invalid_json' ? 'The feedback could not be read. Please try again.' : errorText(e))
    } finally { setAsking(false) }
  }

  function playModel() {
    const s = window.speechSynthesis; if (!s) return
    s.cancel()
    const v = bestVoice(s.getVoices())
    // One sentence at a time, slightly slower: the engine then pauses and lets the pitch settle at
    // each full stop, which sounds calmer and more human than one long run.
    const parts = speakable(b.modelLine).match(/[^.?!]+[.?!]*/g) || [speakable(b.modelLine)]
    for (const part of parts) {
      const u = new SpeechSynthesisUtterance(part.trim())
      if (v) { u.voice = v; u.lang = v.lang }
      u.rate = 0.9
      u.pitch = 0.95
      s.speak(u)
    }
  }

  const reads = metrics ? readings(metrics, [text]) : []
  return (
    <section className="activity say-aloud">
      <div className="activity-head">
        <span className="activity-kind">Say it out loud · voice practice</span>
        <h3>{b.title}</h3>
      </div>
      <div className="dialogue" style={{ background: 'var(--surface-2)', border: 0 }}>
        <span className="eyebrow">The situation</span>
        <p>{b.situation}</p>
        <p style={{ fontWeight: 600 }}>{b.task}</p>
        {b.criteria && <ul className="small" style={{ margin: 0, paddingLeft: '1.1rem', color: 'var(--ink-2)' }}>{b.criteria.map((c) => <li key={c}>{c}</li>)}</ul>}
      </div>

      <div className="rec-box">
        {phase === 'recording' ? (
          <>
            <button className="rec-btn on" onClick={stop} aria-label="Stop recording"><span className="rec-square" /></button>
            <div className="stack" style={{ gap: '.35rem', flex: 1 }}>
              <strong>Recording… speak now <span className="tnum muted">{secs}s / {MAX_SEC}s</span></strong>
              <div className="rec-level" aria-hidden="true"><span style={{ width: Math.round(level * 100) + '%' }} /></div>
              <span className="small muted">Click stop when you have finished.</span>
            </div>
          </>
        ) : (
          <>
            <button className="rec-btn" onClick={() => gate(record)} disabled={!canRecord || phase === 'working'} aria-label={phase === 'done' ? 'Record again' : 'Start recording'}><span className="rec-dot" /></button>
            <div className="stack" style={{ gap: '.25rem', flex: 1 }}>
              <strong>{phase === 'working' ? 'Measuring your delivery…' : phase === 'done' ? 'Record again' : 'Press to record your answer'}</strong>
              <span className="small muted">{!canRecord ? 'Recording isn\'t available in this browser. Type your line below instead.' : service ? 'Your words are written down by our speech service. The recording is not saved.' : 'Your recording stays on this device. It is not uploaded or saved.'}</span>
            </div>
          </>
        )}
      </div>
      {canRecord && phase !== 'recording' && <p className="small muted" style={{ margin: 0 }}>Words not coming out right? <MicTestButton className="linklike small" label="Test your microphone" /></p>}
      {micCheck}
      {err && <p className="small coach-err" role="alert">{err}</p>}

      {metrics && (
        <div className="stack fade-in" style={{ gap: '.75rem' }}>
          <span className="eyebrow">Your delivery</span>
          <div className="metric-grid">
            {reads.map((r) => (
              <div key={r.k} className={'metric ' + r.tone}>
                <span className="small muted">{r.k}</span>
                <strong>{r.v}</strong>
                <span className="small">{r.t}</span>
              </div>
            ))}
          </div>
          {metrics.contour?.length > 8 && <Playback m={metrics} audioUrl={audioUrl} text={text} />}
          {audioUrl && !(metrics.contour?.length > 8) && <div className="voice-audio"><span className="eyebrow">Listen back</span><audio controls src={audioUrl} /></div>}
        </div>
      )}

      <div className="field">
        <label htmlFor={'say-' + b.id}>{metrics ? 'What you said (correct it if the browser misheard you)' : 'Or type what you would say'}</label>
        <textarea id={'say-' + b.id} rows={3} style={{ minHeight: 84 }} value={text} onChange={(e) => editText(e.target.value)} onBlur={saveText} placeholder="Your words appear here as you speak." disabled={phase === 'recording'} />
      </div>

      <div className="stack" style={{ gap: '.6rem' }}>
        {!ready ? null : !sample ? <p className="small muted">AI feedback on your wording works on the course website.</p>
          : needsTokens ? (
          <>
            <p className="small">You have used the {SAY_FREE_CHECKS} included AI checks for this exercise. Each extra check uses 1 token. Recording and the voice readings above stay free.</p>
            {showPack ? <TopUpCard onClose={() => setShowPack(false)} /> : <div><button className="btn btn-dark" onClick={() => setShowPack(true)}>Get more tokens</button></div>}
          </>
        ) : pushPack ? (
          <div className="card stack" style={{ gap: '.5rem' }}>
            <p className="small" style={{ margin: 0 }}><strong>You have used the {SAY_FREE_CHECKS} included AI checks for this exercise.</strong> Keep your Arena tokens for what they do best: live role-plays with a scored report, the practice that gets you ready for the real conversation. Get an extra pack of {TOPUP_MESSAGES} tokens for these checks instead. Any you don't use here work in the Arena too.</p>
            {showPack ? <TopUpCard onClose={() => setShowPack(false)} /> : (
              <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <button className="btn btn-primary" onClick={() => setShowPack(true)}>Get {TOPUP_MESSAGES} extra tokens · €{TOPUP_PRICE}</button>
                <button className="linklike small" onClick={() => setUseArena(true)}>Use 1 of my Arena tokens instead ({tokensLeft} left)</button>
              </div>
            )}
          </div>
        ) : (
          <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
            <button className="btn btn-dark" disabled={!text.trim() || asking || phase === 'recording'} onClick={getFeedback}>{asking ? 'Listening to your words…' : `${fb ? 'Check my new wording' : 'Get AI feedback on my wording'}${counted && freeLeft === 0 ? ' (1 token)' : ''}`}</button>
            {counted && <span className="small muted">{freeLeft > 0 ? `${freeLeft} of ${SAY_FREE_CHECKS} included checks left for this exercise` : `Uses 1 token · ${tokensLeft} left`}</span>}
          </div>
        )}
        {ready && sample && counted && !needsTokens && !pushPack && freeLeft === 0 && plan.arenaAccess && !(plan.topups > 0) && (
          <p className="small muted" style={{ margin: 0 }}>This check comes out of your Arena tokens, so each one leaves one less for role-plays. <button className="linklike" onClick={() => { setUseArena(false); setShowPack(true) }}>Get extra tokens instead</button></p>
        )}
      </div>

      {fb && (
        <div className="spar-report fade-in" style={{ borderTopColor: VERDICT[fb.verdict] || 'var(--orange)' }}>
          <span className="eyebrow">AI feedback on your wording</span>
          <h4><span style={{ color: VERDICT[fb.verdict] }}>{fb.verdict}</span>{fb.summary ? `: ${fb.summary}` : ''}</h4>
          {Array.isArray(fb.strengths) && fb.strengths.length > 0 && <><h5>What works</h5><ul>{fb.strengths.map((s, i) => <li key={i}>{String(s)}</li>)}</ul></>}
          {Array.isArray(fb.improve) && fb.improve.length > 0 && <><h5>Try this</h5><ul>{fb.improve.map((s, i) => <li key={i}>{s.tip}{s.say && <><br /><strong>"{String(s.say).replace(/^"|"$/g, '')}"</strong></>}</li>)}</ul></>}
          {fb.betterLine && <><h5>Your line, made fully assertive</h5><p className="quote-block" style={{ margin: 0 }}>"{String(fb.betterLine).replace(/^"|"$/g, '')}"</p></>}
          {fb.delivery && <p className="small muted">{fb.delivery}</p>}
        </div>
      )}

      {(metrics || fb) && (
        <div className="expert-line">
          <span className="eyebrow">Compare with the model answer</span>
          <p>"{b.modelLine}"</p>
          {b.modelAudio
            ? <div className="voice-audio"><span className="eyebrow">Listen to the example</span><audio controls preload="metadata" src={b.modelAudio} /></div>
            : typeof window !== 'undefined' && window.speechSynthesis && <button className="btn btn-sm" style={{ justifySelf: 'start' }} onClick={playModel}>Hear it read aloud</button>}
          {b.modelNote && <p className="small muted">{b.modelNote}</p>}
        </div>
      )}
    </section>
  )
}

// Saved copy without the pitch contour (keeps the saved progress small).
const strip = ({ contour, ...m }) => m

// Listen back with a trail: while the recording plays, the pitch line fills in up to the playhead,
// a dot rides on the line, and the word being spoken is highlighted (word timings are estimated).
function Playback({ m, audioUrl, text }) {
  const audio = useRef(null)
  const [t, setT] = useState(null) // seconds since the first word, while playing
  const words = useMemo(() => wordTimes(text, m.speech), [text, m.speech])
  useEffect(() => {
    const a = audio.current; if (!a) return
    let raf = 0
    const tick = () => { setT(a.currentTime - (m.offset || 0)); raf = requestAnimationFrame(tick) }
    const play = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick) }
    const stop = () => { cancelAnimationFrame(raf); setT(a.ended ? null : a.currentTime - (m.offset || 0)) }
    const seek = () => setT(a.currentTime - (m.offset || 0))
    a.addEventListener('play', play); a.addEventListener('pause', stop); a.addEventListener('ended', stop); a.addEventListener('seeked', seek)
    return () => { cancelAnimationFrame(raf); a.removeEventListener('play', play); a.removeEventListener('pause', stop); a.removeEventListener('ended', stop); a.removeEventListener('seeked', seek) }
  }, [audioUrl, m.offset])
  const cur = t == null ? -1 : words.findIndex((w) => t >= w.s && t < w.e)
  return (
    <div className="stack" style={{ gap: '.6rem' }}>
      <Contour m={m} playT={t} word={cur >= 0 ? words[cur].w : null} />
      {audioUrl && (
        <div className="voice-audio">
          <span className="eyebrow">Listen back and follow your voice</span>
          <audio ref={audio} controls src={audioUrl} />
          <a className="btn btn-sm" style={{ justifySelf: 'start' }} href={audioUrl} download="my-voice-practice.webm">Download my recording</a>
        </div>
      )}
      {audioUrl && words.length > 0 && (
        <p className="word-trail" aria-hidden="true">
          {words.map((w, i) => <span key={i} className={i === cur ? 'on' : t != null && w.e <= t ? 'done' : ''}>{w.w} </span>)}
        </p>
      )}
    </div>
  )
}

// The pitch line of the recording, in semitones around the speaker's typical pitch, with the
// sentence endings the app judged marked as down, level or up.
const MARK = { down: ['↘', 'var(--good)'], level: ['→', 'var(--muted)'], up: ['↗', 'var(--orange-ink)'] }
function Contour({ m, playT = null, word = null }) {
  const pts = m.contour
  const T = Math.max(pts[pts.length - 1][0], ...(m.endMarks || []).map((e) => e.t)) || 1
  const R = Math.max(6, ...pts.map((p) => Math.abs(p[1]))) + 1
  const W = 600, H = 110, y = (st) => H / 2 - (st / R) * (H / 2 - 8)
  const d = pts.map(([t, st], i) => `${i && t - pts[i - 1][0] < 0.15 && Math.abs(st - pts[i - 1][1]) < 4 ? 'L' : 'M'}${(t / T * W).toFixed(1)},${y(st).toFixed(1)}`).join(' ')
  const playing = playT != null && playT >= 0 && playT <= T + 0.2
  const px = playing ? Math.min(1, playT / T) : 0
  // The dot sits on the line at the playhead (the nearest pitch reading, if the voice is sounding).
  let dot = null
  if (playing) {
    let best = null
    for (const p of pts) if (Math.abs(p[0] - playT) < (best ? Math.abs(best[0] - playT) : 0.12)) best = p
    if (best) dot = { x: (best[0] / T) * 100, y: (y(best[1]) / H) * 100 }
  }
  const clip = useMemo(() => 'clip' + Math.random().toString(36).slice(2, 8), [])
  return (
    <figure className="figure" style={{ margin: 0 }}>
      <div className="contour"><div className="contour-in">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Pitch of your voice over time, with sentence endings marked">
          <defs><clipPath id={clip}><rect x="0" y="0" width={playing ? px * W : W} height={H} /></clipPath></defs>
          <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--line)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
          {playing && <path d={d} fill="none" stroke="var(--line)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
          <path d={d} fill="none" stroke="var(--orange)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" clipPath={`url(#${clip})`} />
          {playing && <line x1={px * W} x2={px * W} y1="0" y2={H} stroke="var(--navy-2, #33406a)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
        </svg>
        {dot && <span className="contour-dot" style={{ left: dot.x + '%', top: dot.y + '%' }} />}
        {playing && word && <span className="contour-word" style={{ left: `${Math.min(88, Math.max(6, px * 100))}%` }}>{word}</span>}
        {(m.endMarks || []).map((e, i) => (
          <span key={i} className="contour-mark" style={{ left: `${Math.min(97, (e.t / T) * 100)}%`, color: MARK[e.dir][1] }} title={`Ending: ${e.dir} (finished ${e.d > 0 ? '+' : ''}${e.d} semitones from your typical pitch${e.creak ? ', then a creaky drop' : ''})`}>{MARK[e.dir][0]}</span>
        ))}
      </div></div>
      <figcaption>Your pitch over time (higher line = higher voice; the dashed line is your typical pitch). Arrows mark the sentence endings the app judged: ↘ down, → level, ↗ up. Press play to follow your voice along the line; word positions are estimated.</figcaption>
    </figure>
  )
}
