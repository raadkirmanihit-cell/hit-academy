// The AI coach window: saved chats, a short profile, quick diagnosis questions with tap answers,
// sparring ("Rehearse it now": a "Who you're facing" card, then HIT Mentor plays the other side, then a debrief)
// and a one-page prep sheet.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../App.jsx'
import { isLive, backend } from '../platform/backend.js'
import { COACH_VERSION, DOWN_REASONS } from './feedback.js'
import { readJSON, writeJSON } from '../platform/storage.js'
import { lessonsAsText } from './lessons.js'
import { say, stripCase, profileText } from './mentorInput.js'
import { SAFETY_TOKEN } from './safety.js'
import { useVoice, PAUSE_LABEL } from './voice.js'
import { MicTestButton, useMicGate } from '../activities/MicCheck.jsx'
import { isEcho } from './echo.js'
import { useCoachPlan, usedOneMessage, CoachPaywall, PlanNote } from './plan.jsx'
import { loadChats, saveChat, deleteChat, loadProfile, saveProfile, newId, lastChat, rememberChat } from './store.js'
import { useMentor, noteError, errorText, Rich, MovesContext, VoiceToggle, MicButton, MicNote, HandsFreeToggle, ClearButton, PlayButton, Unavailable, suggestionsFor } from './Coach.jsx'
import { PrepSheet } from './PrepSheet.jsx'
import { CoachGuide } from './Guide.jsx'
import { ChatExport } from './ChatExport.jsx'
import { SparSetup, SparDebrief, cardFrom, cardFromPrep, cleanDebrief, debriefText } from './Spar.jsx'
import { Icon } from '../ui/icons.jsx'

// HIT Mentor's natural voice (live site, when the voice service is set up).
const MENTOR_VOICE = { voices: { male: 'ash', female: 'marin', default: 'female' }, choose: true, key: 'hit-voice-mentor',
  style: 'HIT Mentor, an experienced, warm negotiation mentor talking one-to-one with a learner: calm, clear and encouraging' }
// In a rehearsal the voice plays the other side, and the learner picks whether it is a man or a woman.
const REHEARSAL_VOICE = { voices: { male: 'cedar', female: 'sage', default: 'male' }, choose: true, key: 'hit-voice-rehearsal',
  style: 'the other side in a realistic workplace negotiation, playing the role from the scenario as written' }

const NO_MOVES = { lines: null, onTry: null, onExplain: null }

// ---- Profile ---------------------------------------------------------------

export const PROFILE_FIELDS = [
  { id: 'role', label: 'Your role', hint: 'e.g. team lead, sales manager, founder' },
  { id: 'industry', label: 'Your industry or field', hint: 'e.g. automotive, IT services, healthcare' },
  { id: 'with', label: 'Who you negotiate with most', hint: 'e.g. clients, suppliers, my manager' },
  { id: 'challenge', label: 'What you find hardest', hint: 'e.g. staying calm, giving in under pressure' },
  { id: 'goal', label: 'What you want from HIT Mentor', hint: 'e.g. prepare my salary review, win back a key client' },
  { id: 'note', label: 'Anything else HIT Mentor should know', hint: 'e.g. I work across Germany and India' },
]

// Older profiles stored some answers as lists of tapped options; show them as text.
const asText = (x) => (Array.isArray(x) ? x.join(', ') : String(x || ''))
export { profileText, stripCase }

function ProfileForm({ profile, onSave, onCancel }) {
  const { edition } = useApp() || {}
  const hint = (f) => (f.id === 'goal' && edition === 'company' ? 'e.g. prepare a budget review, win back a key client' : f.hint)
  const [vals, setVals] = useState(() => Object.fromEntries(PROFILE_FIELDS.map((f) => [f.id, asText(profile?.[f.id])])))
  const set = (id, x) => setVals((v) => ({ ...v, [id]: x }))
  return (
    <form className="coach-profile" onSubmit={(e) => { e.preventDefault(); onSave({ ...(profile || {}), ...vals, skipped: false, at: new Date().toISOString() }) }}>
      <h4>About you</h4>
      <p className="small muted">A few words on each helps HIT Mentor fit its advice to you. Everything is optional, and you can change it any time.</p>
      {PROFILE_FIELDS.map((f) => (
        <label key={f.id} className="coach-profile-field">
          <span className="coach-profile-label">{f.label} <span className="coach-profile-hint">{hint(f)}</span></span>
          <input type="text" value={vals[f.id]} maxLength={200} onChange={(e) => set(f.id, e.target.value)} />
        </label>
      ))}
      <div className="row" style={{ gap: '.5rem' }}>
        <button className="btn btn-primary btn-sm">Save</button>
        <button type="button" className="btn btn-sm" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

// ---- Diagnosis questions ("? Question | answer | answer") ---------------------

export function splitQuestions(text) {
  const qs = []
  const rest = []
  for (const line of String(text).split('\n')) {
    const m = line.match(/^\s*\?\s+(.+)$/)
    if (m) { const [q, ...opts] = m[1].split(/\s+\|\s+/); qs.push({ q: q.trim(), opts: opts.map((o) => o.trim()).filter(Boolean).slice(0, 4) }) }
    else rest.push(line)
  }
  return { qs, text: rest.join('\n').trim() }
}

// Tap answers are shortcuts: one question sends on a tap; with two, pick both (or one) and send.
// "Something else" opens a small box under that question for the learner's own words; an open
// question (no tap answers) shows the box straight away. The chat box below works too.
const OTHER = 'Something else'
function Diagnosis({ qs, active, onSend, onSkip, voice }) {
  const [picks, setPicks] = useState(() => qs.map(() => ''))
  const [typed, setTyped] = useState(() => qs.map(() => ''))
  if (!active) return <ul className="coach-qs-done">{qs.map((x, i) => <li key={i}>{x.q}</li>)}</ul>
  const fit = qs.length === 1 && /fit your situation/i.test(qs[0].q)
  const open = (i) => qs[i].opts.length === 0 || picks[i] === OTHER
  const answer = (i) => (open(i) ? typed[i].trim() : picks[i])
  const send = () => onSend(qs.length === 1 ? answer(0) : qs.map((x, i) => (answer(i) ? `${x.q}\n${answer(i)}` : '')).filter(Boolean).join('\n\n'))
  const tap = (i, o) => {
    if (qs.length === 1 && o !== OTHER) { onSend(o); return }
    setPicks((p) => p.map((v, j) => (j === i ? (v === o ? '' : o) : v)))
  }
  const ready = qs.some((_, i) => answer(i))
  const showSend = qs.length > 1 || open(0)
  return (
    <div className="coach-qs">
      {qs.map((x, i) => (
        <div key={i} className="coach-q">
          <p className="coach-q-text">{x.q}</p>
          {x.opts.length > 0 && <div className="coach-chips">{(fit ? x.opts : [...x.opts, OTHER]).map((o) => (
            <button type="button" key={o} className={'coach-chip' + (o === OTHER ? ' other' : '') + (picks[i] === o ? ' on' : '')} aria-pressed={picks[i] === o} onClick={() => tap(i, o)}>{o === OTHER ? 'Something else…' : o}</button>
          ))}</div>}
          {open(i) && (
            <div className="coach-q-own-row">
              <textarea className="coach-q-own" rows={x.opts.length ? 2 : 3} autoFocus={x.opts.length > 0}
                value={typed[i]} placeholder={voice?.listening ? 'Listening… speak now' : voice?.transcribing ? 'Writing down what you said…' : x.opts.length ? 'In your own words, typed or spoken…' : 'Tell it in your own words, typed or spoken. A few sentences is plenty.'}
                onChange={(e) => { const v = e.target.value; setTyped((t) => t.map((w, j) => (j === i ? v : w))) }}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && ready) { e.preventDefault(); send() } }} />
              {voice && <MicButton voice={voice} context={x.q} verbatim
                onText={() => {}} // the spoken words are added once written down, after anything already typed
                onFinal={(v) => setTyped((t) => t.map((w, j) => (j === i ? [w, v].filter(Boolean).join(' ').trim() : w)))} />}
            </div>
          )}
        </div>
      ))}
      <div className="coach-qs-foot">
        {showSend && <button type="button" className="btn btn-primary btn-sm" disabled={!ready} onClick={send}>Send</button>}
        {!showSend && <span className="small muted">Tap an answer, or type in your own words below.</span>}
        {!fit && <button type="button" className="linklike small" onClick={onSkip}>Skip the questions</button>}
      </div>
    </div>
  )
}

// Thumbs under a plan. A rating sends the conversation once for an anonymous analysis (see
// src/coach/feedback.js); only that analysis is kept, never the chat.
function Rate({ rated, onRate }) {
  const [asking, setAsking] = useState(false)
  if (rated) return <p className="coach-rate small muted">{rated === 'up' ? 'Thanks! Glad it helped.' : 'Thanks, this helps us improve HIT Mentor.'}</p>
  if (asking) return (
    <div className="coach-rate">
      <span className="small muted">What was off? (optional)</span>
      <div className="coach-chips">{DOWN_REASONS.map((r) => <button key={r} type="button" className="coach-chip" onClick={() => onRate('down', r)}>{r}</button>)}</div>
      <button type="button" className="linklike small" onClick={() => onRate('down', null)}>Just send</button>
    </div>
  )
  return (
    <div className="coach-rate">
      <span className="small muted">Was this plan helpful?</span>
      <button type="button" className="coach-thumb" aria-label="Helpful" title="Helpful" onClick={() => onRate('up', null)}><Icon.thumbUp /></button>
      <button type="button" className="coach-thumb" aria-label="Not helpful" title="Not helpful" onClick={() => setAsking(true)}><Icon.thumbDown /></button>
    </div>
  )
}

// Under a finished plan: one button that opens what the learner can do next.
function NextStep({ busy, hasPrep, prepOld, onRehearse, onPrep, onAsk }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const pick = (fn) => { setOpen(false); fn() }
  // Bring the opened list into view inside the chat.
  useEffect(() => {
    const el = box.current, body = el?.closest('.coach-body')
    if (!open || !body) return
    const over = el.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom + 12
    if (over > 0) body.scrollBy({ top: over, behavior: 'smooth' })
  }, [open])
  return (
    <div className="coach-next" ref={box}>
      <button type="button" className="btn btn-primary btn-sm coach-next-btn" aria-expanded={open} disabled={!!busy} onClick={() => setOpen((o) => !o)}>
        {busy === 'prep' ? 'Making your prep sheet…' : 'Next step'} <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <ul className="coach-next-menu">
          <li><button type="button" onClick={() => pick(onRehearse)}><strong>Rehearse it now</strong><span>Spar with the other side: check who you'll face and how tough they play, then get a debrief.</span></button></li>
          <li><button type="button" onClick={() => pick(onPrep)}><strong>{prepOld ? 'Update my prep sheet' : hasPrep ? 'Open my prep sheet' : 'Make my prep sheet'}</strong><span>{prepOld ? 'Your plan changed since the last sheet. This makes a new one.' : 'A one-page plan to take into the meeting.'}</span></button></li>
          <li><button type="button" onClick={() => pick(onAsk)}><strong>Ask something else</strong><span>Follow up on this plan or add a detail.</span></button></li>
        </ul>
      )}
    </div>
  )
}

// ---- Helpers -----------------------------------------------------------------

export function caseOf(t) {
  const m = String(t).match(/<case>([\s\S]*?)<\/case>/)
  if (!m) return null
  try { return JSON.parse(m[1]) } catch { return null }
}
// The messages the model may see, as plain { role, content }.
const chatMsgs = (chat) => chat.messages.filter(say).map((m) => ({ role: m.role, content: m.content }))
// Rehearsal turns for the debrief: spoken turns keep their delivery measurements.
const turnsWithDelivery = (chat) => chat.messages.filter(say).map((m) => ({ role: m.role, content: m.content, ...(m.delivery ? { delivery: m.delivery } : {}) }))
// A rehearsal keeps its "Who you're facing" card in the chat's prep field (rehearsals have no prep sheet).
const setupOf = (chat) => (chat?.kind === 'rehearsal' ? chat.prep?.setup || null : null)
const isPlan = (text) => /\*\*What to say\*\*/i.test(text)
const titleOf = (q) => { const t = q.replace(/\s+/g, ' ').trim(); return t.length > 60 ? t.slice(0, 57).trim() + '…' : t }
const when = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

// What the coach may remember from other chats: the situation and, if made, the prep sheet's goal.
function historyText(chats, currentId) {
  return chats.filter((c) => c.id !== currentId && c.kind !== 'rehearsal' && c.messages.some((m) => m.role === 'user')).slice(0, 5).map((c) => {
    const first = c.messages.find((m) => m.role === 'user')?.content.replace(/\s+/g, ' ').slice(0, 260) || ''
    const rehearsed = chats.some((r) => r.parentId === c.id)
    return `- ${when(c.updatedAt)}: "${first}"${c.prep?.goal ? ` Goal: ${c.prep.goal}.` : ''}${rehearsed ? ' They rehearsed it with you.' : ''}`
  }).join('\n')
}

// A prep sheet made before the chat's latest plan is out of date (sheets from before this check count as current).
function prepOldOf(chat) {
  const lastPlan = chat.messages.map((m, i) => (m.role === 'assistant' && isPlan(m.content) ? i : -1)).filter((i) => i >= 0).at(-1) ?? -1
  return !!chat.prep?.upTo && lastPlan >= chat.prep.upTo
}

const FULL_KEY = 'hit.coach.full'

// ---- The panel -----------------------------------------------------------------

export function CoachPanel({ ctx, subscribe, seed, hidden, onClose, onLesson }) {
  const { user, modules, owned, edition } = useApp()
  const { ready, mentor } = useMentor()
  const sample = mentor // truthy when HIT Mentor can answer here
  const { locked, plan } = useCoachPlan()
  const showPaywall = locked || (subscribe && plan && (!plan.subscribed || plan.included) && !plan.preview)
  const [chats, setChats] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [activeId, setActiveId] = useState(null)
  const [fresh, setFresh] = useState(() => blank()) // a new chat, saved once it has a message
  const [profile, setProfile] = useState(null)
  const [screen, setScreen] = useState('chat') // chat | list | profile | prep | guide | spar
  const [spar, setSpar] = useState(null) // the setup card being edited: { from, card, loading }
  const [full, setFull] = useState(() => !!readJSON(FULL_KEY, false))
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState('') // '' | 'reply' | 'prep' | 'debrief'
  const [live, setLive] = useState('')
  const [err, setErr] = useState('')
  const [confirmDel, setConfirmDel] = useState(null)
  const ctl = useRef(null)
  const bodyRef = useRef(null)
  // A draft handed over from a page (e.g. the H.I.T. plan): shown in the input box, sent only when the learner presses Send.
  useEffect(() => { if (seed?.text && !busy) { setFresh(blank()); setActiveId(null); setScreen('chat'); setErr(''); setDraft(seed.text) } }, [seed]) // eslint-disable-line react-hooks/exhaustive-deps
  const inputRef = useRef(null)
  const lastUser = useRef(null)
  const scrollMode = useRef('end') // after a send: bring the learner's message to the top; after opening a chat: the end
  const [scrollTick, setScrollTick] = useState(0)
  const userScrolled = useRef(false) // the learner scrolled the chat after sending: leave the view where they put it
  const inRehearsal = (chats.find((c) => c.id === activeId) || fresh).kind === 'rehearsal'
  const voice = useVoice({ natural: inRehearsal ? REHEARSAL_VOICE : MENTOR_VOICE })
  const voiceOn = useRef(false); voiceOn.current = voice.voiceOn
  const chatsRef = useRef(chats); chatsRef.current = chats

  // Hands-free (Raad, 2026-12-05): like a phone call, as in the Arena. After HIT Mentor's reply has been
  // read aloud (questions included), the microphone opens; the learner's words are sent after a short
  // pause. Each spoken message counts as one HIT Mentor message, like a typed one.
  const [handsFree, setHandsFree] = useState(false)
  const [quiet, setQuiet] = useState(0) // seconds left before a paused spoken message is sent
  const [hint, setHint] = useState('')
  const hf = useRef(false); hf.current = handsFree
  const busyRef = useRef(''); busyRef.current = busy
  const chatRef = useRef(null)
  const [micGate, micCheck] = useMicGate()
  const lastReply = () => [...(chatRef.current?.messages || [])].reverse().find((m) => m.role === 'assistant')?.content || ''
  function listenNext(keepHint = false) {
    if (!hf.current || busyRef.current || chatRef.current?.ended || !voice.canListen) return
    if (!keepHint) setHint('')
    setQuiet(0)
    voice.listen(setDraft, (t, meta) => latest.current.heard(t, meta), () => setHint('I didn\'t catch that. Tap Hands-free to turn it on again, or type.'),
      { auto: true, nothingMs: 60000, onQuiet: setQuiet, context: lastReply().slice(-700), onStart: () => setHint(''), verbatim: true, measure: chatRef.current?.kind === 'rehearsal' })
  }
  // A spoken message: sent straight away in hands-free, else put in the box to check first. The other
  // side's own words coming back through the microphone (an echo) are never sent.
  const spoken = useRef(null) // delivery measurements of the spoken message in the box (rehearsals)
  function heard(t, meta) {
    voice.setVoiceOn(true); voiceOn.current = true
    spoken.current = meta?.secs > 0 ? { text: String(t).trim(), delivery: { secs: meta.secs, ...(meta.voice ? { voice: meta.voice } : {}) } } : null
    if (isEcho(t, lastReply())) {
      setDraft('')
      setHint('That sounded like the reply being read aloud coming back through your microphone, so it wasn\'t sent. Please say it again.')
      if (hf.current) setTimeout(() => latest.current.listenNext(true), 50)
      return
    }
    if (hf.current) return latest.current.ask(t, spoken.current?.delivery)
    setDraft(t); setTimeout(() => inputRef.current?.focus(), 0)
  }
  function toggleHandsFree() {
    if (hf.current) return stopHandsFree()
    micGate(() => {
      setHandsFree(true); hf.current = true; setHint('')
      voice.setVoiceOn(true); voiceOn.current = true
      if (!busyRef.current && !voice.listening && !voice.speaking) listenNext()
    })
  }
  // Stops hands-free (the switch, or the microphone while it listens). Nothing is sent: anything already
  // said is written into the box.
  function stopHandsFree() {
    if (!hf.current) return
    setHandsFree(false); hf.current = false; setQuiet(0); setHint('')
    voice.stopSpeaking()
    if (voice.listening) voice.endTurn()
  }
  // Closing the panel, or opening another chat (openChat, newChat), ends hands-free.
  useEffect(() => { if (hidden) stopHandsFree() }, [hidden]) // eslint-disable-line react-hooks/exhaustive-deps

  function blank(extra = {}) { const now = new Date().toISOString(); return { id: newId(), title: '', kind: 'coach', messages: [], prep: null, createdAt: now, updatedAt: now, ...extra } }

  useEffect(() => {
    if (!user) return
    let on = true
    Promise.all([loadChats(user.id), loadProfile(user.id)]).then(([list, p]) => {
      if (!on) return
      setChats(list); setProfile(p)
      // Same sign-in: reopen the chat they were in. A new sign-in starts with a new chat.
      const last = lastChat(user.id)
      if (last?.chat && list.some((c) => c.id === last.chat)) setActiveId(last.chat)
      setLoaded(true); setScrollTick((n) => n + 1)
    })
    return () => { on = false; ctl.current?.abort() }
  }, [user?.id])

  // Remember the open chat (or a new one) for the rest of this sign-in.
  useEffect(() => { if (user && loaded) rememberChat(user.id, activeId) }, [user?.id, loaded, activeId])

  const chat = chats.find((c) => c.id === activeId) || fresh
  chatRef.current = chat
  const parent = chat.kind === 'rehearsal' ? chats.find((c) => c.id === chat.parentId) : null

  // Scrolling: never follow the reply as it streams, so the learner can read from the top.
  useEffect(() => {
    const body = bodyRef.current; if (!body) return
    if (screen !== 'chat') { body.scrollTop = 0; return }
    // Scroll only the chat itself (scrollIntoView would also shift the panel and hide its header).
    if (scrollMode.current === 'start' && lastUser.current) body.scrollTo({ top: lastUser.current.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 12, behavior: 'smooth' })
    else body.scrollTop = body.scrollHeight
  }, [scrollTick, activeId, screen])

  // Notice when the learner scrolls the chat themselves (wheel, touch, keys or the scrollbar).
  useEffect(() => {
    const body = bodyRef.current; if (!body) return
    const mark = () => { userScrolled.current = true }
    const evs = ['wheel', 'touchstart', 'keydown', 'mousedown']
    evs.forEach((e) => body.addEventListener(e, mark, { passive: true }))
    return () => evs.forEach((e) => body.removeEventListener(e, mark))
  }, [])

  // While the chat covers the page (full screen, or any phone), the page behind it must not scroll: one scrollbar only.
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('coach-open', !hidden)
    root.classList.toggle('coach-open-full', !hidden && full)
    return () => root.classList.remove('coach-open', 'coach-open-full')
  }, [hidden, full])

  function store(next) {
    next = { ...next, updatedAt: new Date().toISOString() }
    setChats((list) => [next, ...list.filter((c) => c.id !== next.id)])
    if (activeId !== next.id) setActiveId(next.id)
    if (user) saveChat(user.id, next).catch(() => {})
    return next
  }

  function rate(i, rating, reason) {
    const cur = chat
    const messages = cur.messages.map((m, j) => (j === i ? { ...m, rated: rating } : m))
    store({ ...cur, messages })
    const upTo = cur.messages.slice(0, i + 1).filter(say).map((m) => ({ role: m.role, content: m.content }))
    backend.coachFeedback?.({ rating, reason, version: COACH_VERSION, messages: upTo }).catch(() => {})
  }

  function openChat(id) { stopHandsFree(); setActiveId(id); setScreen('chat'); setErr(''); scrollMode.current = 'end'; setScrollTick((n) => n + 1) }
  // "Try it with HIT Mentor" on a move card: start the learner's attempt in the input box.
  function tryMove(name) { setDraft(`Let me try ${name}: `); setTimeout(() => { const el = inputRef.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length) } }, 0) }
  // "Explain it for my situation" on a pattern card: HIT Mentor explains it with this chat's details (one message).
  function explainMove(name) { if (!busy) ask(`Explain ${name} in my situation: how do I spot it, and what do I do when I hear it?`) }
  function newChat() { stopHandsFree(); ctl.current?.abort(); setFresh(blank()); setActiveId(null); setScreen('chat'); setErr(''); setDraft('') }
  async function removeChat(id) {
    setConfirmDel(null)
    setChats((list) => list.filter((c) => c.id !== id))
    if (activeId === id) setActiveId(null)
    if (user) await deleteChat(user.id, id).catch(() => {})
  }
  function toggleFull() { setFull((f) => { writeJSON(FULL_KEY, !f); return !f }) }

  // One HIT Mentor call (the rules are added where the prompt is built: see mentorInput.js).
  // Returns the text, or null when it failed (the error is shown).
  async function call(kind, data, { onText } = {}) {
    ctl.current = new AbortController()
    try {
      const { text, safety } = await mentor(kind, data, { cache: false, signal: ctl.current.signal, onText })
      if (!safety) usedOneMessage() // the safety reply with help lines is free
      return text
    } catch (e) {
      noteError(e)
      if (e?.code !== 'cancelled') setErr(errorText(e))
      // A reply that could not finish is never kept: the server gave the message back.
      if (e?.code === 'incomplete') return { incomplete: true }
      return e?.text ? e.text + ' …' : null
    }
  }

  // A coach message (or a rehearsal turn, in a rehearsal chat).
  async function ask(q, delivery = null) {
    q = q.trim()
    if (!q || busy || !sample) return
    // Delivery is kept only for a spoken rehearsal line that was sent as heard (not edited first).
    if (!delivery && spoken.current && q === spoken.current.text) delivery = spoken.current.delivery
    spoken.current = null
    voice.cancelListen() // sent while the microphone was still open: stop it, so the words don't come back into the box
    setErr(''); setDraft('')
    const base = chat
    const mine = { role: 'user', content: q, at: new Date().toISOString(), ...(base.kind === 'rehearsal' && delivery ? { delivery } : {}) }
    let cur = store({ ...base, title: base.title || titleOf(q), messages: [...base.messages, mine] })
    scrollMode.current = 'start'; userScrolled.current = false; setScrollTick((n) => n + 1)
    setBusy('reply'); setLive('')
    let req
    if (cur.kind === 'rehearsal') {
      const p = chatsRef.current.find((c) => c.id === cur.parentId)
      req = ['rehearse', { parent: p ? chatMsgs(p) : [], messages: chatMsgs(cur), profile, setup: setupOf(cur) }]
    } else {
      req = ['coach', { messages: chatMsgs(cur), where: ctx.where, moduleId: ctx.moduleId, stepId: ctx.stepId, profile, history: historyText(chatsRef.current, cur.id) }]
    }
    let text = await call(...req, { onText: ({ text }) => setLive(text.replace('[END]', '')) })
    if (text?.incomplete) {
      // Cut off: take the question back out of the chat and put it in the box, so one press of Send retries it.
      text = null
      cur = store({ ...cur, messages: cur.messages.filter((m) => m !== mine) })
      setDraft(q)
    }
    if (text) {
      if (cur.kind === 'rehearsal' && text.trimStart().startsWith(SAFETY_TOKEN)) {
        cur = store({ ...cur, ended: true, messages: [...cur.messages, { role: 'safety', content: text.trimStart().slice(SAFETY_TOKEN.length).trim() }] })
      } else {
        const ended = cur.kind === 'rehearsal' && text.includes('[END]')
        const reply = text.replace('[END]', '').trim()
        cur = store({ ...cur, ...(ended ? { ended: true } : {}), messages: [...cur.messages, { role: 'assistant', content: reply, at: new Date().toISOString() }] })
        if (hf.current) {
          // Hands-free: the questions are read too (they are only shown as cards otherwise), then the microphone opens.
          const parts = cur.kind === 'rehearsal' ? { text: reply, qs: [] } : splitQuestions(stripCase(reply))
          const out = cur.kind === 'rehearsal' ? reply : [lessonsAsText(parts.text, modules), ...parts.qs.map((x) => x.q)].join(' ')
          if (ended) stopHandsFree()
          voice.speak(out, () => setTimeout(() => latest.current.listenNext(), 0))
        } else if (voiceOn.current) voice.speak(lessonsAsText(stripCase(splitQuestions(reply).text), modules))
        if (cur.kind !== 'rehearsal') learn(caseOf(reply)?.learned)
      }
      // The reply is complete: show it from its start (with the learner's message just above it),
      // unless the learner already scrolled while it was being written: pulling them back would make the chat jump.
      if (!userScrolled.current) { scrollMode.current = 'start'; setScrollTick((n) => n + 1) }
    }
    setBusy(''); busyRef.current = ''; setLive('')
    if (hf.current && !text) setHint('That message did not go through. Tap the microphone in the box, or type.')
  }
  const latest = useRef({}); latest.current = { ask, heard, listenNext }

  // "Rehearse it now": first the "Who you're facing" card. It comes free from an earlier rehearsal of this
  // chat or from the prep sheet; otherwise HIT Mentor drafts it from the chat (one message).
  async function rehearse(from, base = null) {
    if (busy || !sample) return
    stopHandsFree(); setErr('')
    const earlier = chatsRef.current.filter((c) => c.parentId === from.id && setupOf(c)).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))[0]
    const free = base || setupOf(earlier) || (!prepOldOf(from) && cardFromPrep(from.prep))
    setScreen('spar')
    if (free) { setSpar({ from, card: { ...free, focus: base?.focus || 'whole', moment: base?.moment || '' } }); return }
    setSpar({ from, loading: true })
    setBusy('setup')
    ctl.current = new AbortController()
    try {
      const card = await mentor('setup', { parent: chatMsgs(from), profile }, { cache: false, signal: ctl.current.signal })
      usedOneMessage()
      setSpar({ from, card: cardFrom(card || {}) })
    } catch (e) {
      noteError(e)
      // No card: the learner can still fill it in themselves.
      if (e?.code !== 'cancelled') setErr(e?.code === 'invalid_json' ? 'HIT Mentor could not draft the card this time. Fill it in yourself, or go back and try again.' : errorText(e))
      setSpar({ from, card: cardFrom({}) })
    }
    setBusy('')
  }

  // Starts the sparring session with the card the learner checked.
  async function beginSpar(from, setup) {
    if (busy || !sample) return
    setErr(''); setSpar(null)
    const r = store(blank({ kind: 'rehearsal', parentId: from.id, title: setup.title || from.title || 'My conversation', prep: { setup } }))
    setScreen('chat'); scrollMode.current = 'end'
    setBusy('reply'); setLive('')
    const text = await call('rehearse', { parent: chatMsgs(from), profile, setup }, { onText: ({ text }) => setLive(text.replace('[END]', '')) })
    if (typeof text === 'string' && text) store({ ...r, messages: [{ role: 'assistant', content: text.replace('[END]', '').trim(), at: new Date().toISOString() }] })
    setBusy(''); setLive('')
  }

  async function debrief() {
    if (busy || !parent) return
    stopHandsFree(); setErr(''); setBusy('debrief')
    // The last debrief of this conversation, so HIT Mentor can say what changed since then.
    const prev = chatsRef.current.filter((c) => c.parentId === parent.id && c.id !== chat.id)
      .flatMap((c) => c.messages.filter((m) => m.role === 'debrief').map((m) => ({ at: m.at || c.updatedAt, text: m.content })))
      .sort((a, b) => (a.at < b.at ? 1 : -1))[0]
    ctl.current = new AbortController()
    try {
      const raw = await mentor('debrief', { parent: chatMsgs(parent), rehearsal: turnsWithDelivery(chat), setup: setupOf(chat), previous: prev?.text?.slice(0, 1800) || '' }, { cache: false, signal: ctl.current.signal })
      usedOneMessage()
      const report = cleanDebrief(raw)
      if (!report) throw Object.assign(new Error('empty'), { code: 'invalid_json' })
      store({ ...chat, ended: true, messages: [...chat.messages, { role: 'debrief', content: debriefText(report), report, at: new Date().toISOString() }] })
    } catch (e) {
      noteError(e)
      if (e?.code !== 'cancelled') setErr(e?.code === 'invalid_json' ? 'The debrief could not be written this time. Please try again.' : errorText(e))
    }
    scrollMode.current = 'end'; setScrollTick((n) => n + 1)
    setBusy('')
  }

  async function makePrep(from) {
    if (busy || !sample) return
    setErr(''); setBusy('prep')
    ctl.current = new AbortController()
    try {
      const sheet = await mentor('prep', { chat: chatMsgs(from), profile }, { cache: false, signal: ctl.current.signal })
      usedOneMessage()
      store({ ...from, prep: { ...sheet, at: new Date().toISOString(), upTo: from.messages.length } })
      setActiveId(from.id); setScreen('prep')
    } catch (e) {
      noteError(e)
      if (e?.code !== 'cancelled') setErr(e?.code === 'invalid_json' ? 'The prep sheet could not be made this time. Please try again.' : errorText(e))
    }
    setBusy('')
  }

  // What the learner told the coach about themselves fills empty profile answers (never overwrites theirs).
  function learn(l) {
    if (!l || !user) return
    const next = { ...(profile || {}) }
    let changed = false
    for (const k of ['role', 'industry', 'with']) {
      const v = String(l[k] || '').trim().slice(0, 120)
      const cur = Array.isArray(next[k]) ? next[k].join(', ') : String(next[k] || '').trim()
      if (v && !cur) { next[k] = v; changed = true }
    }
    if (!changed) return
    next.learnedAt = new Date().toISOString()
    setProfile(next)
    saveProfile(user.id, next).catch(() => {})
  }

  async function keepProfile(p) {
    setProfile(p); setScreen('chat')
    if (user) await saveProfile(user.id, p).catch(() => {})
  }

  const msgs = chat.messages
  const lastAssistant = msgs.map((m) => m.role).lastIndexOf('assistant')
  const lastPlan = chat.kind === 'coach' ? msgs.map((m, i) => (m.role === 'assistant' && isPlan(m.content) ? i : -1)).filter((i) => i >= 0).at(-1) : -1
  // A prep sheet made before the latest plan is out of date (sheets from before this check count as current).
  const prepOld = chat.kind === 'coach' && !!chat.prep?.upTo && lastPlan >= chat.prep.upTo
  const lastUserIdx = msgs.map((m) => m.role).lastIndexOf('user')
  const rehearsing = chat.kind === 'rehearsal'
  const learnerTurns = msgs.filter((m) => m.role === 'user').length
  const hasDebrief = msgs.some((m) => m.role === 'debrief' || m.role === 'safety')
  const coachChats = useMemo(() => chats.filter((c) => c.messages.length > 0), [chats])

  const list = (
    <nav className="coach-list" aria-label="Your HIT Mentor chats">
      <button type="button" className="btn btn-primary btn-sm coach-new" onClick={newChat}>+ New chat</button>
      {!loaded ? <p className="small muted">Loading your chats…</p> : coachChats.length === 0 ? <p className="small muted">Your chats are saved here, so you can come back to them any time.</p> : (
        <ul>
          {coachChats.map((c) => (
            <li key={c.id} className={c.id === chat.id ? 'on' : ''}>
              {confirmDel === c.id ? (
                <div className="coach-del">
                  <span className="small">Delete this chat for good?</span>
                  <button type="button" className="btn btn-sm" onClick={() => removeChat(c.id)}>Delete</button>
                  <button type="button" className="btn btn-sm" onClick={() => setConfirmDel(null)}>Keep</button>
                </div>
              ) : (
                <>
                  <button type="button" className="coach-list-item" onClick={() => openChat(c.id)}>
                    <span className="coach-list-title">{c.kind === 'rehearsal' && <span className="coach-tag">Rehearsal</span>}{c.title || 'New chat'}</span>
                    <span className="coach-list-date">{when(c.updatedAt)}{c.prep && c.kind !== 'rehearsal' ? ' · prep sheet' : ''}</span>
                  </button>
                  <button type="button" className="coach-list-del" aria-label={`Delete "${c.title || 'chat'}"`} onClick={() => setConfirmDel(c.id)}>×</button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </nav>
  )

  const body = screen === 'guide' ? <CoachGuide onStart={() => { setScreen('chat'); setTimeout(() => inputRef.current?.focus(), 0) }} />
    : !ready ? <p className="small muted">Starting HIT Mentor…</p> : !sample ? <Unavailable /> : showPaywall ? <CoachPaywall compact />
    : screen === 'profile' ? <ProfileForm profile={profile} onSave={keepProfile} onCancel={() => setScreen('chat')} />
    : screen === 'spar' && spar ? <SparSetup key={spar.from.id + (spar.loading ? '-l' : '')} card={spar.card} loading={spar.loading} onStart={(setup) => beginSpar(spar.from, setup)} onCancel={() => { ctl.current?.abort(); setSpar(null); setBusy(''); openChat(spar.from.id) }} />
    : screen === 'prep' && chat.prep && chat.kind !== 'rehearsal' ? <PrepSheet sheet={chat.prep} user={user} onBack={() => setScreen('chat')} onRehearse={() => rehearse(chat)} />
    : screen === 'list' ? list
    : (
      <>
        {msgs.length === 0 && !rehearsing && (
          <div className="coach-intro">
            <p>Tell me about a negotiation or a conflict you're facing, in your own words. What happened, who's involved, and what you'd like to come out of it: the more you share, the better your plan fits. I'll ask a few quick questions first, then you get a game plan, the exact words to say, and how to answer their pushback. When you're ready, I'll play the other side so you can spar before the real thing.</p>
            {ctx.where && <p className="small muted">I can see you're on {ctx.where}.</p>}
            <p className="small"><button type="button" className="linklike" onClick={() => setScreen('guide')}>New to HIT Mentor? Read the 2-minute guide</button></p>
            <div className="coach-sugs">{suggestionsFor(edition).map((s) => <button key={s} className="coach-sug" onClick={() => ask(s)}>{s}</button>)}</div>
          </div>
        )}
        {rehearsing && (
          <div className="coach-rehearse-note small">
            <strong>Sparring{setupOf(chat)?.name ? ` with ${setupOf(chat).name}` : ''}.</strong> HIT Mentor now plays the other side of your situation. Answer as you would in the real conversation, out loud if you can, and end whenever you like. Each reply uses one HIT Mentor message.
            {parent && <> <button type="button" className="linklike" onClick={() => openChat(parent.id)}>Back to the HIT Mentor chat</button></>}
          </div>
        )}
        {msgs.map((t, i) => {
          if (t.role === 'user') return <div key={i} ref={i === lastUserIdx ? lastUser : null} className="coach-msg user"><p>{t.content}</p></div>
          if (t.role === 'safety') return <div key={i} className="coach-msg assistant safety"><Rich text={t.content} /></div>
          if (t.role === 'debrief') return <div key={i} className="coach-msg assistant debrief"><span className="eyebrow">Your debrief</span>{t.report ? <SparDebrief d={t.report} /> : <Rich text={t.content} />}</div>
          const { qs, text } = rehearsing ? { qs: [], text: t.content } : splitQuestions(stripCase(t.content))
          return (
            <div key={i} className={'coach-msg assistant' + (rehearsing ? ' counterpart' : '')}>
              {text && (
                <MovesContext.Provider value={rehearsing ? NO_MOVES : { lines: caseOf(t.content)?.moves || null, onTry: tryMove, onExplain: explainMove }}>
                  <Rich text={text} onLesson={() => onLesson?.(full)} />
                </MovesContext.Provider>
              )}
              {qs.length > 0 && <Diagnosis voice={voice} qs={qs} active={i === lastAssistant && i === msgs.length - 1 && !busy} onSend={ask} onSkip={() => ask('Please skip the questions and give me your advice with what you know so far, and tell me what you assumed.')} />}
              <PlayButton voice={voice} text={lessonsAsText(text, modules)} />
              {i === lastPlan && <Rate rated={t.rated} onRate={(r, why) => rate(i, r, why)} />}
              {i === lastPlan && (
                <NextStep busy={busy} hasPrep={!!chat.prep} prepOld={prepOld} onRehearse={() => rehearse(chat)} onPrep={() => (chat.prep && !prepOld ? setScreen('prep') : makePrep(chat))} onAsk={() => inputRef.current?.focus()} />
              )}
            </div>
          )
        })}
        {busy === 'reply' && <div className={'coach-msg assistant' + (rehearsing ? ' counterpart' : '')}>{live ? <Rich text={rehearsing ? live : splitQuestions(stripCase(live)).text} /> : <p className="muted coach-thinking">{rehearsing && !msgs.length ? 'Setting the scene…' : 'Thinking…'}</p>}</div>}
        {busy === 'debrief' && <div className="coach-msg assistant"><p className="muted coach-thinking">Writing your debrief…</p></div>}
        {rehearsing && !busy && learnerTurns > 0 && !hasDebrief && (
          <div className="coach-actions">
            {chat.ended && <p className="small muted">The conversation has ended.</p>}
            <button type="button" className="btn btn-primary btn-sm" onClick={debrief}>{chat.ended ? 'Get my debrief' : 'End and get my debrief'}</button>
          </div>
        )}
        {rehearsing && hasDebrief && parent && (() => {
          const replay = msgs.filter((m) => m.role === 'debrief').at(-1)?.report?.replay
          return (
            <div className="coach-actions">
              {replay && <button type="button" className="btn btn-primary btn-sm" disabled={!!busy} title={replay.why || undefined} onClick={() => beginSpar(parent, { ...setupOf(chat), focus: 'moment', moment: replay.moment })}>Practise this moment again</button>}
              <button type="button" className={'btn btn-sm' + (replay ? '' : ' btn-primary')} disabled={!!busy} onClick={() => rehearse(parent, setupOf(chat))}>Spar again</button>
              <button type="button" className="btn btn-sm" onClick={() => openChat(parent.id)}>Back to the HIT Mentor chat</button>
              {replay && <p className="small muted" style={{ margin: 0, flexBasis: '100%' }}>Moment to practise: {replay.moment}</p>}
            </div>
          )
        })()}
        {err && <p className="small coach-err" role="alert">{err}</p>}
        {!busy && learnerTurns > 0 && <ChatExport chat={chat} modules={modules} user={user} />}
        <MicNote voice={voice} />
      </>
    )

  const canType = sample && !showPaywall && screen === 'chat' && !(rehearsing && (chat.ended || hasDebrief))
  return (
    <aside className={'coach-panel fade-in' + (full ? ' full' : '')} aria-label="HIT Mentor" hidden={hidden}>
      <header className="coach-head">
        <div className="coach-title-row">
          <div>
            <span className="eyebrow">{isLive ? 'Premium' : 'Premium · prototype'}</span>
            <h3>HIT Mentor</h3>
          </div>
          <button className="btn btn-sm" onClick={() => { stopHandsFree(); voice.stopSpeaking(); onClose() }} aria-label="Close HIT Mentor">Close</button>
        </div>
        <div className="coach-tools">
          {sample && !showPaywall && <>
            <button type="button" className={'btn btn-sm coach-chats-btn' + (screen === 'list' ? ' on' : '')} onClick={() => setScreen(screen === 'list' ? 'chat' : 'list')}>Chats</button>
            <button type="button" className="btn btn-sm coach-new-btn" onClick={newChat} aria-label="New chat">+ New</button>
            <button type="button" className={'btn btn-sm' + (screen === 'profile' ? ' on' : '')} onClick={() => setScreen(screen === 'profile' ? 'chat' : 'profile')} aria-label="About you (HIT Mentor profile)">About you</button>
          </>}
          <button type="button" className={'btn btn-sm' + (screen === 'guide' ? ' on' : '')} onClick={() => setScreen(screen === 'guide' ? 'chat' : 'guide')} aria-label="How to use HIT Mentor" title="How to use HIT Mentor"><span aria-hidden="true" style={{ fontWeight: 700 }}>?</span></button>
          {sample && <VoiceToggle voice={voice} voiceLabel={rehearsing ? 'Other side' : 'Mentor'} />}
          <button type="button" className="btn btn-sm coach-full-btn" onClick={toggleFull} aria-pressed={full} aria-label={full ? 'Exit full screen' : 'Full screen'} title={full ? 'Exit full screen' : 'Full screen'}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}</svg>
          </button>
        </div>
      </header>
      <div className="coach-wrap">
        {full && sample && !showPaywall && <div className="coach-side">{list}</div>}
        <div className="coach-main">
          <div className="coach-body" ref={bodyRef}>{body}</div>
          {sample && !showPaywall && <PlanNote />}
          {canType && handsFree && <p className="small hands-free-status" role="status">{voice.listening ? (quiet ? `Sending in ${quiet}… (keep talking to carry on)` : (hint ? hint + ' ' : '') + `Listening… speak now. Your message is sent after a ${PAUSE_LABEL} pause, or tap Send now.` + ' To stop hands-free, tap the microphone.') : voice.transcribing ? 'Writing down what you said…' : voice.speaking ? (rehearsing ? 'The other side is speaking…' : 'HIT Mentor is speaking…') : busy ? 'Thinking…' : hint || 'Hands-free is on.'}</p>}
          {canType && !handsFree && hint && <p className="small muted" role="status">{hint}</p>}
          {canType && (
            <form className="coach-input" onSubmit={(e) => { e.preventDefault(); ask(draft) }}>
              <textarea ref={inputRef} rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={voice.listening ? 'Listening… speak now' : voice.transcribing ? 'Writing down what you said…' : rehearsing ? 'Your reply to the other side…' : 'Ask about a negotiation or a conflict…'}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(draft) } }} aria-label={rehearsing ? 'Your reply' : 'Your question'} />
              {!busy && (draft || voice.listening || voice.transcribing) && <ClearButton listening={voice.listening || voice.transcribing} onClick={() => { voice.cancelListen(); setDraft('') }} />}
              <MicButton voice={voice} disabled={!!busy} onText={setDraft} onFinal={heard} verbatim measure={rehearsing}
                {...(handsFree ? { onStop: stopHandsFree, stopLabel: 'Stop hands-free' } : {})} />
              {busy ? <button type="button" className="btn btn-sm" onClick={() => ctl.current?.abort()}>Stop</button>
                : handsFree && voice.listening ? <button type="button" className="btn btn-primary btn-sm" onClick={() => voice.endTurn()}>Send now</button>
                : <button className="btn btn-primary btn-sm" disabled={!draft.trim()}>Send</button>}
            </form>
          )}
          {canType && voice.canListen && <div className="coach-fine coach-hands-free">
            {voice.canSpeak && <HandsFreeToggle on={handsFree} onClick={toggleHandsFree} title="Talk it through like a phone call: HIT Mentor's reply is read aloud, then the microphone opens and your message is sent when you stop talking. Each message counts as one HIT Mentor message." />}
            <span>Speaking instead of typing? <MicTestButton className="linklike" label="Test your microphone first" /></span>
          </div>}
          {micCheck}
          <p className="coach-fine">HIT Mentor is based on the course modules. Your chats are saved to your account; copy or download one from the buttons under it, or delete it under Chats. Educational guidance, not legal, financial or psychological advice.</p>
        </div>
      </div>
    </aside>
  )
}
