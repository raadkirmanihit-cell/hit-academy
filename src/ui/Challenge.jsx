import { useEffect, useRef, useState } from 'react'
import { useApp } from '../App.jsx'
import { backend } from '../platform/backend.js'
import { scenarioById } from '../coach/scenarios.js'
import { useVoice, resetVoiceTicket, PAUSE_LABEL } from '../coach/voice.js'
import { SparLine, Report, ReportProgress, BriefCards } from '../coach/Coach.jsx'
import MicCheck from '../activities/MicCheck.jsx'
import { isEcho } from '../coach/echo.js'
import { SAFETY_TOKEN } from '../coach/safety.js'
import { CHALLENGE } from '../content/challenge.js'
import { BUNDLE_PRICE, euro } from '../content/pricing.js'
import { GuaranteeBadge } from './Guarantee.jsx'
import { Icon } from './icons.jsx'

// The scholarship challenge (#/challenge/<token>), opened from the email the main website sends
// (Raad, 27-28 December 2026). One spoken role-play with Alex, at most CHALLENGE.limit replies; half the
// score is a scholarship on the complete course. No pass or fail here. Server side: api/_challenge.js.

const KEY = 'hit.scholarship' // kept while they sign up or sign in, then used at checkout
export function keepScholarship(s) { try { window.localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private mode */ } }
export function readScholarship() {
  try {
    const s = JSON.parse(window.localStorage.getItem(KEY) || 'null')
    return s && s.pct > 0 && new Date(s.expiresAt) > new Date() ? s : null
  } catch { return null }
}
export function dropScholarship() { try { window.localStorage.removeItem(KEY) } catch { /* private mode */ } }

const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const priceAfter = (pct) => Math.round(BUNDLE_PRICE * (100 - pct)) / 100
const WAIT_MS = 60000
const CHECK_MS = 3000 // how long a reply shows with "Fix it" before it sends itself (0 = off)

async function call(token, body) {
  let r
  try {
    r = await fetch('/api/practice', { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ch.${token}` }, ...(body ? { body: JSON.stringify(body) } : {}) })
  } catch { throw Object.assign(new Error('Connection problem. Please check your internet and try again.'), { code: 'network' }) }
  if (!r.ok) {
    const d = await r.json().catch(() => ({}))
    throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), { code: d.code || 'server' })
  }
  return r
}

export function ChallengePage({ token }) {
  // The role-play and voice services use the emailed link instead of a login while this page is open.
  useState(() => { backend.setChallengeAuth(token); resetVoiceTicket() })
  useEffect(() => () => { backend.setChallengeAuth(null); resetVoiceTicket() }, [])
  const [state, setState] = useState({ loading: true })
  useEffect(() => {
    let on = true
    call(token).then((r) => r.json().catch(() => { throw new Error('The challenge could not be loaded. Please try again in a moment.') })).then((d) => on && setState(d), (e) => on && setState({ error: e.message }))
    return () => { on = false }
  }, [token])
  return (
    <div className="offer-page home-premium">
      <section className="section"><div className="wrap" style={{ maxWidth: 860 }}>
        {state.loading ? <div aria-busy="true"><span className="boot-dot" /></div>
          : state.error ? <div className="card stack" style={{ padding: '2rem' }}><span className="eyebrow">Scholarship challenge</span><h2>This link doesn't work</h2><p className="muted">{state.error}</p><p className="small muted">Questions? Email us at info@humaninteractionstranslated.com.</p></div>
          : <Challenge token={token} start={state} />}
      </div></section>
    </div>
  )
}

function Challenge({ token, start }) {
  const sc = scenarioById(CHALLENGE.scenarioId)
  const [turns, setTurns] = useState(start.turns?.length ? start.turns : null)
  const [result, setResult] = useState(start.result)
  const [phase, setPhase] = useState(start.scored ? 'done' : 'intro') // intro | mic | talk | done
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState('')
  const [ended, setEnded] = useState(false)
  const [scoring, setScoring] = useState(false)
  const [err, setErr] = useState('')
  const [paused, setPaused] = useState(false)
  // The clock: the server's end time, moved onto this device's clock (the server checks it too).
  const [endAt, setEndAt] = useState(start.endsAt ? Date.now() + (start.endsAt - (start.now || Date.now())) : null)
  const [nowT, setNowT] = useState(Date.now())
  const secsLeft = endAt ? Math.max(0, Math.ceil((endAt - nowT) / 1000)) : null
  const [hint, setHint] = useState('')
  // Before a reply is sent it shows for a moment with "Fix it", in case it was written down wrongly
  // (Raad 28 Dec). Challenge only. Fixing keeps the voice measurements of what was really said, so an
  // edited reply can't improve "How you sounded". To remove: set CHECK_MS to 0.
  const [check, setCheck] = useState(null) // { text, d, editing }
  const checkTimer = useRef(0)
  // Live words while speaking: desktop Chrome and Edge use the browser's own recogniser (free, as in the
  // course Arena); phones and Safari stream to the speech service's live transcription (live: true, see
  // liveWords.js). If that fails, the words show after the pause, as before.
  const [liveText, setLiveText] = useState('')
  const [quiet, setQuiet] = useState(0)
  const voice = useVoice({ alt: true, natural: { voices: sc.counterpart.voices, style: sc.counterpart.style } })
  // "I've finished speaking" is only a backup for when background noise hides the pause: it shows once
  // speech has been heard and the reply hasn't sent itself 8 seconds later (Raad 28 Dec: "Send now"
  // showed while nothing was written).
  const [backup, setBackup] = useState(false)
  useEffect(() => {
    if (!voice.hearing) { setBackup(false); return }
    const id = setTimeout(() => setBackup(true), 8000)
    return () => clearTimeout(id)
  }, [voice.hearing])
  const turnsRef = useRef(turns); turnsRef.current = turns
  const endedRef = useRef(false); endedRef.current = ended
  const sending = useRef(false)
  const endRef = useRef(null)
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }) }, [turns, live])
  const mine = (turns || []).filter((t) => t.role === 'user').length
  const left = CHALLENGE.limit - mine

  function context() {
    const said = (turnsRef.current || []).filter((t) => t.role === 'assistant').slice(-2).map((t) => t.content).join(' ')
    const facts = (sc.background || []).flatMap((b) => b.items).join(' ')
    return `${sc.title}. ${sc.brief} ${facts} ${sc.counterpart.name} (${sc.counterpart.role}) just said: ${said}`.slice(-1400)
  }
  const latest = useRef({})
  function listenNext(keepHint = false) {
    if (endedRef.current) return
    if (!keepHint) setHint('')
    setQuiet(0); setPaused(false)
    // After a minute of silence (or nothing understood) listening stops. Nothing is sent or charged, and
    // the visitor gets a clear way back in (Raad 28 Dec: there was no microphone to tap in hands-free).
    setLiveText('')
    voice.listen(setLiveText, (t, d) => { setLiveText(''); latest.current.heard(t, d) }, () => { setHint(''); setPaused(true) }, { auto: true, measure: true, verbatim: true, live: true, onQuiet: setQuiet, context: context(), nothingMs: WAIT_MS })
  }
  function heard(t, d) {
    const last = [...(turnsRef.current || [])].reverse().find((x) => x.role === 'assistant')?.content || ''
    if (isEcho(t, last)) { setHint(`That sounded like ${sc.counterpart.name}'s own line coming back through your speakers, so it wasn't sent. Please say your reply again.`); setTimeout(() => latest.current.listenNext(true), 50); return }
    if (!CHECK_MS) return send(t, d)
    setCheck({ text: t, d, editing: false })
    clearTimeout(checkTimer.current)
    checkTimer.current = setTimeout(() => { setCheck(null); latest.current.send(t, d) }, CHECK_MS)
  }
  function fixIt() { clearTimeout(checkTimer.current); setCheck((c) => c && { ...c, editing: true }) }
  function sendFixed() {
    const c = check; if (!c || !c.text.trim()) return
    setCheck(null); send(c.text, c.d)
  }
  useEffect(() => () => clearTimeout(checkTimer.current), [])
  latest.current = { heard, listenNext, send: (t, d) => send(t, d) }
  const afterSpeech = () => latest.current.listenNext()

  function begin() {
    setPhase('talk')
    voice.setVoiceOn(true)
    const now = turns || [{ role: 'assistant', content: sc.opening }]
    setTurns(now)
    const last = now[now.length - 1]
    if (last.role === 'assistant') voice.speak(last.content, afterSpeech)
    else listenNext()
  }

  async function send(msg, delivery) {
    msg = String(msg || '').trim()
    if (!msg || sending.current || endedRef.current) return
    sending.current = true
    voice.cancelListen(); setErr(''); setHint('')
    const past = turnsRef.current || []
    const me = { role: 'user', content: msg, ...(delivery?.voice ? { delivery: { voice: delivery.voice } } : {}) }
    setTurns([...past, me]); setBusy(true); setLive('')
    const sp = voice.naturalReady ? voice.speakStream(afterSpeech) : null
    try {
      const r = await call(token, { action: 'turn', message: msg, delivery: delivery?.secs ? { secs: delivery.secs, ...(delivery.voice ? { voice: delivery.voice } : {}) } : undefined })
      const reader = r.body.getReader(), dec = new TextDecoder()
      let text = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        text += dec.decode(value, { stream: true })
        const t = text.replace('[END]', '')
        setLive(t)
        const head = t.trimStart().slice(0, SAFETY_TOKEN.length)
        if (sp && head.length && !SAFETY_TOKEN.startsWith(head)) sp.push(t)
      }
      if (text.trimStart().startsWith(SAFETY_TOKEN)) {
        sp?.cancel(); voice.stopSpeaking()
        setTurns([...past, me, { role: 'safety', content: text.trimStart().slice(SAFETY_TOKEN.length).trim() }])
        return
      }
      const reply = text.replace('[END]', '').trim()
      const done = text.includes('[END]') || past.filter((t) => t.role === 'user').length + 1 >= CHALLENGE.limit
      setTurns([...past, me, { role: 'assistant', content: reply }])
      setEndAt((x) => x || Date.now() + CHALLENGE.minutes * 60000)
      if (done) { setEnded(true); endedRef.current = true }
      if (sp) { sp.push(reply); sp.done() } else voice.speak(reply, done ? undefined : afterSpeech)
    } catch (e) {
      sp?.cancel()
      if (e.code === 'limit' || e.code === 'finished') { setEnded(true); endedRef.current = true }
      if (e.code === 'time') { setTurns(past); latest.current.timeIsUp(); return }
      setErr(e.message); setTurns(past)
      if (e.code === 'echo') setTimeout(() => latest.current.listenNext(true), 50)
    } finally { sending.current = false; setBusy(false); setLive('') }
  }

  async function getScore() {
    voice.stopSpeaking(); voice.cancelListen()
    setEnded(true); endedRef.current = true; setScoring(true); setErr('')
    try {
      const d = await (await call(token, { action: 'score' })).json()
      setResult(d.result); setPhase('done')
    } catch (e) { setErr(e.message) } finally { setScoring(false) }
  }

  // Time's up: 5 or more replies are scored, fewer end the try with no score.
  function timeIsUp() {
    if (phase === 'done' || scoring) return
    clearTimeout(checkTimer.current); setCheck(null)
    voice.stopSpeaking(); voice.cancelListen(); setPaused(false)
    setEnded(true); endedRef.current = true
    if ((turnsRef.current || []).filter((t) => t.role === 'user').length >= CHALLENGE.minReplies) getScore()
    else giveUp(true)
  }
  latest.current.timeIsUp = timeIsUp
  useEffect(() => {
    if (!endAt || phase === 'done') return
    const id = setInterval(() => setNowT(Date.now()), 1000)
    return () => clearInterval(id)
  }, [endAt, phase])
  const fired = useRef(false)
  useEffect(() => {
    if (secsLeft === 0 && !fired.current && phase !== 'done') { fired.current = true; timeIsUp() }
  }, [secsLeft, phase])

  async function giveUp(auto = false) {
    if (!auto && !window.confirm(`Forfeit the negotiation? This uses up your one try: you won't get a score or a scholarship, and you can't start again.`)) return
    voice.stopSpeaking(); voice.cancelListen()
    setEnded(true); endedRef.current = true; setErr('')
    try {
      const d = await (await call(token, { action: 'forfeit' })).json()
      setResult(d.result); setPhase('done')
    } catch (e) { setErr(e.message); setEnded(false); endedRef.current = false }
  }

  const hello = start.firstName ? `${start.firstName}, your` : 'Your'
  if (phase === 'done' && result) return <Result token={token} result={result} sc={sc} turns={turns || []} email={start.email} />
  return (
    <div className="card stack challenge" style={{ padding: '1.6rem' }}>
      {phase === 'mic' && <MicCheck first onClose={() => setPhase('intro')} onContinue={begin} />}
      <span className="eyebrow">Scholarship challenge</span>
      <h2>{hello} conversation with {sc.counterpart.name}</h2>
      <div className="spar-brief ch-premise">
        <img src="img/challenge/alex.webp" alt={`${sc.counterpart.name}, a frustrated colleague`} />
        <div>
          <p><strong>Your role:</strong> {sc.you}.</p>
          <p>{sc.brief}</p>
        </div>
      </div>
      {sc.background?.length > 0 && <BriefCards bg={sc.background} />}
      {phase === 'intro' && (
        <div className="stack" style={{ gap: '.8rem' }}>
          {/* Each rule once, in short lines (Raad 28 Dec: the brief has to be easy to take in). */}
          <h4 className="ch-sec">How it works</h4>
          <div className="ch-facts">
            <div><strong>{CHALLENGE.minutes} min</strong><span>from your first reply, in one go</span></div>
            <div><strong>{CHALLENGE.minReplies} to {CHALLENGE.limit}</strong><span>replies, spoken out loud</span></div>
            <div><strong>Up to {CHALLENGE.maxPercent}%</strong><span>scholarship = score × 0.5</span></div>
          </div>
          <ul className="ch-rules">
            <li>You talk to {sc.counterpart.name} like a phone call. {sc.counterpart.name} is played by our AI.</li>
            <li>The clock keeps running if you close the page.</li>
            <li>From reply {CHALLENGE.minReplies}, you can finish and get your score out of 100. Before that, you can only forfeit, which uses up your one try with no score. More replies give a fairer score.</li>
            <li>When time is up, you're scored if you have {CHALLENGE.minReplies} replies or more. With fewer, the try ends without a score.</li>
            <li>Your scholarship % = your score × 0.5, rounded up, with a maximum of {CHALLENGE.maxPercent}%. It is for the complete HIT Academy course only.</li>
            <li>You have one try, so find a quiet place and use headphones if you can.</li>
          </ul>
          {/* The Arena's do's and don'ts, in challenge terms (Raad, 28 Dec). */}
          <h4 className="ch-sec">Do's and don'ts</h4>
          <div className="dos-donts">
            <div className="dos">
              <h5><Icon.check /> Do</h5>
              <ul className="small">
                <li>Treat it like a real meeting with a colleague and stay in your role.</li>
                <li>Ask questions and listen to what {sc.counterpart.name} tells you.</li>
                <li>Say your full point in one go. Your reply is sent after a short pause.</li>
                <li>Answer at the pace of a real conversation. A short pause to think is fine.</li>
                <li>Aim to end with a clear plan: who does what, and by when.</li>
              </ul>
            </div>
            <div className="donts">
              <h5><Icon.close width="18" height="18" /> Don't</h5>
              <ul className="small">
                <li>Insult or swear at {sc.counterpart.name}: the meeting ends and you get no scholarship.</li>
                <li>Use strong swear words casually. One slip is forgiven; after that your score drops.</li>
                <li>Test the AI or say random things: each one uses up a reply and lowers your score.</li>
                <li>Read from notes or ask someone to help you. It is your own skills that count.</li>
              </ul>
            </div>
          </div>
          {!voice.canListen && <p className="small coach-err">This browser can't use the microphone here. Please open this link in Chrome, Edge or Safari on a computer or phone, and allow the microphone.</p>}
          <div><button className="btn btn-primary" disabled={!voice.canListen} onClick={() => setPhase('mic')}>{turns ? 'Test my microphone and carry on' : 'Test my microphone and start'}</button></div>
          <p className="small muted">First a quick microphone test, then {sc.counterpart.name} speaks first.</p>
        </div>
      )}
      {phase !== 'intro' && turns && (
        <>
          <div className="spar-log" aria-live="polite">
            {turns.map((t, i) => <SparLine key={i} t={t} sc={sc} />)}
            {busy && <SparLine t={{ role: 'assistant', content: live }} sc={sc} typing={!live} />}
            <div ref={endRef} />
          </div>
          {!ended && check ? (
            <div className="ch-check" role="status">
              {check.editing ? (
                <>
                  <label className="small" htmlFor="ch-fix">Correct what was written down, then send it. The microphone is off.</label>
                  <textarea id="ch-fix" rows={3} value={check.text} autoFocus onChange={(e) => setCheck({ ...check, text: e.target.value })} />
                  <div><button className="btn btn-primary btn-sm" onClick={sendFixed} disabled={!check.text.trim()}>Send</button></div>
                </>
              ) : (
                <>
                  <p className="small muted">We heard:</p>
                  <p className="ch-check-text">{check.text}</p>
                  <div className="row" style={{ gap: '.6rem', alignItems: 'center' }}>
                    <span className="small muted">Sending…</span>
                    <button className="btn btn-sm" onClick={fixIt}>Fix it</button>
                  </div>
                </>
              )}
            </div>
          ) : !ended && voice.listening && liveText ? (
            <div className="ch-check ch-live" role="status" aria-live="off">
              <p className="small muted">We can hear you:</p>
              <p className="ch-check-text">{liveText}</p>
              {quiet ? <p className="small muted">Sending in {quiet}… (keep talking to carry on)</p> : null}
            </div>
          ) : !ended && paused && !busy && !voice.listening && !voice.speaking && !voice.transcribing ? (
            <div className="ch-paused" role="status">
              <strong>Still there?</strong>
              <p className="small">We didn't hear anything, so we've paused. Your conversation is saved, but the {CHALLENGE.minutes}-minute clock keeps running. Carry on and {sc.counterpart.name} will be listening.</p>
              <div><button className="btn btn-primary" onClick={() => listenNext()}>Carry on</button></div>
            </div>
          ) : !ended && <p className="small hands-free-status" role="status">{voice.listening ? (quiet ? `Sending in ${quiet}… (keep talking to carry on)` : (hint ? hint + ' ' : '') + (voice.hearing ? `We can hear you. Your words appear once you pause for ${PAUSE_LABEL}, then your reply is sent.` : `Listening… speak now. Your words appear once you pause for ${PAUSE_LABEL}, then your reply is sent.`)) : voice.transcribing ? 'Writing down what you said…' : voice.speaking ? `${sc.counterpart.name} is speaking…` : busy ? `${sc.counterpart.name} is thinking…` : hint || 'Your turn.'}</p>}
          {!ended && secsLeft != null && <p className={'small ch-clock' + (secsLeft <= 120 ? ' low' : '')} role="timer">{Math.floor(secsLeft / 60)}:{String(secsLeft % 60).padStart(2, '0')} left{secsLeft <= 120 ? ': time to wrap up' : ''}</p>}
          {!ended && mine > 0 && <p className="small muted">{mine} of {CHALLENGE.limit} replies{left <= CHALLENGE.limit - CHALLENGE.warnAt ? <strong> · {left} {left === 1 ? 'reply' : 'replies'} left: time to wrap up</strong> : ''}</p>}
          {err && <p className="small coach-err" role="alert">{err}</p>}
          <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
            {!ended && !check && !paused && !busy && !voice.listening && !voice.speaking && !voice.transcribing && <button className="btn btn-sm" onClick={() => listenNext()}>Speak</button>}
            {!ended && voice.listening && backup && <button className="btn btn-sm" onClick={() => voice.endTurn()}>I've finished speaking</button>}
            {mine < CHALLENGE.minReplies && !ended
              ? <><button className="btn btn-sm ch-forfeit" onClick={() => giveUp()} disabled={busy}>Forfeit the negotiation</button>
                <span className="small muted">From reply {CHALLENGE.minReplies}, this becomes "Finish and get my score".</span></>
              : <button className="btn btn-dark" onClick={getScore} disabled={scoring || busy || mine < CHALLENGE.minReplies}>{scoring ? 'Working out your score…' : ended ? 'Get my score and scholarship' : 'Finish and get my score'}</button>}
          </div>
          {scoring && <ReportProgress steps={['Reading your conversation with Alex', 'Scoring the five skills', 'Writing your feedback', 'Working out your scholarship']} />}
        </>
      )}
    </div>
  )
}

function Result({ token, result, sc, turns, email }) {
  const { user, go } = useApp()
  const pct = result.scholarship || 0
  const expired = result.expiresAt && new Date(result.expiresAt) < new Date()
  function claim() {
    keepScholarship({ token, pct, expiresAt: result.expiresAt, email })
    backend.setChallengeAuth(null); resetVoiceTicket()
    if (user) go('checkout', { choice: 'bundle' })
    else go('signup')
  }
  return (
    <div className="stack" style={{ gap: '1.2rem' }}>
      <div className="card stack" style={{ padding: '1.6rem' }}>
        <span className="eyebrow">Scholarship challenge · your result</span>
        {result.report?.forfeited ? <>
          <h2>{result.report.timeout ? 'Time ran out' : 'You forfeited the negotiation'}</h2>
          <p className="muted">{result.report.timeout ? `Your ${CHALLENGE.minutes} minutes ran out before reply ${CHALLENGE.minReplies}, so` : `The conversation ended before reply ${CHALLENGE.minReplies}, so`} there's no score or scholarship this time. Module 1 of the course is free to try.</p>
        </> : <><h2>You scored {result.overall} out of 100</h2>
        {pct > 0 ? (
          <>
            <p style={{ fontSize: '1.15rem', margin: 0 }}>That's a <strong className="ch-hl ch-hl-pct">{pct}% scholarship</strong> on the complete HIT Academy course (maximum 50%): <strong className="ch-hl ch-hl-price">{euro(priceAfter(pct))}</strong> instead of {euro(BUNDLE_PRICE)}, including taxes.</p>
            {result.used ? <p className="muted">You've already used this scholarship. Thank you!</p>
              : expired ? <p className="muted">This scholarship ran out on {day(result.expiresAt)}.</p>
              : <>
                <p className="small muted">Valid until {day(result.expiresAt)}, once, for the complete course (all 7 modules and the Arena). Sign up or sign in with {email}, the address you took the challenge with.</p>
                <div><button className="btn btn-primary" onClick={claim}>Claim my scholarship</button></div>
                <GuaranteeBadge green />
              </>}
          </>
        ) : <p className="muted">There's no scholarship this time. Your feedback below shows what to work on, and Module 1 of the course is free to try.</p>}</>}
      </div>
      {result.report && !result.report.forfeited && <Report r={result.report} sc={sc} score={{ overall: result.overall, label: result.report.score?.label }} turns={turns} noPass cards />}
    </div>
  )
}
