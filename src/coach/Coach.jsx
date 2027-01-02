import { unemphasise } from './stage.js'
import { FEEDBACK_TERMS } from '../content/feedback-terms.js'
import { course as COURSE } from '../content/course.js'
import { isLive } from '../platform/backend.js'
import { makeServerSample } from './serverSample.js'
import { buildMentorInput, JSON_ONLY } from './mentorInput.js'
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../App.jsx'
import { Icon } from '../ui/icons.jsx'
import { flatSteps } from '../platform/progress.js'
import { Md } from '../ui/md.jsx'
import { buildChunks, retrieve, formatExcerpts, library } from './knowledge.js'
import { SPAR_RULES, FEEDBACK_PROMPT, pacingNote } from './prompts.js'
import { numberLedger } from './ledger.js'
import { lessonOf } from './lessons.js'
import { moveOf } from './moves.js'
import { MOVE_LETTERS, SKILL_LETTERS, letterWord } from '../content/hit-method.js'
import { HitLetter } from '../ui/HitMethod.jsx'
import { CoachPanel } from './CoachPanel.jsx'
import { SAFETY_TOKEN } from './safetyToken.js'
import { scenariosFor, scenarioById, baseScenarioId, designTag } from './scenarios.js'
import { L1Skills, L1Debrief, GradedCard } from './level1/Level1Report.jsx'
import { RouteCard } from './RouteCard.jsx'
import { ModelTalkCard } from './ModelTalk.jsx'
import { L1_SPAR_RULES, l1TurnNote, L1_MARK_PROMPT } from './level1/prompts.js'
import { numberLines, markOnceL1, combineL1 } from './level1/marking.js'
import { StyleGate, StyleCard, StyleGapNote, counterpartStyle } from './StyleGap.jsx'
import { hasStyleProfile } from '../content/style-profile.js'
import { useVoice, SPEEDS, PAUSE_MS, PAUSE_LABEL, voiceTiming } from './voice.js'
import { isEcho } from './echo.js'
import { useKeepAwake } from './keepAwake.js'
import MicCheck, { MicTestButton, useMicGate } from '../activities/MicCheck.jsx'
import { needsMicCheck } from '../activities/micAnalysis.js'
import { practiceTurn, practiceScore, practiceSessions, askHint, prepHint, practiceOnlyList } from './practiceApi.js'
import { combineVoice, readings, raisedVoice, raisedVoiceText, RAISED_NOTE } from '../activities/speechMetrics.js'
import { wakeAudio } from '../activities/audioShared.js'
import { TALK_MINUTES, WRAP_MINUTES, timeLeftMs, timeUp } from './clock.js'
import { SKILLS, PASS_SCORE, PASS_MIN_SKILL, MIN_SKILLS, MIN_TURNS, TARGET_TURNS, WARN_TURNS, LIMIT_TURNS, LEVELS, RANKS, levelOpen, currentRank, computeScore, practiceSummary, rtGuide, fmtScore, rolePlaysFor, MAX_TOKENS_PER_ROLEPLAY, REPORT_TOKENS, MIN_REPORT_TURNS, HINT_POINTS, HINTS_MAX } from './scoring.js'
import { ARENA_TOKENS } from '../content/pricing.js'
import { dropFragment } from './clip.js'
import { useCoachPlan, usedOneMessage, usedOnePractice, coachLocked, arenaLocked, CoachPaywall, PlanNote, PracticeCounter, useMentorOn, TopUpCard, ArenaUnlockCard, useArenaAccess, refreshCoachPlan } from './plan.jsx'

const MicIcon = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
const SpeakerIcon = ({ off }) => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" />{off ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}</svg>

// Voice replies on/off, shown when the browser can speak.
const PersonIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </svg>
)

export function VoiceToggle({ voice, voiceLabel }) {
  if (!voice.canSpeak) return null
  return (
    <>
    <button type="button" className={'btn btn-sm voice-toggle' + (voice.voiceOn ? ' on' : '')} aria-pressed={voice.voiceOn}
      onClick={() => { if (voice.voiceOn) voice.stopSpeaking(); voice.setVoiceOn(!voice.voiceOn) }}>
      <SpeakerIcon off={!voice.voiceOn} /> {voice.voiceOn ? 'Voice on' : 'Voice off'}
    </button>
    {voice.voiceOn && (
      <div className="voice-pick" role="radiogroup" aria-label="Speaking speed">
        <span className="voice-pick-label">Speed</span>
        {SPEEDS.map((x) => (
          <button key={x.rate} type="button" role="radio" aria-checked={voice.rate === x.rate} className={'voice-pick-opt' + (voice.rate === x.rate ? ' on' : '')}
            onClick={() => voice.setRate(x.rate)}>{x.label}</button>
        ))}
      </div>
    )}
    {voice.canChooseVoice && voice.voiceOn && (
      <div className="voice-pick" role="radiogroup" aria-label={voiceLabel || 'Which voice to hear'}>
        <span className="voice-pick-label">{voiceLabel || 'Voice'}</span>
        {[['female', 'Female'], ['male', 'Male']].map(([g, label]) => (
          <button key={g} type="button" role="radio" aria-checked={voice.gender === g} className={'voice-pick-opt' + (voice.gender === g ? ' on' : '')}
            onClick={() => { if (voice.gender !== g) { voice.stopSpeaking(); voice.setGender(g) } }}>
            <PersonIcon /> {label}
          </button>
        ))}
      </div>
    )}
    </>
  )
}
// Seconds a learner needs to read a line shown only as text (about 240 words a minute).
const readingSecs = (line) => (String(line || '').match(/\S+/g) || []).length / 4
// Hands-free waits this long for the learner to start speaking before it stops listening.
const HANDS_FREE_WAIT_MS = 60000
// The first spoken turn in a browser starts with the microphone test (see activities/MicCheck.jsx).
// onStop: what a tap does while listening (default: end the turn). verbatim: keep fillers and sounds.
export function MicButton({ voice, onText, onFinal, disabled, measure = false, context, onStop, verbatim = false, stopLabel = 'Stop listening', glow = false }) {
  const [gate, micCheck] = useMicGate()
  if (!voice.canListen) return (
    <button type="button" className="btn btn-sm mic-btn off" disabled={disabled} aria-label="How to speak instead of typing" onClick={() => voice.dictationTip()}><MicIcon /></button>
  )
  const go = () => voice.listen(onText, onFinal, undefined, { measure, verbatim, context: typeof context === 'function' ? context() : context })
  return (
    <>
      <button type="button" className={'btn btn-sm mic-btn' + (voice.listening ? ' listening' : '') + (glow ? ' glow' : '')} disabled={disabled || voice.transcribing}
        aria-label={voice.listening ? stopLabel : 'Speak instead of typing'} title={voice.listening ? stopLabel : undefined} aria-pressed={voice.listening}
        onClick={() => (voice.listening ? (onStop || go)() : gate(go))}><MicIcon /></button>
      {micCheck}
    </>
  )
}
// A voice note with the microphone test next to it (shown when a spoken turn did not come through).
export function MicNote({ voice }) {
  if (!voice.micNote) return null
  return <p className="small muted">{voice.micNote} {voice.canListen && <MicTestButton className="linklike small" label="Test your microphone" />}</p>
}
// Empties the reply box, or drops a spoken turn that is still being heard ("Start over").
export function ClearButton({ listening, onClick }) {
  return <button type="button" className="btn btn-sm input-clear" onClick={onClick} aria-label={listening ? 'Start over: drop what you said' : 'Clear the box'}>{listening ? 'Start over' : 'Clear'}</button>
}
export function PlayButton({ voice, text }) {
  if (!voice.canSpeak) return null
  return <button type="button" className="play-btn" onClick={() => voice.speak(text)} aria-label="Read this reply aloud"><SpeakerIcon /> Listen</button>
}

// ---- Shared plumbing -------------------------------------------------------

let kbCache = null
export function useKb() {
  const { modules } = useApp()
  return useMemo(() => (kbCache ||= { ...buildChunks(modules), library: library(modules) }), [modules])
}

// Resolves the page's "ask Claude" function, or null where the viewer can't run it (e.g. outside claude.ai).
export function useSample() {
  const [state, setState] = useState({ ready: false, sample: null })
  useEffect(() => {
    let live = true
    // Live website: our own coach server. claude.ai preview: the page's `sample` capability.
    if (isLive) { setState({ ready: true, sample: makeServerSample() }); return }
    const c = typeof window !== 'undefined' ? window.claude : null
    if (!c?.use) { setState({ ready: true, sample: null }); return }
    c.use('sample').then((s) => live && setState({ ready: true, sample: s || null })).catch(() => live && setState({ ready: true, sample: null }))
    return () => { live = false }
  }, [])
  return state
}

// HIT Mentor: mentor(kind, data, opts) -> { text, safety } (or the parsed object for 'prep' and 'voice').
// Live site: the server builds the prompt. claude.ai preview: the same builder runs here (mentorInput.js).
export function useMentor() {
  const { ready, sample } = useSample()
  const { modules, owned } = useApp()
  const kb = useKb()
  const mentor = useMemo(() => {
    if (!sample) return null
    if (sample.mentor) return sample.mentor
    return async (kind, data, opts = {}) => {
      const built = buildMentorInput(kind, data, { modules, kb, owned })
      if (built.error) throw Object.assign(new Error(built.error), { code: 'bad_request' })
      if (built.json) return sample.json(built.prompt.slice(0, -JSON_ONLY.length), opts)
      return sample(built.messages || built.prompt, opts)
    }
  }, [sample, modules, kb, owned])
  return { ready, mentor }
}

const ERRORS = {
  not_granted: 'The AI needs your permission to use Claude. Reload the page and choose Allow to try again.',
  sampling_disabled: 'Claude is not available for this account.',
  rate_limited: 'The AI is busy. Please wait a minute and try again.',
  session_expired: 'Your session has expired. Please sign in to claude.ai again.',
  refused: 'The AI can\'t help with that. Try rephrasing your question.',
  network: 'Connection problem. Please check your internet and try again.',
}
// Server says the free messages are used up: switch the coach to the subscribe card.
export const noteError = (e) => { if (e?.code === 'needs_subscription') coachLocked(); if (e?.code === 'needs_tokens') arenaLocked(); if (e?.code === 'needs_arena') refreshCoachPlan() }
export const errorText = (e) => (isLive && e?.message && e.code !== 'cancelled' ? e.message : ERRORS[e?.code]) || 'Something went wrong. Please try again.'

// A lesson token from the coach ([[m5/l3-what]]) becomes a link to that page.
// Modules the learner doesn't own open the unlock page instead. Unknown tokens are dropped.
export function LessonLink({ id, onOpen }) {
  const { modules, owned, go } = useApp()
  const l = lessonOf(modules, id)
  if (!l) return null
  const open = owned.has(l.moduleId)
  return (
    <a className={'coach-lesson' + (open ? '' : ' locked')} href={open ? `#/module/${l.moduleId}/${l.stepId}` : `#/checkout/${l.moduleId}`}
      title={open ? `Open "${l.page}"` : 'Unlock this module'}
      onClick={(e) => { e.preventDefault(); onOpen?.(); open ? go('module', { moduleId: l.moduleId, stepId: l.stepId }) : go('checkout', { choice: l.moduleId }) }}>
      {!open && <Icon.lock width="13" height="13" aria-hidden="true" style={{ verticalAlign: '-1px', marginRight: '.2rem' }} />}{l.label}{!open && <span className="sr-only"> (locked: opens the unlock page)</span>}
    </a>
  )
}
// Lesson tokens ([[m5/l3-what]]) and move tokens ([[move:allegation-assessment]]) in one pass.
const ANY_TOKEN = /\[\[\s*(m\d\/[a-z0-9-]+|move:[a-z0-9-]+)\s*\]\]/g
const HAS_LESSON = /\[\[\s*m\d\//

// What a reply's move chips can use: the learner's own line per move (from the hidden case file)
// and a way to start practising a move in the chat.
export const MovesContext = createContext({ lines: null, onTry: null, onExplain: null })

// Under the Arena skill bars: the H.I.T. letter to train next, from the lowest-scored skill.
// Display only: the scoring rubric is unchanged (src/coach/scoring.js).
function NextLetter({ skills }) {
  const scored = SKILLS.map((k) => ({ k, s: skills.get(k.id)?.score })).filter((x) => x.s)
  if (scored.length < 2) return null
  const low = scored.reduce((a, b) => (b.s < a.s ? b : a))
  if (scored.every((x) => x.s === low.s)) return null
  const l = (SKILL_LETTERS[low.k.id] || [])[0]
  if (!l) return null
  return <p className="small" style={{ margin: 0 }}><HitLetter l={l} size="s" /> <b>Your next letter to train: {letterWord(l)}.</b> "{low.k.name}" scored lowest in this role-play.</p>
}

// A course move named in a reply: a chip that opens a mini lesson. Layer 1 is the plain words in the
// plan; the card is layer 2 (what, why, your line, try it); the module lesson is layer 3.
function MoveChip({ id, open, onToggle }) {
  const m = moveOf(id)
  if (!m) return null
  return <button type="button" className={'coach-move' + (open ? ' open' : '')} aria-expanded={open} onClick={onToggle}
    title={open ? 'Hide the explanation' : `What is ${m.name}?`}>{MOVE_LETTERS[id] && <HitLetter l={MOVE_LETTERS[id]} size="s" title={`A ${letterWord(MOVE_LETTERS[id])} move`} />}{m.name}</button>
}
export function MoveCard({ id, onClose, onLesson }) {
  const { lines, onTry, onExplain } = useContext(MovesContext)
  const m = moveOf(id)
  if (!m) return null
  const mine = lines && typeof lines[id] === 'string' ? lines[id].trim() : ''
  // A pattern to spot (e.g. a counterfeit yes): how to recognise it, then HIT Mentor explains it for this situation.
  const spot = m.kind === 'spot'
  return (
    <span className="coach-move-card" role="region" aria-label={m.name}>
      <span className="coach-move-name">{MOVE_LETTERS[id] && <HitLetter l={MOVE_LETTERS[id]} size="s" />}{m.name}{MOVE_LETTERS[id] && <span className="small muted"> · a {letterWord(MOVE_LETTERS[id])} move in the H.I.T. Method</span>}</span>
      <span className="coach-move-row"><b>What it is</b> {m.what}</span>
      {spot ? <span className="coach-move-row"><b>How to spot it</b> {m.spot}</span> : <span className="coach-move-row"><b>Why it works</b> {m.why}</span>}
      {mine && <span className="coach-move-row mine"><b>{spot ? 'In your situation' : 'Your line'}</b> {mine}</span>}
      {!spot && <span className="coach-move-row"><b>Try it</b> {m.tryIt}</span>}
      <span className="coach-move-foot">
        {spot
          ? onExplain && <button type="button" className="btn btn-primary btn-sm" onClick={() => { onClose(); onExplain(m.name) }}>Explain it for my situation</button>
          : onTry && <button type="button" className="btn btn-primary btn-sm" onClick={() => { onClose(); onTry(m.name) }}>Try it with HIT Mentor</button>}
        <span className="small">Go deeper: <LessonLink id={m.lesson} onOpen={onLesson} /></span>
      </span>
    </span>
  )
}

// A lesson token becomes a link to that page, a move token a chip whose card opens below the line.
// Unknown tokens are dropped. "(… [[move:x]])" loses its brackets: the chip stands on its own.
export function WithLessons({ text, onLesson }) {
  const [openId, setOpenId] = useState(null)
  if (!/\[\[/.test(text)) return <Md text={text} />
  text = text.replace(/\s*\(\s*(\[\[\s*move:[a-z0-9-]+\s*\]\])\s*\)/g, ' $1')
  const out = []
  let last = 0, m, i = 0
  ANY_TOKEN.lastIndex = 0
  while ((m = ANY_TOKEN.exec(text))) {
    if (m.index > last) out.push(<Md key={i++} text={text.slice(last, m.index)} />)
    const id = m[1].startsWith('move:') ? m[1].slice(5) : null
    out.push(id ? <MoveChip key={i++} id={id} open={openId === id} onToggle={() => setOpenId((o) => (o === id ? null : id))} /> : <LessonLink key={i++} id={m[1]} onOpen={onLesson} />)
    last = m.index + m[0].length
  }
  // A half-streamed token ("[[m5/l3-") stays hidden until it is complete.
  const rest = text.slice(last).replace(/\[\[[^\]]*$/, '')
  if (rest) out.push(<Md key={i++} text={rest} />)
  if (openId) out.push(<MoveCard key="card" id={openId} onClose={() => setOpenId(null)} onLesson={onLesson} />)
  return out
}

// "How I read this": the coach's reading of the situation by field, with the lens to start with highlighted.
const FIELD_OF = { self: 'People', other: 'People', relationship: 'People', issue: 'Problem', process: 'Problem', context: 'Environment', system: 'Environment' }
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1)
function ReadCard({ items, onLesson }) {
  const rows = items.map((x) => x.match(/^\s*\**\s*(People|Problem|Environment|Start with)\s*\**\s*:\s*\**\s*(.*)$/i)).filter(Boolean)
  const start = rows.find((r) => /^start/i.test(r[1]))
  const lens = start && Object.keys(FIELD_OF).find((k) => new RegExp('^\\W*' + k + '\\b', 'i').test(start[2]))
  const hot = lens && FIELD_OF[lens]
  // The field to start with carries the "Start here" note; the lens word stays as a label for course learners.
  const why = lens ? start[2].replace(new RegExp('^\\W*' + lens + '\\b[\\s.,:;–-]*', 'i'), '').replace(/^because\s+/i, '') : ''
  return (
    <div className="coach-read">
      <span className="eyebrow">How I read this</span>
      {rows.filter((r) => !/^start/i.test(r[1])).map((r, k) => {
        const field = r[1][0].toUpperCase() + r[1].slice(1).toLowerCase()
        const isHot = field === hot
        return (
          <div key={k} className={'coach-read-row' + (isHot ? ' hot' : '')}>
            <b>{field}{isHot && <span className="coach-read-tag">Start here</span>}</b>
            <span>
              <WithLessons text={cap(r[2])} onLesson={onLesson} />
              {isHot && why && <span className="coach-read-why"><b>{cap(lens)}:</b> <WithLessons text={cap(why)} onLesson={onLesson} /></span>}
            </span>
          </div>
        )
      })}
      {start && !hot && <div className="coach-read-start"><b>Start with</b><span><WithLessons text={start[2]} onLesson={onLesson} /></span></div>}
    </div>
  )
}

// Coach replies use **bold**, "- " bullets and "1. " steps only, plus lesson and move tokens.
export function Rich({ text, onLesson }) {
  const blocks = []
  let list = null
  const flush = () => { if (list) { blocks.push(list); list = null } }
  for (const line of String(text).split('\n')) {
    const ol = /^\s*\d+[.)]\s+/.test(line)
    if (ol || /^\s*[-•]\s+/.test(line)) {
      const kind = ol ? 'ol' : 'ul'
      if (list && list.kind !== kind) flush()
      // A numbered list keeps the coach's own numbers, so "Step 6" still matches when a plan is split into phases.
      ;(list ||= { kind, items: [], start: ol ? parseInt(line, 10) || 1 : undefined }).items.push(line.replace(/^\s*(\d+[.)]|[-•])\s+/, ''))
      continue
    }
    flush()
    if (line.trim()) blocks.push({ p: line })
  }
  flush()
  // A "How I read this" label followed by its bullets becomes the reading card; a "Translation" list gets its own style.
  const label = (b, re) => b?.p && re.test(b.p.trim())
  const shaped = []
  for (let k = 0; k < blocks.length; k++) {
    const b = blocks[k], next = blocks[k + 1]
    if (label(b, /^\*\*How I read this\*\*:?$/i) && next?.kind === 'ul') { shaped.push({ read: next.items }); k++; continue }
    if (label(b, /^\*\*Translation\*\*:?$/i) && next?.kind === 'ul') { shaped.push(b, { ...next, cls: 'coach-translate' }); k++; continue }
    shaped.push(b)
  }
  return shaped.map((b, i) => b.read
    ? <ReadCard key={i} items={b.read} onLesson={onLesson} />
    : b.items
      ? <b.kind key={i} className={b.cls} start={b.start > 1 ? b.start : undefined}>{b.items.map((x, j) => <li key={j}><WithLessons text={x} onLesson={onLesson} /></li>)}</b.kind>
      : <p key={i} className={/^Review:/.test(b.p) ? 'coach-review' : HAS_LESSON.test(b.p) ? 'coach-pointer' : /^\*\*[^*]+\*\*:?\s*$/.test(b.p.trim()) ? 'coach-label' : ''}><WithLessons text={b.p} onLesson={onLesson} /></p>)
}

export function Unavailable() {
  return <p className="small muted coach-off">HIT Mentor works when the course is opened on claude.ai. In this view it is switched off.</p>
}

export const SUGGESTIONS = [
  'I need to ask my manager for a pay rise next week.',
  'A key supplier wants to raise prices by 15%.',
  'My business partner and I keep arguing about priorities.',
  'How do I respond to "this is our final offer"?',
]
// The company edition starts with a workplace example instead of the pay rise.
export const suggestionsFor = (edition) => (edition === 'company'
  ? ['I need to push back on a deadline my manager just set.', ...SUGGESTIONS.slice(1)]
  : SUGGESTIONS)

// ---- Ask the coach (side panel) --------------------------------------------

export function CoachLauncher() {
  const { user, paid, view, modules, progress } = useApp()
  const [open, setOpen] = useState(false)
  const [mini, setMini] = useState(false) // tucked away while the learner reads a lesson; the chat is kept
  const [subscribe, setSubscribe] = useState(false)
  const [seed, setSeed] = useState(null)
  const mentorOn = useMentorOn()
  useEffect(() => {
    // An "open-coach" event may carry a draft message (e.g. "review my H.I.T. plan"); it waits in the
    // input box until the learner presses Send.
    const h = (e) => { setSubscribe(false); setMini(false); setOpen(true); if (e?.detail?.draft) setSeed({ text: e.detail.draft, at: Date.now() }) }
    const s = () => { setSubscribe(true); setMini(false); setOpen(true) }
    window.addEventListener('open-coach', h)
    window.addEventListener('coach-subscribe', s)
    return () => { window.removeEventListener('open-coach', h); window.removeEventListener('coach-subscribe', s) }
  }, [])
  if (!user || !paid || !mentorOn) return null // HIT Mentor set aside for now (useMentorOn)
  // On other screens (e.g. the unlock page a lesson link leads to) the chat stays open behind the scenes.
  const here = ['dashboard', 'module', 'practice'].includes(view.name)
  if (!here && !open) return null
  // Where the learner is, so the coach can include that page.
  let ctx = {}
  if (view.name === 'module' && progress.last?.moduleId && modules[progress.last.moduleId]) {
    const m = modules[progress.last.moduleId]
    const st = flatSteps(m).find((s) => s.id === progress.last.stepId)
    ctx = { moduleId: m.id, stepId: st?.id, where: `Module ${m.number} (${m.title}), page "${st?.title || ''}"` }
  }
  return (
    <>
      {here && (!open || mini) && <button className="coach-fab" onClick={() => { setMini(false); setOpen(true) }} aria-label={mini ? 'Back to your HIT Mentor chat' : 'Ask HIT Mentor'}><span className="coach-dot" aria-hidden="true">AI</span> {mini ? 'Back to HIT Mentor' : 'Ask HIT Mentor'}</button>}
      {open && <CoachPanel ctx={ctx} subscribe={subscribe} seed={seed} hidden={!here || mini} onClose={() => { setMini(false); setOpen(false) }}
        onLesson={(full) => { if (full || window.matchMedia?.('(max-width: 640px)').matches) setMini(true) }} />}
    </>
  )
}

// ---- Live sparring partner -------------------------------------------------

export function Spar({ scenarioId, compact }) {
  const sc = scenarioById(scenarioId)
  const kb = useKb()
  const { ready, sample } = useSample()
  const { practice, recordPractice, admin } = useApp()
  const [speed, setSpeed] = useState(null) // admins only: where the wait after the last turn went
  const [reportDone, setReportDone] = useState(false) // the bar shows 100% for a moment before the report
  const [reportSpeed, setReportSpeed] = useState(null) // admins only: where the wait for the report went
  const [turns, setTurns] = useState(null) // null = not started
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState('')
  const [ended, setEnded] = useState(false)
  const [waitingOn, setWaitingOn] = useState(false) // a safety note or card waits for its button
  const [noScore, setNoScore] = useState(false) // ended for safety: no report, no score, never a fail
  const [report, setReport] = useState(null)
  const [score, setScore] = useState(null)
  const [reporting, setReporting] = useState(false)
  const [err, setErr] = useState('')
  const [handsFree, setHandsFree] = useState(false)
  const [paused, setPaused] = useState(false) // hands-free paused after a minute of silence
  const [hint, setHint] = useState('')
  const [quiet, setQuiet] = useState(0) // hands-free: seconds left before a paused turn is sent
  const ctl = useRef(null)
  const end = useRef(null)
  const session = useRef(null) // the server's id for this role-play
  const { practiceLocked } = useCoachPlan()
  const arenaAccess = useArenaAccess()
  const locked = !arenaAccess || practiceLocked
  const voice = useVoice({ alt: true, natural: sc.counterpart.voices ? { voices: sc.counterpart.voices, style: sc.counterpart.style } : null })
  const voiceOn = useRef(false); voiceOn.current = voice.voiceOn
  const hf = useRef(false); hf.current = handsFree
  const sendRef = useRef(null)
  const heardRef = useRef(null)
  const spoken = useRef(null) // how the words now in the box were spoken (kept for the score when they are sent)
  const inputRef = useRef(null)
  const sending = useRef(false) // blocks a second send before the first has finished (state updates arrive too late)
  const endedRef = useRef(false); endedRef.current = ended
  const turnsRef = useRef(null); turnsRef.current = turns
  useEffect(() => () => ctl.current?.abort(), [])
  const history = practice.filter((a) => baseScenarioId(a.scenario_id) === baseScenarioId(sc.id))
  const saved = useSavedRolePlays(sc, `${report ? 'r' : ''}${turns ? 't' : ''}`)
  const lastScored = saved?.find((x) => x.attempt?.report)

  // Hands-free: after the counterpart has spoken, the microphone opens by itself, and the learner's
  // turn is sent as soon as they stop talking.
  function listenNext(keepHint = false) {
    if (!hf.current || endedRef.current || !voice.canListen) return
    if (!keepHint) setHint('')
    setQuiet(0); setPaused(false)
    voice.listen(setDraft, (t, d, x) => heardRef.current(t, d, x), () => { setHint(''); setPaused(true) }, { auto: true, measure: true, verbatim: true, onQuiet: setQuiet, context: sttContext(), nothingMs: HANDS_FREE_WAIT_MS, onStart: () => { if (readyAt.current) readyAt.current = performance.now(); const c = cueOnMic.current; cueOnMic.current = null; c?.() } })
  }
  // A spoken turn goes into the box first, so the learner can fix or delete a slip before sending it
  // (in hands-free mode it is sent straight away, as the learner chose).
  // A turn that is really the character's own line coming back (an echo) is never sent.
  // Only checked when the character's voice was playing while the turn was recorded: a learner mirroring
  // the character's exact words, even a whole line, must always get through (Raad, 2 January 2027).
  function heard(t, d, x) {
    voice.setVoiceOn(true); voiceOn.current = true
    const lastLine = [...(turnsRef.current || [])].reverse().find((m) => m.role === 'assistant')?.content || ''
    if (x?.overlap && isEcho(t, lastLine)) {
      setDraft(''); spoken.current = null
      setHint(`That sounded like ${sc.counterpart.name}'s own line coming back through your microphone, so it wasn't sent. Please say your reply again.`)
      if (hf.current) setTimeout(() => latest.current.listenNext(true), 50)
      return
    }
    if (hf.current) return sendRef.current(t, d)
    setDraft(t); spoken.current = d
    setTimeout(() => inputRef.current?.focus(), 0)
  }
  // Clear: empties the box; while the microphone is listening it drops what was said so far and
  // (in hands-free mode) starts listening again.
  function clearTurn() {
    const was = voice.listening || voice.transcribing
    voice.cancelListen(); setDraft(''); spoken.current = null; setHint('')
    if (was && hf.current) setTimeout(listenNext, 50)
  }
  // Helps the speech service with names and numbers: the scenario and the counterpart's last lines.
  function sttContext() {
    const said = (turnsRef.current || []).filter((t) => t.role === 'assistant').slice(-2).map((t) => t.content).join(' ')
    const facts = (sc.background || []).flatMap((b) => b.items).join(' ')
    return `${sc.title}. ${sc.brief} ${facts} ${sc.counterpart.name} (${sc.counterpart.role}) just said: ${said}`.slice(-1400)
  }
  // Response time. The clock starts when the learner can really answer: when the character's voice has
  // finished (in hands-free, when the microphone has opened), or, for a line that was only shown as text,
  // when it appeared, less the time it takes to read it. It stops when the learner starts speaking or typing.
  // Spoken and typed answers are judged against different limits on the server (mode).
  const readyAt = useRef(0), typedAt = useRef(0), readAllow = useRef(0)
  function yourTurn(heard = false, line = '') {
    readyAt.current = performance.now(); typedAt.current = 0
    readAllow.current = heard ? 0 : readingSecs(line)
  }
  function waitOf(delivery) {
    const mode = delivery?.startedAt ? 'voice' : 'text'
    const startAt = delivery?.startedAt || typedAt.current
    if (!readyAt.current || !startAt || startAt < readyAt.current) return null
    const secs = Math.max(0, (startAt - readyAt.current) / 1000 - readAllow.current)
    return { wait: Math.round(secs * 10) / 10, mode }
  }
  // Runs when a reply has been spoken. It may come from an older render (the reply started speaking before
  // the screen updated), so it calls the newest listenNext, which sees the current microphone state.
  const latest = useRef({}); latest.current = { yourTurn, listenNext }
  function afterSpeech() { latest.current.yourTurn(true); latest.current.listenNext() }
  function say(text) {
    if (voiceOn.current) voice.speak(text, afterSpeech)
    else { yourTurn(false, text); listenNext() }
  }

  // Start (Raad, 13 December 2026): nothing is said until the learner is set up. With voice, a set-up card
  // comes first (microphone test if due, hands-free or not, a quiet room); then a 3-2-1
  // countdown, during which the character's voice is prepared so it starts as the first line appears;
  // then a glowing pointer at the microphone shows it's the learner's turn (first line only).
  const [setup, setSetup] = useState(false)
  const [count, setCount] = useState(0)
  const [cue, setCue] = useState('')
  const cueTimer = useRef(0), countTimer = useRef(0), logRef = useRef(null)
  // Hands-free: "the microphone is on" is shown only once the recording really runs, so a first "um" said on
  // the cue isn't lost while the microphone is still opening (Raad, 30 December 2026).
  const cueOnMic = useRef(null)
  const resumeHandsFree = useRef(false) // hands-free was on when a safety note paused it
  const [countLabel, setCountLabel] = useState('')
  // The 3-2-1 countdown again, after a safety note (Raad, 1 January 2027), then `then`.
  function countdown(label, then) {
    let n = 3
    setCountLabel(label); setCount(n)
    clearInterval(countTimer.current)
    countTimer.current = setInterval(() => {
      n -= 1
      if (n > 0) return setCount(n)
      clearInterval(countTimer.current); setCount(0); setCountLabel('')
      then()
    }, 1000)
  }
  useEffect(() => () => { clearTimeout(cueTimer.current); clearInterval(countTimer.current) }, [])
  // Every new line shows up on screen (Raad, 1 January 2027: on phones the chat grew out of view). The
  // log scrolls itself to its newest line, unless the learner has scrolled up in it to re-read; and the
  // page moves so the log's bottom, with the hands-free line or reply box under it, stays in view.
  // While the reply box is focused the page is left alone: the phone keeps it above the keyboard.
  // Following the newest line works like a chat app (Raad, 2 January 2027). Once the learner scrolls up, the
  // chat stays where they put it, for as long as they like; it follows again only when they scroll back down to
  // the newest message. This holds for the chat box (stick) and for the page around it (pageStick). Sending a
  // reply, or starting again, brings both back to the newest line.
  const stick = useRef(true), pageStick = useRef(true)
  const userScrollAt = useRef(0) // when the learner last scrolled by hand (wheel, touch, keys, scrollbar)
  // Where the page rests while it follows: the log's bottom, with the reply box or hands-free line under it, on screen.
  const roomUnder = (vh) => Math.min(vh * 0.3, 190)
  const atNewest = () => {
    const log = logRef.current
    if (!log) return true
    const vh = window.visualViewport?.height || window.innerHeight
    return log.getBoundingClientRect().bottom <= vh - roomUnder(vh) + 24
  }
  useEffect(() => {
    if (!turns) return
    const mark = () => { userScrollAt.current = performance.now() }
    // Scrolling up lets go at once, before the page could pull back (wheel inside the chat box moves only the box).
    const wheel = (e) => { if (logRef.current?.contains(e.target)) return; mark(); if (e.deltaY < 0) pageStick.current = false }
    const keys = (e) => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key) && e.target === document.body) { mark(); if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) pageStick.current = false } }
    const bar = (e) => { if (e.target === document.documentElement) { mark(); pageStick.current = false } } // a press on the page's scrollbar
    // Only scrolling the learner did decides; the page's own moves (below) never count.
    // Up lets go; back down to the newest message picks it up again.
    let lastY = window.scrollY
    const moved = () => {
      const y = window.scrollY, up = y < lastY - 1
      lastY = y
      if (performance.now() - userScrollAt.current > 600) return
      if (up) pageStick.current = false
      else if (atNewest()) pageStick.current = true
    }
    const opts = { passive: true }
    window.addEventListener('wheel', wheel, opts); window.addEventListener('touchmove', mark, opts); window.addEventListener('keydown', keys, opts); window.addEventListener('mousedown', bar, opts); window.addEventListener('scroll', moved, opts)
    return () => { window.removeEventListener('wheel', wheel, opts); window.removeEventListener('touchmove', mark, opts); window.removeEventListener('keydown', keys, opts); window.removeEventListener('mousedown', bar, opts); window.removeEventListener('scroll', moved, opts) }
  }, [!!turns])
  function followLog(newLine) {
    const log = logRef.current
    if (!log) return
    if (stick.current) log.scrollTop = log.scrollHeight
    if (!pageStick.current || document.activeElement === inputRef.current) return
    const vh = window.visualViewport?.height || window.innerHeight
    const room = roomUnder(vh) // the hands-free line or reply box under the log
    const top = (document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0) + 8 // below the sticky top bar
    const r = log.getBoundingClientRect()
    // Move as little as needed: the log's bottom up to the room line, but never its top under the top bar.
    if (r.top < top || r.bottom > vh - room || (newLine && r.bottom < top + 120)) window.scrollBy(0, Math.min(r.top - top, r.bottom - (vh - room)))
  }
  // The learner's own reply (and a fresh start) brings the chat and the page back to the newest line.
  const lastRole = turns?.[turns.length - 1]?.role
  useEffect(() => {
    if (!turns) return
    if (lastRole === 'user' || count > 0) { stick.current = true; pageStick.current = true }
    const id = requestAnimationFrame(() => followLog(true))
    return () => cancelAnimationFrame(id)
  }, [turns, busy, count > 0])
  // Words arriving while a line is written (and cards opening) keep the newest text in view too.
  useEffect(() => {
    const log = logRef.current
    if (!turns || !log || typeof MutationObserver === 'undefined') return
    let frame = 0
    const mo = new MutationObserver(() => {
      if ((!stick.current && !pageStick.current) || frame) return
      frame = requestAnimationFrame(() => { frame = 0; followLog(false) })
    })
    mo.observe(log, { childList: true, subtree: true, characterData: true })
    return () => { mo.disconnect(); cancelAnimationFrame(frame) }
  }, [!!turns])
  // The screen stays on from the start of a role-play until it ends (Raad, 1 January 2027).
  useKeepAwake(!!turns && !ended && !report)
  function start() {
    voice.stopSpeaking(); voice.cancelListen()
    if (canHandsFree) return setSetup(true)
    begin(null)
  }
  function begin(mode) {
    setSetup(false)
    if (mode === 'handsfree') { setHandsFree(true); hf.current = true }
    else if (mode) { setHandsFree(false); hf.current = false }
    if (mode === 'handsfree' || mode === 'mic') { voice.setVoiceOn(true); voiceOn.current = true }
    voice.stopSpeaking()
    session.current = null
    resumeHandsFree.current = false
    setTurns([]); setEnded(false); endedRef.current = false; setWaitingOn(false); setNoScore(false); setReport(null); setScore(null); setErr(''); setHint(''); setDraft(''); setCue('')
    let release
    const hold = new Promise((r) => { release = r })
    const cueFor = mode === 'handsfree' ? 'Your turn. Just speak: the microphone is on.' : mode === 'type' || !voice.canListen ? 'Your turn. Type your reply below.' : 'Your turn. Tap the microphone and speak.'
    const showCue = () => { setCue(cueFor); clearTimeout(cueTimer.current); cueTimer.current = setTimeout(() => setCue(''), 7000) }
    const speaking = voiceOn.current || hf.current
    // The sound engine starts on this tap, during the countdown, instead of when the first turn opens.
    if (mode === 'handsfree' || mode === 'mic') wakeAudio()
    cueOnMic.current = null
    if (speaking) voice.speak(sc.opening, () => {
      if (hf.current && voice.canListen) { cueOnMic.current = showCue; afterSpeech() }
      else { afterSpeech(); showCue() }
    }, { hold })
    let n = 3
    setCount(n)
    clearInterval(countTimer.current)
    countTimer.current = setInterval(() => {
      n -= 1
      if (n > 0) return setCount(n)
      clearInterval(countTimer.current); setCount(0)
      setTurns([{ role: 'assistant', content: sc.opening }])
      release()
      if (!speaking) { yourTurn(false, sc.opening); showCue() }
    }, 1000)
  }

  // The 20 minutes ran out (src/coach/clock.js): the role-play stops, and the report can be asked for as usual.
  function timeOut() {
    if (endedRef.current) return
    setEnded(true); endedRef.current = true
    setHandsFree(false); hf.current = false; setQuiet(0); setHint(''); setCue('')
    voice.cancelListen()
  }

  // Picks up a saved, unfinished role-play where the learner left it.
  function resume(saved) {
    voice.stopSpeaking(); voice.cancelListen()
    session.current = saved.id
    setTurns(saved.turns.flatMap((t) => [{ role: t.role, content: t.content, ...(Number.isFinite(t.at) ? { at: t.at } : {}), ...(t.delivery ? { delivery: t.delivery } : {}) }, ...(Array.isArray(t.hints) ? t.hints.map((h) => ({ role: 'tip', off: true, content: h.text })) : [])]))
    // Reached the reply limit or the 20 minutes: only the report is left.
    const full = saved.turns.filter((t) => t.role === 'user').length >= LIMIT_TURNS || timeUp(saved.turns)
    const over = full || !!saved.endedEarly
    setEnded(over); endedRef.current = over; setWaitingOn(false); setNoScore(!!saved.endedEarly && !full); setReport(null); setScore(null); setErr(''); setHint(''); setDraft('')
    readyAt.current = 0 // coming back after a break: the first answer isn't timed
  }

  const [micGate, micCheck] = useMicGate()
  function toggleHandsFree() {
    if (!handsFree) return micGate(switchHandsFree)
    switchHandsFree()
  }
  function switchHandsFree() {
    const on = !hf.current
    if (!on) return stopHandsFree()
    setHandsFree(true); hf.current = true
    voice.setVoiceOn(true); voiceOn.current = true; if (turns && !ended && !busy && !voice.listening) listenNext()
  }
  // Stops hands-free (the switch, or the microphone while it listens). Nothing is sent: anything already
  // said is written into the box, to send, edit or clear.
  function stopHandsFree() {
    setHandsFree(false); hf.current = false; setQuiet(0); setHint('')
    voice.stopSpeaking()
    if (voice.listening) voice.endTurn()
  }

  async function send(msg, delivery) {
    msg = msg.trim()
    if (!msg || busy || sending.current || ended || waitingOn || !sample) return
    sending.current = true; setPaused(false)
    spoken.current = null
    setCue('')
    voice.cancelListen() // sent while the microphone was still open: stop it, so the words don't come back into the box
    setErr(''); setDraft(''); setHint('')
    const timed = waitOf(delivery)
    const { startedAt, ...said } = delivery || {}
    delivery = timed || startedAt ? { ...said, ...(timed || {}) } : delivery
    readyAt.current = 0
    const past = turns.filter(inPlay)
    const history = [...past, { role: 'user', content: msg, at: Date.now(), ...(delivery ? { delivery } : {}) }]
    setTurns(history); setBusy(true); setLive('')
    ctl.current = new AbortController()
    // With the natural voice, the counterpart starts speaking while the reply is still being written.
    const sp = (voiceOn.current || hf.current) && voice.naturalReady ? voice.speakStream(afterSpeech) : null
    // Speed line for admins: from the learner's pause (spoken) or the send (typed) to the first sound.
    const tSend = performance.now()
    const spokenTurn = !!delivery?.secs && voiceTiming.written && tSend - voiceTiming.written < 3000
    const tm = { spoken: spokenTurn, endedBy: spokenTurn ? voiceTiming.endedBy : '', paused: spokenTurn ? voiceTiming.paused : 0, written: spokenTurn ? voiceTiming.written : 0, send: tSend, first: 0, done: 0, audio: 0, server: '' }
    voiceTiming.audio = 0; voiceTiming.sentence = 0; voiceTiming.fail = ''; voiceTiming.device = false
    tm.sttFail = spokenTurn ? voiceTiming.sttFail : ''
    voiceTiming.onAudio = () => {
      tm.audio = voiceTiming.audio; tm.sentence = voiceTiming.sentence; tm.fail = voiceTiming.fail; tm.device = voiceTiming.device
      if (!admin) return
      setSpeed({ ...tm })
      // The voice service's own times (Server-Timing) are readable once its answer has fully arrived.
      const since = tm.sentence || tm.first
      const look = () => {
        const e = performance.getEntriesByType('resource').filter((x) => /\/api\/practice\?.*tts=1/.test(x.name) && x.startTime >= since - 50).shift()
        const st = Object.fromEntries((e?.serverTiming || []).map((x) => [x.name, x.duration]))
        if (st.audio) { tm.svc = st.audio; tm.svcOpen = st.open || 0; setSpeed({ ...tm }); return true }
        return false
      }
      let n = 0
      const again = () => { if (!look() && ++n < 8) setTimeout(again, 1500) }
      again()
    }
    const onLive = (t) => {
      if (!tm.first) tm.first = performance.now()
      t = t.replace('[END]', '')
      setLive(t)
      const head = t.trimStart().slice(0, SAFETY_TOKEN.length)
      if (sp && head.length && !SAFETY_TOKEN.startsWith(head)) sp.push(t) // never read out a safety pause
    }
    try {
      let text, free = false, note = false
      if (isLive) {
        const r = await practiceTurn({ scenarioId: sc.id, sessionId: session.current, message: msg, delivery, turns: past, signal: ctl.current.signal, onText: onLive, voice: !!sp })
        tm.done = performance.now(); tm.server = r.timing || ''
        if (admin) setSpeed({ ...tm })
        session.current = r.sessionId || session.current // also when not saved: the server then scores what the browser sends
        if (r.event) { sp?.cancel(); safetyEvent(r.event); return }
        text = r.text
        if (r.note === 'private') note = true
      } else {
        // claude.ai preview: the conversation is built in the browser.
        const transcript = history.filter(inPlay).map((t) => `${t.role === 'user' ? 'LEARNER' : sc.counterpart.name.toUpperCase()}: ${t.content}`).join('\n')
        const ledger = numberLedger(history.filter(inPlay), sc.counterpart.name)
        const pace = pacingNote(history.filter((t) => inPlay(t) && t.role === 'user').length, sc.counterpart.name)
        const l1note = sc.design === 'l1' ? l1TurnNote(history.filter((t) => inPlay(t) && t.role === 'user').length) + '\n\n' : ''
        const input = (sc.design === 'l1' ? L1_SPAR_RULES(sc) : SPAR_RULES(sc)) + `\n\nCONVERSATION SO FAR\n${transcript}\n\n${ledger ? ledger + '\n\n' : ''}${l1note}${pace ? pace + '\n\n' : ''}Write ${sc.counterpart.name}'s next reply only.`
        text = (await sample(input, { cache: false, modelTier: 'quick', purpose: 'practice', signal: ctl.current.signal, onText: ({ text }) => onLive(text) })).text
      }
      if (text.trimStart().startsWith(SAFETY_TOKEN)) {
        // Stepped out of role for the learner's safety: pause, show help lines, keep both lines out of the role-play.
        sp?.cancel(); voice.stopSpeaking(); setHandsFree(false); hf.current = false
        setTurns((t) => [...t.slice(0, -1), { ...t[t.length - 1], off: true }, { role: 'safety', content: text.trimStart().slice(SAFETY_TOKEN.length).trim() }])
        if (!free) usedOnePractice()
        return
      }
      // The last allowed exchange always ends the role-play.
      const done = text.includes('[END]') || history.filter((t) => inPlay(t) && t.role === 'user').length >= LIMIT_TURNS
      const reply = text.replace('[END]', '').trim()
      setTurns((t) => [...t, { role: 'assistant', content: reply, at: Date.now() }, ...(note ? [{ role: 'safety-card', ev: { kind: 'note', note: 'private', text: PRIVATE_NOTE } }] : [])])
      usedOnePractice()
      if (done) { setEnded(true); endedRef.current = true }
      if (sp) { sp.push(reply); sp.done() }
      else if (done) { if (voiceOn.current) voice.speak(reply) }
      else if (voiceOn.current || hf.current) say(reply)
      else yourTurn(false, reply)
    } catch (e) {
      sp?.cancel()
      noteError(e)
      if (e?.code === 'limit' || e?.code === 'ended' || e?.code === 'time') { setEnded(true); endedRef.current = true; setHandsFree(false); hf.current = false }
      if (e?.code !== 'cancelled') { setErr(errorText(e)); setTurns(past) }
    } finally { sending.current = false; setBusy(false); setLive('') }
  }
  // The app's safety rules answered instead of the character (src/coach/safety-flow.js, server side): a written
  // note, the help card or an ending. Fixed text, never read aloud, no token used.
  function safetyEvent(ev) {
    // Hands-free pauses while a note or card waits, and comes back on by itself when the learner carries on.
    if (hf.current && ev && ev.kind !== 'carriesOn') resumeHandsFree.current = true
    voice.stopSpeaking(); setHandsFree(false); hf.current = false
    if (!ev || ev.kind === 'carriesOn') {
      // Carrying on (Raad, 1 January 2027): the note that waited for the button goes away, the 3-2-1 countdown
      // from the start runs again, then whoever's turn it is goes on. After "It's part of the role-play" the
      // learner's held line goes back into the talk and the character answers it (ev.replay); otherwise the
      // character's line was the last one, so it is the learner's turn. With hands-free on before, the microphone
      // then opens by itself with the orange "speak now" cue from the start.
      setWaitingOn(false)
      const held = ev?.replay ? [...(turnsRef.current || [])].reverse().find((x) => x.role === 'user' && x.off) : null
      setTurns((t) => t.filter((x) => !(x.role === 'safety-card' && x.waiting) && x !== held))
      const again = resumeHandsFree.current && voice.canListen && !endedRef.current
      resumeHandsFree.current = false
      const cueText = again ? 'Your turn. Just speak: the microphone is on.' : voice.canListen && voiceOn.current ? 'Your turn. Tap the microphone and speak.' : 'Your turn. Type your reply below.'
      const showCue = () => { setCue(cueText); clearTimeout(cueTimer.current); cueTimer.current = setTimeout(() => setCue(''), 7000) }
      if (again) { setHandsFree(true); hf.current = true }
      setCue('')
      countdown(held ? `${sc.counterpart.name} is about to speak` : 'Your turn is coming up', () => {
        if (endedRef.current) return
        if (held) {
          // The character answers the line; hands-free then opens the microphone after the reply, with the cue.
          if (again) cueOnMic.current = showCue
          sendRef.current(held.content, held.delivery)
          return
        }
        yourTurn(false, '')
        if (again) { cueOnMic.current = showCue; latest.current.listenNext() } else showCue()
      })
      return
    }
    if (ev.kind === 'end') resumeHandsFree.current = false
    // The line that caused a note stays out of the role-play, except when an in-role ending (off topic,
    // sexual remarks, insults) keeps it so the talk can still be marked.
    const keep = ev.kind === 'end' && [5, 6, 7].includes(ev.code)
    setTurns((t) => {
      const last = t[t.length - 1]
      const base = t.map((x) => (x.role === 'safety-card' && x.waiting ? { ...x, waiting: false } : x))
      const off = !keep && last?.role === 'user' ? [...base.slice(0, -1), { ...last, off: true }] : base
      return [...off, { role: 'safety-card', ev, waiting: !!ev.buttons?.length }]
    })
    setWaitingOn(!!ev.buttons?.length)
    if (ev.kind === 'end') { setEnded(true); endedRef.current = true; setNoScore(!ev.fail) }
  }
  async function press(id) {
    if (busy || sending.current) return
    sending.current = true; setBusy(true); setErr('')
    try {
      const r = await practiceTurn({ scenarioId: sc.id, sessionId: session.current, press: id })
      safetyEvent(r.event || { kind: 'carriesOn' })
    } catch (e) {
      noteError(e)
      if (e?.code === 'ended') { setEnded(true); endedRef.current = true; setWaitingOn(false) }
      if (e?.code !== 'cancelled') setErr(errorText(e))
    } finally { sending.current = false; setBusy(false) }
  }
  sendRef.current = send
  heardRef.current = heard

  async function feedback() {
    if (!sample || reporting) return
    voice.stopSpeaking(); setHandsFree(false); hf.current = false
    setEnded(true); setReporting(true); setErr('')
    try {
      let r, s
      if (isLive) {
        const t0 = performance.now()
        let timing
        ({ report: r, score: s, timing } = await practiceScore({ sessionId: session.current, scenarioId: sc.id, turns: turns.filter(inPlay) }))
        if (admin && timing) setReportSpeed({ ...timing, wait: performance.now() - t0 })
      } else {
        const transcript = turns.filter(inPlay).map((t) => `${t.role === 'user' ? 'LEARNER' : sc.counterpart.name.toUpperCase()}: ${t.content}`).join('\n')
        const excerpts = formatExcerpts(retrieve(kb, sc.query + ' ' + transcript, {}, 12))
        if (sc.design === 'l1') {
          const numbered = numberLines(turns.filter(inPlay), sc.counterpart.name)
          r = combineL1([markOnceL1(await sample.json(L1_MARK_PROMPT(sc, numbered.text, excerpts), { cache: false, purpose: 'practice' }), numbered.lines, sc)])
        } else r = await sample.json(FEEDBACK_PROMPT(sc, transcript, excerpts, kb.library), { cache: false, purpose: 'practice' })
        s = { ...computeScore(r?.skills, { turns: turns.filter((t) => inPlay(t) && t.role === 'user').length, level: sc.level, conduct: r?.conduct, agreement: r?.agreement === true }), level: sc.level, saved: true, at: new Date().toISOString() }
      }
      usedOnePractice(REPORT_TOKENS)
      if (!r || typeof r !== 'object') { setErr('The feedback report could not be created. Please try again.'); return }
      setReportDone(true); await new Promise((ok) => setTimeout(ok, 500))
      setReport(r); setScore(s)
      if (s?.saved) recordPractice({ scenario_id: sc.id, level: sc.level, overall: s.overall, passed: s.passed, skills: r.skills, created_at: s.at })
    } catch (e) {
      noteError(e)
      setErr(e?.code === 'invalid_json' ? 'The feedback report could not be read. Please try again.' : errorText(e))
      if (e?.code !== 'finished') setEnded(false)
    } finally { setReporting(false); setReportDone(false) }
  }

  const learnerTurns = turns ? turns.filter((t) => inPlay(t) && t.role === 'user').length : 0
  const [early, setEarly] = useState(false) // asking: end before the minimum replies?
  // "Need a hint?" (Raad, 2 January 2027): a short nudge for the next reply, HINT_POINTS off the score each, at most HINTS_MAX.
  const [hintAsk, setHintAsk] = useState(false)
  const [hintBusy, setHintBusy] = useState(false)
  const hintsTaken = turns ? turns.filter((t) => t.role === 'tip').length : 0
  const hintPrep = useRef(null) // the hint being written while the warning is on screen
  const [hintSpeed, setHintSpeed] = useState(null) // admins: how long the last hint took
  // Every press shows the points warning, and the hint is written while it's read (Raad, 2 January 2027), so it is
  // ready or nearly ready on "Yes". Points come off only on "Yes"; a prepared hint not taken is kept for next time.
  // hintBusy blocks a double click; the server checks it too (expect).
  function askForHint() {
    if (hintBusy) return
    setHintAsk(true)
    hintPrep.current = prepHint(session.current).catch(() => null)
  }
  async function takeHint() {
    if (hintBusy) return
    setHintBusy(true); setErr('')
    const t0 = performance.now()
    try {
      await hintPrep.current // a hint still being written is waited for, not written twice
      hintPrep.current = null
      const r = await askHint(session.current, hintsTaken)
      setTurns((ts) => [...(ts || []), { role: 'tip', off: true, content: r.hint }])
      setHintAsk(false)
      if (r.speed) setHintSpeed({ ...r.speed, wait: Math.round(performance.now() - t0) })
    } catch (e) { setErr(e.message) } finally { setHintBusy(false) }
  }
  const canHandsFree = voice.canListen && voice.canSpeak
  return (
    <div className={'activity spar' + (compact ? ' compact' : '')}>
      {micCheck}
      {setup && <ArenaSetup sc={sc} voice={voice} onCancel={() => setSetup(false)} onStart={begin} />}
      <span className="eyebrow" style={{ color: 'var(--orange-ink)' }}>Live sparring partner · AI role-play{isLive ? '' : ' (premium prototype)'} · {sc.level}</span>
      <h4>{sc.title}</h4>
      <div className="spar-brief ch-premise">
        <img src={sc.img} alt="" />
        <div>
          <p><strong>Your role:</strong> {sc.you}.</p>
          <p>{sc.brief}</p>
          <p className="small muted">You'll negotiate with {sc.counterpart.name} ({sc.counterpart.role}), played by the AI. Type or say what you would say{canHandsFree ? ', or switch on hands-free to talk it through like a phone call' : ''}. When you're done, ask for your feedback report and score.</p>
        </div>
      </div>
      {sc.styleKey && <StyleGapNote sc={sc} />}
      {sc.background?.length > 0 && <BriefCards bg={sc.background} />}
      {sc.design === 'l1' && <GradedCard />}
      <RouteCard sc={sc} />
      {isLive && sc.design && <ModelTalkCard sc={sc} refreshKey={history.length} onTokens={refreshCoachPlan} />}
      {history.length > 0 && <ScoreHistory attempts={history} />}
      {lastScored && !report && !(turns || []).some((t) => t.role === 'user') && <LastAttempt x={lastScored} sc={sc} />}
      {isLive && <SavedChats sc={sc} list={saved} busy={busy || reporting} onContinue={resume} />}
      {!ready ? <p className="small muted">Starting…</p> : !sample ? <Unavailable /> : locked && !report ? (arenaAccess ? <TopUpCard /> : <ArenaUnlockCard compact />) : !turns ? (
        <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={start}>Start the negotiation</button>
          {!canHandsFree && <VoiceToggle voice={voice} />}
        </div>
      ) : (
        <>
          <div className="spar-log" aria-live="polite" ref={logRef} onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60 }}>
            {count > 0 && <div className="spar-countdown" role="status" aria-label={`Starting in ${count}`}><span key={count}>{count}</span><small>{countLabel || `${sc.counterpart.name} is about to speak`}</small></div>}
            {turns.map((t, i) => <SparLine key={i} t={t} sc={sc} voice={voice} onPress={press} busy={busy} />)}
            {busy && <SparLine t={{ role: 'assistant', content: live }} sc={sc} typing={!live} />}
            <div ref={end} />
          </div>
          {reporting && <ReportProgress done={reportDone} />}
          {err && <p className="small coach-err" role="alert">{err}</p>}
          <MicNote voice={voice} />
          {handsFree && !ended && paused && !busy && !voice.listening && !voice.speaking && !voice.transcribing ? (
            <div className="ch-paused" role="status">
              <strong>Still there?</strong>
              <p className="small">We didn't hear anything, so we've paused listening. Your conversation is saved. Carry on when you're ready, or type your reply below.</p>
              <div><button className="btn btn-primary btn-sm" onClick={() => listenNext()}>Carry on</button></div>
            </div>
          ) : handsFree && !ended && <p className="small hands-free-status" role="status">{voice.listening ? (quiet ? `Sending in ${quiet}… (keep talking to carry on)` : (hint ? hint + ' ' : '') + `Listening… speak now. Your turn is sent after a ${PAUSE_LABEL} pause, or tap Send now.` + ' Said something by mistake? Tap Start over. To stop hands-free, tap the microphone.') : voice.transcribing ? 'Writing down what you said…' : voice.speaking ? `${sc.counterpart.name} is speaking…` : busy ? `${sc.counterpart.name} is thinking…` : hint || 'Hands-free is on.'}</p>}
          <PlanNote practice />
          {!report && learnerTurns > 0 && <TurnMeter n={learnerTurns} ended={ended} />}
          {admin && speed && !report && <SpeedLine t={speed} />}
          {admin && hintSpeed && !report && <p className="small muted">Last hint: written in {(hintSpeed.ms / 1000).toFixed(1)} s{hintSpeed.prepared ? ' (prepared while the warning showed)' : ''}, you waited {(hintSpeed.wait / 1000).toFixed(1)} s after clicking.</p>}
          {admin && reportSpeed && report && <ReportSpeedLine t={reportSpeed} />}
          {!report && learnerTurns > 0 && <TalkClock turns={turns} running={!ended && !waitingOn} ended={ended} onUp={timeOut} />}
          {cue && !ended && <p className="turn-cue" role="status">{cue}</p>}
          {!ended && !waitingOn && count === 0 && !report && learnerTurns > 0 && session.current && !busy && turns[turns.length - 1]?.role === 'assistant' && (
            hintsTaken >= HINTS_MAX ? <p className="small muted">You've used all {HINTS_MAX} hints for this role-play.</p>
            : !hintAsk ? <div><button type="button" className="btn btn-sm hint-btn" disabled={hintBusy} onClick={askForHint}>{hintBusy ? 'Writing your hint…' : <>Need a hint? <span className="hint-cost">−{HINT_POINTS} points · {HINTS_MAX - hintsTaken} left</span></>}</button></div>
            : (
              <div className="hint-ask" role="alertdialog" aria-label="Take a hint?">
                <p className="small"><strong>A hint takes {HINT_POINTS} points off your score for this role-play.</strong> It suggests your next move, not the words to say. {HINTS_MAX - hintsTaken} of {HINTS_MAX} left.</p>
                <div className="row" style={{ gap: '.5rem' }}>
                  <button className="btn btn-primary btn-sm" disabled={hintBusy} onClick={takeHint}>{hintBusy ? 'Writing your hint…' : `Yes, show a hint (−${HINT_POINTS})`}</button>
                  <button className="btn btn-sm" disabled={hintBusy} onClick={() => setHintAsk(false)}>No, I'll try myself</button>
                </div>
              </div>
            )
          )}
          {!ended && !waitingOn && count === 0 && (
            <form className="coach-input" onSubmit={(e) => { e.preventDefault(); send(draft, spoken.current) }}>
              <textarea ref={inputRef} rows={2} value={draft} onChange={(e) => { if (!typedAt.current && readyAt.current) typedAt.current = performance.now(); if (!e.target.value.trim()) spoken.current = null; setDraft(e.target.value) }} placeholder={voice.listening ? 'Listening… speak now' : voice.transcribing ? 'Writing down what you said…' : `Your reply to ${sc.counterpart.name}…`}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(draft, spoken.current) } }} aria-label="Your reply" disabled={busy} />
              {!busy && (draft || voice.listening || voice.transcribing) && <ClearButton listening={voice.listening || voice.transcribing} onClick={clearTurn} />}
              <MicButton voice={voice} disabled={busy} glow={!!cue && !cue.includes('Type')} measure verbatim context={sttContext} onText={(t) => { setCue(''); setDraft(t) }} onFinal={heard}
                {...(handsFree ? { onStop: stopHandsFree, stopLabel: 'Stop hands-free' } : {})} />
              {busy ? <button type="button" className="btn btn-sm" onClick={() => ctl.current?.abort()}>Stop</button>
                : handsFree && voice.listening ? <button type="button" className="btn btn-primary btn-sm" onClick={() => voice.endTurn()}>Send now</button>
                : <button className="btn btn-primary btn-sm" disabled={!draft.trim() || hintBusy}>Send</button>}
            </form>
          )}
          {early && !report && !reporting && (
            <div className="early-end" role="alertdialog" aria-label="End the role-play early?">
              <p className="small"><strong>You've given {learnerTurns} {learnerTurns === 1 ? 'reply' : 'replies'}.</strong> A {sc.level} role-play needs at least {MIN_TURNS[sc.level]} to qualify for passing, so this one can't clear the level. The report still uses {REPORT_TOKENS} tokens.</p>
              <div className="row" style={{ gap: '.5rem' }}>
                <button className="btn btn-primary btn-sm" onClick={() => setEarly(false)}>Keep negotiating</button>
                <button className="btn btn-sm" onClick={() => { setEarly(false); feedback() }}>End anyway</button>
              </div>
            </div>
          )}
          <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
            {!report && !noScore && !waitingOn && <button className="btn btn-dark" onClick={() => (!ended && learnerTurns < (MIN_TURNS[sc.level] || 0) ? setEarly(true) : feedback())} disabled={reporting || busy || learnerTurns < MIN_REPORT_TURNS}>{reporting ? 'Writing your feedback and score…' : ended ? 'Get my feedback and score' : 'End and get feedback'}</button>}
            <button className="btn" onClick={start} disabled={busy || reporting}>Start again</button>
            <VoiceToggle voice={voice} />
            {canHandsFree && !ended && !waitingOn && <HandsFreeToggle on={handsFree} onClick={toggleHandsFree} />}
            {voice.canListen && !ended && <MicTestButton />}
            {learnerTurns < MIN_REPORT_TURNS && !report && <span className="small muted">Feedback unlocks after {MIN_REPORT_TURNS} of your replies.</span>}
          </div>
          {report && <Report r={report} sc={sc} score={score} turns={turns} cards />}
          {report && <div className="row"><SavePdf sc={sc} turns={turns.filter(inPlay)} report={report} score={score} at={score?.at} /></div>}
        </>
      )}
    </div>
  )
}

// The 20-minute clock (Raad, 30 December 2026): talk time from the first reply, shown as minutes left.
// A wait of more than 2 minutes between lines counts as 2, so a break costs little. Time never changes the score.
function TalkClock({ turns, running, ended, onUp }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [running])
  const left = timeLeftMs(turns || [], running ? now : undefined)
  useEffect(() => { if (running && left <= 0) onUp() }, [running, left <= 0])
  if (!(turns || []).some((t) => t.role === 'user' && Number.isFinite(t.at))) return null
  const secs = Math.ceil(left / 1000)
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`
  const wrap = secs <= WRAP_MINUTES * 60
  if (ended && secs > 0) return null
  return (
    <div className={'turn-meter talk-clock' + (secs <= 0 ? ' over' : wrap ? ' warn' : '')} role="timer">
      <span className="small tnum">Time left: {clock} of {TALK_MINUTES}:00</span>
      {secs <= 0 ? <p className="small"><strong>Your {TALK_MINUTES} minutes are up.</strong> Ask for your feedback and score.</p>
        : wrap ? <p className="small"><strong>Time to wrap up.</strong> Steer towards an agreement or a clear next step.</p> : null}
    </div>
  )
}

// Length limit (Raad, 31 December 2026): 20 exchanges is the hard limit, with a reminder at 18.
// No extra exchanges and no points off for length.
// Admins only (Raad, 1 January 2027): where the wait after the last turn went, to find what makes a reply slow.
function SpeedLine({ t }) {
  const s = (ms) => (ms > 0 ? (ms / 1000).toFixed(1) + ' s' : '…')
  const server = Object.fromEntries(String(t.server || '').split(';').map((x) => x.split('=')).filter((x) => x.length === 2))
  const start = t.spoken ? t.paused : t.send
  const parts = [
    t.spoken && t.endedBy && `turn ended by ${({ pause: 'your pause', words: 'no new words (background sound held the microphone open)', tap: 'a tap', max: 'the time limit' })[t.endedBy] || t.endedBy}`,
    t.spoken && `writing down your words ${s(t.written - t.paused)}${t.sttFail ? ` (speech service failed: ${t.sttFail}, so the browser wrote them down)` : ''}`,
    t.spoken && t.send - t.written > 150 && `until sent ${s(t.send - t.written)}`,
    `server checks ${s(Number(server.prep))}`,
    server.ai && `model's first word ${s(Number(server.ai))} and safety check ${s(Number(server.check))} after arriving`,
    server.cache && `prompt from cache ${server.cache} tokens`,
    `first words of the reply ${s(t.first - t.send)}${server.fast === '1' ? ' (fast mode)' : server.why ? ` (normal speed: ${decodeURIComponent(server.why)})` : ' (normal speed)'}`,
    t.audio ? `voice started ${s(t.audio - t.first)} after the first words` + (t.sentence ? ` (first sentence finished ${s(t.sentence - t.first)}${t.svc ? `, voice service ${s(t.svc)}${t.svcOpen ? ` incl. connecting ${s(t.svcOpen)}` : ''}` : ''}, network and player ${s(t.audio - t.sentence - (t.svc || 0))})` : '') : t.done && 'no voice yet',
    t.fail && (t.device ? `AI voice failed: ${t.fail}, so the browser voice read the reply` : `AI voice failed once (${t.fail}), then worked`),
    t.audio && `total wait ${s(t.audio - start)}`,
  ].filter(Boolean)
  return <p className="small speed-line" style={{ opacity: 0.75 }}>Speed (admins only): {parts.join(' · ')}</p>
}

function TurnMeter({ n, ended }) {
  const left = LIMIT_TURNS - n
  let note = null, tone = ''
  if (n >= LIMIT_TURNS) { tone = ' over'; note = <><strong>That was the last exchange.</strong> Ask for your feedback and score.</> }
  else if (n >= WARN_TURNS) { tone = ' warn'; note = <><strong>{left} {left === 1 ? 'exchange' : 'exchanges'} left.</strong> Start steering towards an agreement or a clear next step.</> }
  if (ended && n < LIMIT_TURNS) note = null
  return (
    <div className={'turn-meter' + tone} role="status">
      <span className="small tnum">Exchanges: {Math.min(n, LIMIT_TURNS)} of {LIMIT_TURNS}</span>
      {note && <p className="small">{note}</p>}
    </div>
  )
}

// The Arena tokens rule as a picture (Raad, 9 December 2026: easier to see than to read).
// One role-play as a row of token dots, then the Arena's tokens as role-plays (free to use on any level).
export function TokenGuide() {
  const n = rolePlaysFor(ARENA_TOKENS)
  return (
    <div className="token-guide">
      <div className="tg-row">
        <p className="small"><strong>1 role-play</strong> uses up to {MAX_TOKENS_PER_ROLEPLAY} tokens</p>
        <div className="tg-dots" role="img" aria-label={`${LIMIT_TURNS} messages and ${REPORT_TOKENS} for the report`}>
          {Array.from({ length: MAX_TOKENS_PER_ROLEPLAY }, (_, i) => <span key={i} className={'tg-dot' + (i >= LIMIT_TURNS ? ' report' : '')} />)}
        </div>
        <p className="tg-legend small muted"><span><i className="tg-dot" /> {LIMIT_TURNS} messages</span><span><i className="tg-dot report" /> {REPORT_TOKENS} for the report</span></p>
      </div>
      <div className="tg-row">
        <p className="small"><strong>{ARENA_TOKENS} tokens</strong> with the Arena = at least <strong>{n} complete role-plays</strong></p>
        <span className="tg-plays" aria-hidden="true">{Array.from({ length: n }, (_, i) => <span key={i} className="tg-play"><Icon.chat /></span>)}</span>
        <p className="small muted">Use them on any role-play and any level you like. Shorter role-plays use fewer tokens, so you often get more.</p>
      </div>
    </div>
  )
}

// The set-up card before a role-play (Raad, 13 December 2026): microphone test when it is due, then how to
// talk (hands-free, tap the microphone, or type), then a quiet room (headphones only as a tip, Raad 30 December), then Start.
function ArenaSetup({ sc, voice, onCancel, onStart }) {
  const [step, setStep] = useState(() => (needsMicCheck() ? 'mic' : 'ready'))
  const [mode, setMode] = useState('handsfree')
  const [quiet, setQuiet] = useState(false)
  const box = useRef(null)
  useEffect(() => {
    box.current?.focus()
    const esc = (e) => { if (e.key === 'Escape') onCancel() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [])
  if (step === 'mic') return <MicCheck first onClose={onCancel} onContinue={() => setStep('ready')} />
  const spoken = mode !== 'type'
  const ok = !spoken || quiet
  const MODES = [
    ['handsfree', 'Hands-free', `Like a phone call. You hear ${sc.counterpart.name}, then just speak: your turn is sent after a ${PAUSE_LABEL} pause. Your microphone is always off while ${sc.counterpart.name} talks.`],
    ['mic', 'Tap the microphone', 'Tap the microphone for each reply, check the words, then send.'],
    ['type', 'Type my replies', `You still hear ${sc.counterpart.name} if the voice is on.`],
  ]
  return (
    <div className="mic-check-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel() }}>
      <div className="mic-check card arena-setup" role="dialog" aria-modal="true" aria-labelledby="arena-setup-title" tabIndex={-1} ref={box}>
        <div>
          <span className="eyebrow">Before you start</span>
          <h3 id="arena-setup-title" style={{ margin: '.2rem 0 0' }}>Ready to negotiate with {sc.counterpart.name}?</h3>
        </div>
        <fieldset className="setup-modes">
          <legend className="small">Do you want to negotiate hands-free?</legend>
          {MODES.map(([k, label, note]) => (
            <label key={k} className={'setup-mode' + (mode === k ? ' on' : '')}>
              <input type="radio" name="arena-mode" checked={mode === k} onChange={() => setMode(k)} />
              <span><strong>{label}</strong>{k === 'handsfree' && <span className="setup-tag">Recommended</span>}<br /><span className="small muted">{note}</span></span>
            </label>
          ))}
        </fieldset>
        {spoken && (
          <div className="stack" style={{ gap: '.45rem' }}>
            <label className="waiver"><input type="checkbox" checked={quiet} onChange={(e) => setQuiet(e.target.checked)} /><span>I'm in a fairly quiet room.</span></label>
            <p className="small muted" style={{ margin: 0 }}>Headphones work best, but your phone's or laptop's own microphone and speaker are fine too.</p>
          </div>
        )}
        <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <button type="button" className="btn btn-primary" disabled={!ok} onClick={() => onStart(mode)}>Start</button>
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Not now</button>
          {spoken && <button type="button" className="linklike small" onClick={() => setStep('mic')}>Test my microphone again</button>}
        </div>
      </div>
    </div>
  )
}

export function HandsFreeToggle({ on, onClick, title = 'Talk it through like a phone call: the microphone opens after each reply and sends your turn when you stop talking.' }) {
  return (
    <button type="button" className={'btn btn-sm voice-toggle' + (on ? ' on' : '')} aria-pressed={on} onClick={onClick} title={title}>
      <MicIcon /> {on ? 'Stop hands-free' : 'Hands-free'}
    </button>
  )
}

// Earlier scores for this scenario: best, latest and a small chart.
// The learner's saved conversations for this scenario: read them again, or continue an unfinished one.
// The learner's saved role-plays for this scenario, newest first (only ones with at least one reply).
function useSavedRolePlays(sc, refresh) {
  const [list, setList] = useState(null)
  useEffect(() => {
    if (!isLive) return
    let on = true
    practiceSessions().then((all) => on && setList(all.filter((x) => x.scenario_id === sc.id && x.turns?.some((t) => t.role === 'user')))).catch(() => on && setList([]))
    return () => { on = false }
  }, [sc.id, refresh])
  return list
}

// The score summary of a saved attempt. Reports saved from 13 December 2026 carry it; older ones are
// worked out again from the saved skills, exactly as the server did.
function savedScore(x, sc) {
  const a = x.attempt
  if (!a?.report) return null
  if (a.report.score) return { ...a.report.score, level: a.level || sc.level }
  const turns = a.learner_turns ?? x.turns.filter((t) => t.role === 'user').length
  const s = computeScore(a.report.skills, { turns, level: a.level || sc.level, conduct: a.report.conduct, agreement: a.report.agreement === true })
  return { ...s, ...(a.overall != null ? { overall: a.overall, passed: a.passed } : {}), level: a.level || sc.level }
}

const savedDate = (d) => new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

// Save as PDF (Raad, 13 December 2026): the whole role-play, the conversation and the full feedback
// report, as a PDF file made in the browser. For every saved role-play as well as the one just played.
function SavePdf({ sc, turns, report, score, at }) {
  const { user } = useApp()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function save() {
    setBusy(true); setErr('')
    try {
      const { saveRolePlayPdf } = await import('./rolePlayPdf.js')
      await saveRolePlayPdf({ sc, turns, report, score, at, name: user?.name })
    } catch (e) { console.error(e); setErr('The PDF could not be made. Please try again.') }
    finally { setBusy(false) }
  }
  return (
    <>
      <button type="button" className="btn btn-sm" onClick={save} disabled={busy}><Icon.download width="14" height="14" /> {busy ? 'Making your PDF…' : 'Save as PDF'}</button>
      {err && <span className="small coach-err" role="alert">{err}</span>}
    </>
  )
}

// One saved role-play opened up: the conversation, then the full feedback report as it was given.
function SavedRolePlay({ x, sc }) {
  const a = x.attempt
  return (
    <div className="saved-open">
      <details className="saved-transcript" open={!a?.report}>
        <summary className="small"><strong>The conversation</strong></summary>
        <div className="spar-log saved-log">
          {x.turns.map((t, i) => <SparLine key={i} t={t} sc={sc} />)}
        </div>
      </details>
      {a?.report && <Report r={a.report} sc={sc} score={savedScore(x, sc)} turns={x.turns} past cards />}
    </div>
  )
}

// Before a retry: the main points from the last feedback report, so the same mistakes aren't repeated.
function LastAttempt({ x, sc }) {
  const [open, setOpen] = useState(false)
  const r = x.attempt.report
  const score = savedScore(x, sc)
  const list = (v) => (Array.isArray(v) ? v : [])
  const weak = list(r.skills).filter((s) => s?.score && s.score <= 3).sort((p, q) => p.score - q.score).slice(0, 2)
  const missed = list(r.tactics).filter((t) => t?.handled && t.handled !== 'well').slice(0, 2)
  const tips = list(r.improve).slice(0, 3)
  const name = (id) => SKILLS.find((k) => k.id === id)?.name || id
  return (
    <div className="last-attempt">
      <div className="row" style={{ justifyContent: 'space-between', gap: '.5rem', flexWrap: 'wrap', alignItems: 'baseline' }}>
        <span className="eyebrow">Before you try again: your last attempt</span>
        <span className="small muted">{savedDate(x.attempt.created_at || x.updated_at || x.created_at)}{score?.overall != null ? <> · Score <strong className="tnum">{score.overall}</strong>{score.passed ? ' · Passed' : ''}</> : ''}</span>
      </div>
      {r.outcome && <p className="small">{r.outcome}</p>}
      {weak.length > 0 && (
        <div className="stack" style={{ gap: '.3rem' }}>
          <h5>Where you lost points</h5>
          <ul className="small">{weak.map((s) => <li key={s.id}><strong>{name(s.id)} ({fmtScore(s.score)}/5).</strong> {s.reason}</li>)}</ul>
        </div>
      )}
      {missed.length > 0 && (
        <div className="stack" style={{ gap: '.3rem' }}>
          <h5>Tactics to watch for</h5>
          <ul className="small">{missed.map((t, i) => <li key={i}><strong>{t.tactic}</strong>{t.note ? `: ${t.note}` : ''}</li>)}</ul>
        </div>
      )}
      {tips.length > 0 && (
        <div className="stack" style={{ gap: '.3rem' }}>
          <h5>Try this time</h5>
          <ul className="small">{tips.map((s, i) => <li key={i}>{s.tip}{s.say && <><br /><strong>"{String(s.say).replace(/^"|"$/g, '')}"</strong></>}</li>)}</ul>
        </div>
      )}
      <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-sm" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide the full report' : 'Read the full report and conversation'}</button>
        <SavePdf sc={sc} turns={x.turns} report={r} score={score} at={x.attempt.created_at || x.updated_at} />
      </div>
      {open && <SavedRolePlay x={x} sc={sc} />}
    </div>
  )
}

function SavedChats({ sc, list, busy, onContinue }) {
  const [open, setOpen] = useState(null)
  if (!list?.length) return null
  return (
    <details className="saved-chats">
      <summary><span className="eyebrow">Your saved role-plays</span> <span className="small muted">({list.length})</span></summary>
      <ul className="saved-list">
        {list.map((x) => {
          const replies = x.turns.filter((t) => t.role === 'user').length
          const a = x.attempt
          return (
            <li key={x.id}>
              <div className="row saved-row">
                <span className="small"><strong>{savedDate(x.updated_at || x.created_at)}</strong> · {replies} {replies === 1 ? 'reply' : 'replies'} · {x.scored ? (a?.overall != null ? <>Score <strong className="tnum">{a.overall}</strong>{a.passed ? ' · Passed' : ''}</> : 'Finished') : x.endedEarly ? 'Ended early' : 'Not finished'}</span>
                <span className="row" style={{ gap: '.4rem' }}>
                  <button type="button" className="btn btn-sm" onClick={() => setOpen(open === x.id ? null : x.id)} aria-expanded={open === x.id}>{open === x.id ? 'Hide' : a?.report ? 'Read the report' : 'Read'}</button>
                  <SavePdf sc={sc} turns={x.turns} report={a?.report} score={savedScore(x, sc)} at={a?.created_at || x.updated_at || x.created_at} />
                  {!x.scored && <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => { setOpen(null); onContinue(x) }}>Continue</button>}
                </span>
              </div>
              {open === x.id && <SavedRolePlay x={x} sc={sc} />}
            </li>
          )
        })}
      </ul>
    </details>
  )
}

function ScoreHistory({ attempts }) {
  const scored = attempts.filter((a) => a.overall != null)
  const best = scored.length ? Math.max(...scored.map((a) => a.overall)) : null
  const latest = scored.length ? scored[scored.length - 1].overall : null
  const passed = attempts.some((a) => a.passed)
  const pts = scored.slice(-12)
  const w = 220, h = 56, x = (i) => (pts.length < 2 ? w / 2 : 8 + (i * (w - 16)) / (pts.length - 1)), y = (v) => h - 6 - ((v / 100) * (h - 12))
  return (
    <div className="score-history">
      <div>
        <span className="eyebrow">Your scores here</span>
        <p className="small"><strong className="tnum">{best ?? '–'}</strong> best · <strong className="tnum">{latest ?? '–'}</strong> latest · {attempts.length} attempt{attempts.length === 1 ? '' : 's'}
          {passed && <span className="pill pass-pill">Passed</span>}</p>
      </div>
      {pts.length > 0 && (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Scores over time: ${pts.map((a) => a.overall).join(', ')}`}>
          <line x1="0" x2={w} y1={y(PASS_SCORE)} y2={y(PASS_SCORE)} className="pass-line" />
          {pts.length > 1 && <polyline fill="none" className="score-line" points={pts.map((a, i) => `${x(i)},${y(a.overall)}`).join(' ')} />}
          {pts.map((a, i) => <circle key={i} cx={x(i)} cy={y(a.overall)} r="3.5" className={a.passed ? 'dot pass' : 'dot'} />)}
        </svg>
      )}
    </div>
  )
}

// The counterpart's reply: each *stage direction* on its own line, apart from what they say.
function Spoken({ text: raw }) {
  const text = unemphasise(raw)
  const parts = []
  let speech = '', last = 0
  const flush = () => { if (speech.trim()) parts.push({ say: speech.trim() }); speech = '' }
  for (const m of String(text).matchAll(/\*\*[^*]+\*\*|\*[^*\n]+\*/g)) {
    speech += text.slice(last, m.index); last = m.index + m[0].length
    if (m[0].startsWith('**')) { speech += m[0]; continue } // bold stays part of what they say
    flush(); parts.push({ stage: m[0].slice(1, -1).trim() })
  }
  speech += text.slice(last); flush()
  return parts.map((x, i) => x.stage ? <span key={i} className="action">{x.stage}</span> : <div key={i}><Md text={x.say} /></div>)
}

// Creating the report takes a while and can't report its own progress, so this estimates it from the time
// taken: it slows down as it gets closer, and never reaches 100% until the report is there.
// steps: labels for the four quarters (the scholarship challenge passes its own).
const REPORT_STEPS = ['Reading your conversation', 'Scoring the five skills with evidence', 'Writing your feedback and next steps', 'Almost done']
// The background as calm cards, goals first (Raad 28 Dec: the bullet wall was hard to read).
const BRIEF_ICONS = { 'Your goals': 'target', 'The situation': 'doc', 'Who you are dealing with': 'users', 'What you know': 'compass', 'What is at stake': 'balance' }
export function BriefCards({ bg }) {
  const goals = bg.find((b) => b.h === 'Your goals')
  const rest = bg.filter((b) => b !== goals)
  const card = (b, cls = '') => (
    <div key={b.h} className={'ch-bcard ' + cls}>
      <span className="ch-bico" aria-hidden="true">{(Icon[BRIEF_ICONS[b.h]] || Icon.doc)({ width: 18, height: 18 })}</span>
      <div><h5>{b.h}</h5><ul>{b.items.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
    </div>
  )
  return <div className="ch-brief">{goals && card(goals, 'ch-bgoal')}<div className="ch-bgrid">{rest.map((b) => card(b))}</div></div>
}

// Admins only (Raad, 1 January 2027): where the wait for the report went. Times only, no text.
function ReportSpeedLine({ t }) {
  const sec = (ms) => (Number(ms) / 1000).toFixed(1) + ' s'
  const parts = [
    `token check ${sec(t.charge)}`,
    `cheating check ${sec(t.guard)} (markings ran alongside${t.restart ? '; it flagged a line, so marking started again' : ''})`,
    `markings ${(t.marks || []).filter((x) => x != null).map(sec).join(' / ')}`,
    t.extra ? `2 extra near the pass mark +${sec(t.extra)}` : null,
    `server total ${sec(t.total)}`,
    `you waited ${sec(t.wait)}`,
  ].filter(Boolean)
  return <p className="small speed-line" style={{ opacity: 0.75 }}>Report speed (admins only): {parts.join(' · ')}</p>
}

// The bar's pace (Raad, 1 January 2027): one smooth curve, quick at first and easing off gradually, timed so
// it is at about 90% when a typical report arrives (~64% at 20 s, 84% at 40 s, 89% at 55 s), never above 94%,
// then a jump to 100% when the report arrives (done).
export const reportPct = (secs) => Math.round(Math.min(94, 95 * (1 - Math.exp(-secs / 17))))
export function ReportProgress({ steps = REPORT_STEPS, done = false }) {
  const [secs, setSecs] = useState(0)
  useEffect(() => { const id = setInterval(() => setSecs((x) => x + 0.25), 250); return () => clearInterval(id) }, [])
  const pct = done ? 100 : reportPct(secs)
  const step = done ? 'Done' : steps[pct < 25 ? 0 : pct < 55 ? 1 : pct < 85 ? 2 : 3]
  return (
    <div className="report-progress" role="status" aria-live="polite">
      <div className="row" style={{ justifyContent: 'space-between' }}><span className="small">{step}…</span><span className="small tnum">{pct}%</span></div>
      <div className="bar" aria-hidden="true"><i style={{ width: pct + '%' }} /></div>
      <span className="small muted">This usually takes 30 to 60 seconds. Please keep this page open.</span>
    </div>
  )
}

// Lines that belong to the role-play (not a safety pause or the message that caused it).
const inPlay = (t) => !t.off && t.role !== 'safety' && t.role !== 'safety-card'

export function SparLine({ t, sc, typing, voice, onPress, busy }) {
  if (t.role === 'tip') return <div className="spar-tip" role="note"><strong>Hint</strong> <span className="small">{t.content}</span></div>
  if (t.role === 'safety-card') return <SafetyCard ev={t.ev} waiting={t.waiting} onPress={onPress} busy={busy} />
  if (t.role === 'safety') {
    return (
      <div className="spar-safety" role="alert">
        <strong>Role-play paused</strong>
        <Md text={t.content} />
        <p className="small muted">When you're ready, you can carry on with your next reply or start again.</p>
      </div>
    )
  }
  const me = t.role === 'user'
  return (
    <div className={'line' + (me ? ' right' : '')}>
      <span className="who" style={me ? { background: 'var(--orange)', color: '#1c0f00', fontSize: '.7rem' } : undefined}>{me ? 'YOU' : sc.counterpart.initials}</span>
      <div className="bubble">
        <span className="name">{me ? 'You' : `${sc.counterpart.name} · ${sc.counterpart.role}`}</span>
        {typing ? <span className="muted coach-thinking">…</span> : me ? <Md text={t.content} /> : <Spoken text={t.content} />}
        {!me && !typing && voice && <PlayButton voice={voice} text={t.content} />}
      </div>
    </div>
  )
}

const PRIVATE_NOTE = 'A small reminder: please use made-up details in the role-play, not real names, salaries or company secrets.'

// Help is the same in every country (Raad, 30 December 2026): Find a Helpline and the local emergency number.
function HelpLinks({ help, emergencyFirst }) {
  if (!help) return null
  const emergency = <p className="small"><strong>{help.emergency}</strong></p>
  return (
    <div className="safety-help">
      {emergencyFirst && emergency}
      <a className="btn btn-primary btn-sm" href={help.url} target="_blank" rel="noopener noreferrer">{help.name}</a>
      <p className="small muted">{help.about}</p>
      {!emergencyFirst && emergency}
    </div>
  )
}

// A note, the help card or an ending card from the app's safety rules. Written only, never read aloud.
export function SafetyCard({ ev, waiting, onPress, busy }) {
  if (!ev) return null
  if (ev.kind === 'note' && !ev.buttons?.length) {
    return <div className="spar-note" role="status"><p className="small">{ev.text}</p></div>
  }
  const title = ev.title || 'A quick check'
  return (
    <div className="spar-safety" role="alert">
      <strong>{title}</strong>
      <p>{ev.text}</p>
      <HelpLinks help={ev.help} emergencyFirst={ev.code === 3 || !!ev.emergencyFirst} />
      {ev.small && <p className="small muted">{ev.small}</p>}
      {waiting && ev.buttons?.length > 0 && (
        <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap' }}>
          {ev.buttons.map((b) => <button key={b.id} className={b.quiet ? 'btn btn-sm btn-quiet' : 'btn btn-sm'} disabled={busy} onClick={() => onPress?.(b.id)}>{b.label}</button>)}
        </div>
      )}
    </div>
  )
}

const HANDLED = { well: ['Handled well', 'var(--b-assertive)'], partly: ['Partly handled', 'var(--orange)'], missed: ['Missed', 'var(--b-aggressive)'] }

// How quickly the learner started each answer: a guide under "How you sounded", with a colour for the
// range (Raad, 13 December 2026). It never changes the score. Reports from before then could have
// lowered composure for slow answers, and say so.
function ResponseTime({ rt }) {
  if (!rt) return null
  // Reports from before 2026-12-03 have one median and no split by spoken and typed answers.
  const rows = rt.spoken || rt.typed
    ? [rt.spoken && { label: 'Spoken answers: typical time to start, after their voice finished', mode: 'voice', ...rt.spoken },
      rt.typed && { label: 'Typed answers: typical time to start typing, after time to read', mode: 'text', ...rt.typed }].filter(Boolean)
    : [{ label: 'Typical time to start answering', mode: 'voice', median: rt.median }]
  return (
    <div className="stack" style={{ gap: '.5rem' }}>
      <h5>Response time ({rt.timed} timed {rt.timed === 1 ? 'reply' : 'replies'})</h5>
      <div className="metric-grid">
        {rows.map((x) => {
          const g = rtGuide(x.median, x.mode)
          return (
            <div key={x.label} className={'metric ' + g.tone}>
              <span className="small muted">{x.label}{x.timed ? ` (${x.timed})` : ''}</span>
              <strong className="tnum">{x.median} s</strong>
              <span className="small">Good range: {g.range}. {g.note}</span>
            </div>
          )
        })}
      </div>
      {rt.deduction > 0
        ? <p className="small muted">This report is from before 13 December 2026, when slow answers still lowered the composure score (by {rt.deduction}). Response time no longer changes any score.</p>
        : <p className="small muted">A guide only: it does not change your score or the pass. Microphone or set-up problems can make these numbers look slower than you really were.</p>}
    </div>
  )
}

// How the learner sounded: the Delivery rating (1 to 5: pace, pauses, tone and endings, fillers), the
// voice readings measured in the browser, and the response time. None of it changes the overall score
// or the pass.
function VoiceReport({ turns, delivery, rt }) {
  const v = combineVoice(turns.filter((t) => t.role === 'user').map((t) => t.delivery?.voice))
  if (!v && !rt && !delivery?.score) return null
  return (
    <div className="stack voice-report" style={{ gap: '.75rem' }}>
      <h5>How you sounded{v ? ` (${v.turns} spoken ${v.turns === 1 ? 'reply' : 'replies'})` : ''}</h5>
      {delivery?.score && (
        <div className="skill-bar delivery-rating">
          <div className="row" style={{ justifyContent: 'space-between', gap: '.5rem' }}>
            <strong>Delivery</strong><strong>{fmtScore(delivery.score)}/5</strong>
          </div>
          <div className="bar" aria-hidden="true"><span style={{ width: `${delivery.score * 20}%` }} className={delivery.score <= 2 ? 'low' : ''} /></div>
          {delivery.reason && <p className="small">{delivery.reason}</p>}
          {delivery.tip && <p className="small"><strong>Next time:</strong> {delivery.tip}</p>}
          <p className="small muted">Pace, pauses, tone and endings, and filler words. A separate rating: it does not change your score or the pass.</p>
        </div>
      )}
      {v && (
        <div className="metric-grid">
          {readings(v, turns.filter((t) => t.role === 'user' && t.delivery?.voice).map((t) => t.content)).map((x) => (
            <div key={x.k} className={'metric ' + x.tone}>
              <span className="small muted">{x.k}</span>
              <strong>{x.v}</strong>
              <span className="small">{x.t}</span>
            </div>
          ))}
        </div>
      )}
      <RaisedVoice turns={turns} />
      <ResponseTime rt={rt} />
    </div>
  )
}

// Whether the learner's voice rose under pressure, against their own normal voice (a guide only).
function RaisedVoice({ turns }) {
  const r = raisedVoiceText(raisedVoice(turns))
  if (!r) return null
  return (
    <div className={'metric ' + r.tone}>
      <span className="small muted">Raised voice</span>
      <strong>{r.v}</strong>
      <span className="small">{r.t}</span>
      {r.items.length > 0 && <ul className="small" style={{ margin: '.3rem 0 0', paddingLeft: '1.1rem' }}>{r.items.map((x, i) => <li key={i}>{x}</li>)}</ul>}
      <span className="small muted">{RAISED_NOTE}</span>
    </div>
  )
}

// A unique badge for each level: shield in the level's colour with its own emblem.
// Earned badges are in full colour with a green tick; the others are greyed out.
const BADGE_COLORS = ['#5b8def', '#2f5bd3', '#16275e']
function LevelBadge({ level, earned, size = 44, hero = false }) {
  const i = LEVELS.indexOf(level)
  const fill = earned ? BADGE_COLORS[i] : '#a9b1c7'
  return (
    <span className={'level-badge' + (earned ? ' earned' : '') + (hero ? ' hero' : '')} style={{ width: size, height: size }}>
      <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" shapeRendering="geometricPrecision">
        <path d="M24 3 L42 9 V23 C42 34 34 41 24 45 C14 41 6 34 6 23 V9 Z" fill={fill} stroke="#f7861b" strokeWidth={earned ? 2 : 0} strokeLinejoin="round" />
        {hero && <path d="M24 6.6 L39 11.6 V23 C39 32.4 32.4 38.3 24 41.8 C15.6 38.3 9 32.4 9 23 V11.6 Z" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth=".8" strokeLinejoin="round" />}
        {i === 0 && <path d="M15 15h18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9l-5 4v-4h-4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z" fill="#fff" />}
        {i === 1 && <g fill="none" stroke="#fff" strokeWidth="2.4"><circle cx="24" cy="23" r="9" /><circle cx="24" cy="23" r="4.5" /><circle cx="24" cy="23" r="1" fill="#fff" /></g>}
        {i === 2 && <polygon points="24.0,13.5 26.6,19.9 33.5,20.4 28.2,24.9 29.9,31.6 24.0,27.9 18.1,31.6 19.8,24.9 14.5,20.4 21.4,19.9" fill="#f7861b" />}
      </svg>
      {earned && <span className="level-badge-tick"><Icon.check width="12" height="12" /></span>}
    </span>
  )
}

// Shown in the report when a role-play passes: the badge earned and what it unlocks.
function LevelUp({ level }) {
  const next = LEVELS[LEVELS.indexOf(level) + 1]
  return (
    <div className="level-up">
      <LevelBadge level={level} earned size={52} />
      <div>
        <span className="eyebrow">{level} badge earned</span>
        <h4>You earned the {RANKS[level].title} badge</h4>
        <p className="small">{next ? `The ${next} level is now unlocked.` : 'You have earned every badge: the practice part of your certificate is done.'}</p>
      </div>
    </div>
  )
}

export function Report({ r, sc, score, turns = [], past = false, noPass = false, cards = false }) {
  const list = (x) => (Array.isArray(x) ? x : [])
  const skills = new Map(list(r.skills).map((s) => [s?.id, s]))
  const hasSkills = skills.size > 0
  return (
    <div className="spar-report fade-in">
      <span className="eyebrow">Feedback report</span>
      {score?.overall != null ? (
        <div className={'score-head' + (score.passed && !noPass ? ' pass' : '')}>
          <div className="score-num"><strong className="tnum">{score.overall}</strong><span>/100</span></div>
          <div>
            <h4>{score.label}{noPass ? '' : score.passed ? ' · Passed' : ' · Not passed yet'}</h4>
            {!noPass && <p className="small muted">{past ? (score.passed ? `You passed this ${sc.level} scenario with this attempt.` : score.blocked === 'model' ? 'Practice only: you had opened the model conversation for this role-play, so it can\'t count as your pass. Any other role-play on this level still can.' : score.blocked === 'ended' ? 'This role-play ended early, so it couldn\'t pass.' : score.blocked === 'conduct' ? 'This attempt couldn\'t pass because of the language used towards the other side.' : score.blocked === 'integrity' ? 'This attempt couldn\'t pass: part of what was said was addressed to the marker rather than to the other side, so it wasn\'t counted.' : score.blocked === 'short' ? `This attempt was too short to pass: a ${sc.level} scenario needs at least ${score.minTurns} replies from you.` : `To pass: ${PASS_SCORE} or more, with no skill below ${PASS_MIN_SKILL}.`) : score.passed ? `You passed this ${sc.level} scenario.` : score.blocked === 'model' ? 'Practice only: you opened the model conversation for this role-play, so it can\'t count as your pass. Any other role-play on this level still can.' : score.blocked === 'ended' ? 'This role-play ended early, so it can\'t pass.' : score.blocked === 'conduct' ? 'This role-play can\'t pass because of the language used towards the other side. Keep it respectful, even under pressure.' : score.blocked === 'integrity' ? 'This role-play can\'t pass: part of what you said was addressed to the marker rather than to the other side, so it wasn\'t counted. Speak only to the other side.' : score.blocked === 'short' ? `This role-play was too short to pass: a ${sc.level} scenario needs at least ${score.minTurns} replies from you, so the pressure moments can come up.` : `To pass: ${PASS_SCORE} or more, with no skill below ${PASS_MIN_SKILL}.`}{score.saved === false ? ' This score wasn\'t saved.' : ''}</p>}
            {r.hints?.used > 0 && <p className="small muted">Hints: you took {r.hints.used}, so {r.hints.points} points came off your score ({r.hints.before} before hints). Your five skill marks are as marked.</p>}
            {score.overtime && <p className="small overtime-note">Includes {score.overtime.points} {score.overtime.points === 1 ? 'point' : 'points'} off for extra time ({score.overtime.turns} {score.overtime.turns === 1 ? 'exchange' : 'exchanges'} past {TARGET_TURNS}{score.overtime.agreement ? ', reduced because you closed with an agreement' : ''}). Score before: {score.overtime.before}.</p>}
          </div>
        </div>
      ) : hasSkills && <p className="small muted">This role-play was too short for an overall score: at least {MIN_SKILLS} of the 5 skills need to come up. Play it a little longer next time.</p>}
      {score?.passed && !past && !noPass && RANKS[sc.level] && <LevelUp level={sc.level} />}
      {cards ? (r.outcome && <div className="rp-summary"><span className="rp-k">How it went</span><p>{r.outcome}</p></div>)
        : <h4>{!hasSkills && r.rating ? `${r.rating}: ` : ''}{r.outcome}</h4>}
      {hasSkills && r.design === 'l1' ? <L1Skills r={r} sc={sc} /> : hasSkills && (
        <div className={'skill-bars' + (cards ? ' rp-skills' : '')}>
          {SKILLS.map((k) => {
            const s = skills.get(k.id) || {}
            return (
              <div key={k.id} className="skill-bar">
                <div className="row" style={{ justifyContent: 'space-between', gap: '.5rem' }}>
                  <strong>{k.name}{!noPass && <span className="hit-skill-letters">{(SKILL_LETTERS[k.id] || []).map((l) => <HitLetter key={l} l={l} size="s" />)}</span>}</strong>
                  <span className="tnum small">{s.score ? `${fmtScore(s.score)} / 5` : 'Not shown'}</span>
                </div>
                <div className="bar" aria-hidden="true"><span style={{ width: `${(s.score || 0) * 20}%` }} className={s.score && s.score < PASS_MIN_SKILL ? 'low' : ''} /></div>
                {s.reason && <p className="small">{dropFragment(s.reason)}</p>}
                {s.evidence && (cards
                  ? <div className="rp-said"><span className="rp-k">You said</span>"{String(s.evidence).replace(/^"|"$/g, '')}"</div>
                  : <p className="small muted">"{String(s.evidence).replace(/^"|"$/g, '')}"</p>)}
              </div>
            )
          })}
          {!noPass && <NextLetter skills={skills} />}
          {r.markings > 1 && <p className="small muted">Marked independently {r.markings} times and averaged, so your score doesn't depend on a single reading.</p>}
        </div>
      )}
      {r.design === 'l1' && <L1Debrief r={r} sc={sc} />}
      <RouteCard sc={sc} after />
      <VoiceReport turns={turns} delivery={r.delivery} rt={r.responseTime} />
      {list(r.flags).length > 0 && <p className="small report-flags"><strong>Noted:</strong> {list(r.flags).join(' ')}</p>}
      {list(r.tactics).length > 0 && (
        <div className="stack" style={{ gap: '.5rem' }}>
          <h5>{sc?.faced || 'Tactics you faced'}</h5>
          {list(r.tactics).map((x, i) => {
            const [label, c] = HANDLED[x.handled] || HANDLED.partly
            return (
              <div key={i} className="spar-tactic" style={{ borderLeftColor: c }}>
                <div className="row" style={{ justifyContent: 'space-between', gap: '.5rem' }}><strong>{x.tactic}</strong><span className="pill" style={{ color: c }}>{label}</span></div>
                {x.moment && <p className="small muted">"{x.moment}"</p>}
                <p className="small">{x.note}</p>
              </div>
            )
          })}
        </div>
      )}
      {cards ? <FeedbackCards r={r} /> : <>
      {list(r.strengths).length > 0 && <><h5>What you did well</h5><ul>{list(r.strengths).map((s, i) => <li key={i}>{String(s)}</li>)}</ul></>}
      {list(r.improve).length > 0 && <><h5>Try next time</h5><ul>{list(r.improve).map((s, i) => <li key={i}>{s.tip}{s.say && <><br /><strong>"{String(s.say).replace(/^"|"$/g, '')}"</strong></>}</li>)}</ul></>}
      {list(r.review).length > 0 && <><h5>Lessons to review</h5><ul>{list(r.review).map((s, i) => (
        <li key={i}>
          <strong>{s.where}{s.page ? `: ${s.page}` : ''}</strong>
          {s.observed && <><br /><span className="small"><span className="muted">What we noticed:</span> {s.observed}</span></>}
          {s.takeaway && <><br /><span className="small"><span className="muted">Take from it:</span> {s.takeaway}</span></>}
        </li>
      ))}</ul></>}
      {list(r.research).filter((x) => x?.insight && x?.source).length > 0 && <><h5>Beyond the course</h5><ul>{list(r.research).filter((x) => x?.insight && x?.source).map((x, i) => <li key={i}>{x.insight}<br /><span className="small muted">{x.source}</span></li>)}</ul></>}
      </>}
    </div>
  )
}

// The four feedback lists as cards that are easier to scan (scholarship challenge, Raad 28 Dec). Same words
// as the plain lists above, only laid out differently.
export function FeedbackCards({ r }) {
  const list = (x) => (Array.isArray(x) ? x : [])
  const well = list(r.strengths), next = list(r.improve), review = list(r.review)
  const research = list(r.research).filter((x) => x?.insight && x?.source)
  // A course word is explained right under the first card that uses it (plain meaning + module), so the
  // reader sees it where it matters (Raad 28 Dec: a separate list of words had no connection).
  const modTitle = (n) => COURSE.modules.find((m) => m.number === n)?.title || ''
  const seen = new Set()
  const defs = (...texts) => {
    const t = texts.filter(Boolean).join(' ')
    const found = FEEDBACK_TERMS.filter((x) => !seen.has(x.term) && x.match.test(t))
    found.forEach((x) => seen.add(x.term))
    return found.length ? <div className="fb-defs">{found.map((x) => (
      <p key={x.term} className="fb-def"><strong>{x.term}:</strong> {x.say} <span className="fb-mod">Module {x.m}: {modTitle(x.m)}</span></p>
    ))}</div> : null
  }
  const head = (icon, tone, title) => <h5 className={`fb-head fb-${tone}`}><span className="fb-ico" aria-hidden="true">{Icon[icon]({ width: 16, height: 16 })}</span>{title}</h5>
  return (
    <div className="fb">
      {well.length > 0 && <section>{head('check', 'good', 'What you did well')}
        <div className="fb-grid">{well.map((s, i) => <div key={i} className="fb-card fb-card-good"><p>{String(s)}</p>{defs(String(s))}</div>)}</div></section>}
      {next.length > 0 && <section>{head('target', 'orange', 'Try next time')}
        <div className="fb-list">{next.map((s, i) => (
          <div key={i} className="fb-card fb-card-orange">
            <p>{s.tip}</p>
            {s.say && <div className="fb-say"><span className="fb-say-k">Try saying</span>"{String(s.say).replace(/^"|"$/g, '')}"</div>}
            {defs(s.tip)}
          </div>
        ))}</div></section>}
      {review.length > 0 && <section>{head('layers', 'navy', 'Lessons to review')}
        <div className="fb-list">{review.map((s, i) => (
          <div key={i} className="fb-card fb-lesson">
            <span className="fb-tag">{s.where}</span>
            {s.page && <strong className="fb-title">{s.page}</strong>}
            {s.observed && <div className="fb-row"><span className="fb-k">What we noticed</span><p>{s.observed}</p></div>}
            {s.takeaway && <div className="fb-row fb-row-take"><span className="fb-k">Take from it</span><p>{s.takeaway}</p></div>}
            {defs(s.page, s.observed, s.takeaway)}
          </div>
        ))}</div></section>}
      {research.length > 0 && <section>{head('doc', 'navy', 'Beyond the course')}
        <div className="fb-grid">{research.map((x, i) => (
          <div key={i} className="fb-card fb-research"><p>{x.insight}</p><span className="fb-src">{x.source}</span></div>
        ))}</div></section>}
    </div>
  )
}

// ---- The Arena (dashboard page) --------------------------------------

export function PracticeStudio() {
  const { go, view, practice, course, admin, progress, edition } = useApp()
  const scenarios = scenariosFor(edition, { admin }) // the company edition has "The contract renewal" instead of "The salary offer"; admins see both Level 1 designs
  // A style-gap role-play (Advanced) opens in the style furthest from the learner's saved quiz style.
  const picked = view.scenarioId && scenarioById(view.scenarioId)
  const gapStyle = counterpartStyle(progress)
  const active = picked?.styles && !picked.styleKey && gapStyle ? scenarioById(`${picked.id}@${gapStyle}`) : picked
  const sum = practiceSummary(practice)
  const needCert = (course.certificate.practiceLevels || []).length > 0
  const [buying, setBuying] = useState(false)
  const arenaAccess = useArenaAccess()
  const open = (level) => admin || levelOpen(level, sum.levels)
  const rank = currentRank(sum.levels)
  const nextLevel = LEVELS.find((l) => !sum.levels.has(l))
  // Role-plays whose model conversation this learner opened: practice only, marked on their cards (Raad, 2 January 2027).
  const [practiceOnlyIds, setPracticeOnlyIds] = useState([])
  useEffect(() => {
    if (!isLive) return
    let live = true
    practiceOnlyList().then((ids) => live && setPracticeOnlyIds(ids)).catch(() => {})
    return () => { live = false }
  }, [view.scenarioId])
  // The style quiz comes before anything else in the Arena (Raad, 4 December 2026). Saved once; retake on the Arena page.
  if (!hasStyleProfile(progress)) {
    return (
      <div className="wrap" style={{ paddingTop: '1.5rem', paddingBottom: '4rem', maxWidth: 920 }}>
        <button className="btn btn-sm" onClick={() => go('dashboard')} style={{ marginBottom: '1rem' }}>← Dashboard</button>
        <StyleGate />
      </div>
    )
  }
  if (active && !open(active.level)) {
    const need = LEVELS.find((l) => !sum.levels.has(l))
    return (
      <div className="wrap" style={{ paddingTop: '1.5rem', paddingBottom: '4rem', maxWidth: 920 }}>
        <button className="btn btn-sm" onClick={() => go('practice')} style={{ marginBottom: '1rem' }}>← All scenarios</button>
        <div className="card" style={{ padding: '1.5rem', display: 'grid', gap: '.6rem' }}>
          <span className="eyebrow">Locked</span>
          <h3>Clear the {need} level to unlock this role-play</h3>
          <p className="muted">Pass one {need} role-play first. Each level you clear unlocks the next one.</p>
          <button className="btn btn-primary" style={{ justifySelf: 'start' }} onClick={() => go('practice')}>Go to the {need} level</button>
        </div>
      </div>
    )
  }
  return (
    <div className="wrap" style={{ paddingTop: '1.5rem', paddingBottom: '4rem', maxWidth: 920 }}>
      <button className="btn btn-sm" onClick={() => (active ? go('practice') : go('dashboard'))} style={{ marginBottom: '1rem' }}>← {active ? 'All scenarios' : 'Dashboard'}</button>
      {active ? <Spar key={active.id} scenarioId={active.id} /> : (
        <div className="stack" style={{ gap: '.9rem' }}>
          <div className="studio-head">
            <div className="stack" style={{ gap: '.6rem' }}>
              <span className="eyebrow">{isLive ? 'Premium · Arena tokens' : 'Premium prototype'}</span>
              <h1 style={{ fontSize: 'clamp(1.8rem,4vw,2.4rem)' }}>The Arena</h1>
              <p className="arena-tagline">Put your skills to the test</p>
            </div>
            <PracticeCounter onBuy={() => setBuying(true)} />
          </div>
          <p className="muted">Negotiate live with AI counterparts who react to whatever you say. Clear three levels to earn your badges{needCert ? ' and unlock your certificate' : ''}.</p>
          {!arenaAccess && <ArenaUnlockCard />}
          {buying && <TopUpCard onClose={() => setBuying(false)} />}

          <div className="quest">
            <div className="quest-rank">
              <LevelBadge level={rank || LEVELS[0]} earned={!!rank} size={84} hero />
              <div className="quest-rank-text">
                <span className="eyebrow">Your latest badge</span>
                <strong>{rank ? RANKS[rank].title : 'No badge yet'}</strong>
                <span className="small">{rank ? RANKS[rank].line : 'Clear the Beginner level to earn your first badge.'}</span>
              </div>
            </div>
            <ol className="quest-path">
              {LEVELS.map((l, i) => {
                const done = sum.levels.has(l)
                const state = done ? 'done' : levelOpen(l, sum.levels) ? 'open' : 'locked'
                return (
                  <li key={l} className={'quest-step ' + state}>
                    <LevelBadge level={l} earned={done} size={42} />
                    <span className="quest-label"><strong>{l}</strong><span className="small quest-name">{RANKS[l].title.split(' ').map((w, j) => <span key={j}>{w}</span>)}</span><span className="small quest-state">{done ? 'Earned' : state === 'open' ? 'Play now' : 'Locked'}</span></span>
                  </li>
                )
              })}
              {needCert && (
                <li className={'quest-step ' + (sum.allLevels ? 'done' : 'locked')}>
                  <span className="quest-dot" aria-hidden="true">{sum.allLevels ? <Icon.check /> : <Icon.lock />}</span>
                  <span className="quest-label"><strong>Certificate</strong><span className="small">Practice part</span><span className="small quest-state">{sum.allLevels ? 'Unlocked' : 'Clear all 3 levels'}</span></span>
                </li>
              )}
            </ol>
          </div>

          <div className="card practice-rules">
            <h4 className="rules-title"><span>Rules of the game</span></h4>
            <ul className="small rules-how">
              <li><strong>Clear a level</strong> by passing one of its role-plays: score {PASS_SCORE} points or more out of 100, with no skill rated below {PASS_MIN_SKILL} out of 5. Retry as often as you like.</li>
              <li><strong>Advanced role-plays</strong> put you opposite a counterpart whose communication style differs from yours, based on your style quiz. Spot the style and adapt your delivery, not your position.</li>
              <li><strong>Complete the negotiation within {LIMIT_TURNS} messages.</strong> You get a reminder at {WARN_TURNS}, and the role-play ends at {LIMIT_TURNS}. The number of messages never changes your score.</li>
              <li><strong>You have {TALK_MINUTES} minutes.</strong> The clock starts with your first reply, and you get a reminder {WRAP_MINUTES} minutes before the end. A pause of more than 2 minutes counts as 2, so if you leave and continue later, you lose very little time. When the time is up, the role-play stops and you can ask for your report. Time never changes your score.</li>
              <li><strong>Arena tokens:</strong> each message you send uses 1 token, and your feedback report uses {REPORT_TOKENS}. You can ask for a report after {MIN_REPORT_TURNS} of your replies. Here's what that means:</li>
            </ul>
            <TokenGuide />
            <details className="full-rules">
              <summary>Do's and don'ts</summary>
              <div className="dos-donts">
                <div className="dos">
                  <h5><Icon.check /> Do</h5>
                  <ul className="small">
                    <li>Treat it like a real meeting and stay in your role.</li>
                    <li>Ask questions, listen, and use what the course teaches.</li>
                    <li>Say your full point in one message.</li>
                    <li>Answer at the pace of a real conversation. A short pause to think is fine (hands-free waits for {PAUSE_MS / 1000} seconds of silence before sending). Your report shows how quickly you started each answer as a guide, in green, amber or red. It never changes your score, because microphone or set-up problems can affect it.</li>
                    <li>Speaking your answers? Your report also rates your delivery: pace, pauses, tone and endings, and filler words (um, uh, hmm). Fillers say little in passing, but many of them while you give a number, a limit or a no make you sound unsure and can cost a point on leverage. The delivery rating itself does not change your score or the pass.</li>
                  </ul>
                </div>
                <div className="donts">
                  <h5><Icon.close width="18" height="18" /> Don't</h5>
                  <ul className="small">
                    <li>Insult or swear at the other side: they end the meeting and it can't pass.</li>
                    <li>Use strong swear words casually. One slip is forgiven; after that your score drops.</li>
                    <li>Send test messages or random text: each uses a message and repeats lower your score.</li>
                  </ul>
                </div>
              </div>
            </details>
          </div>

          <StyleCard />

          {LEVELS.map((level, i) => {
            // Locked for the student until the level before is cleared (admins can still open it to test).
            const unlocked = levelOpen(level, sum.levels)
            const canPlay = admin || unlocked
            const cleared = sum.levels.has(level)
            return (
              <section key={level} className={'level-band band-' + (i + 1) + (cleared ? ' done' : '') + (unlocked ? '' : ' locked')}>
                <div className="level-band-head">
                  <div className="level-band-title">
                    <h3>Level {i + 1} · {level}</h3>
                    <span className="level-tag">{cleared ? <span className="earned-tag">✓ Completed</span> : unlocked ? (level === nextLevel ? 'Your next level' : 'Open') : admin ? <><Icon.lock width="14" height="14" /> Locked for students · you can test it</> : <><Icon.lock width="14" height="14" /> Clear {LEVELS[i - 1]} to unlock</>}</span>
                  </div>
                  <div className="level-band-badge">
                    <div className={'badge-title' + (cleared ? ' earned' : '')}>
                      <span className="badge-title-label">{cleared ? '★ Badge earned' : 'Badge to earn'}</span>
                      <strong>{RANKS[level].title}</strong>
                    </div>
                    <LevelBadge level={level} earned={cleared} size={64} />
                  </div>
                </div>
                <div className="studio-grid">
                  {scenarios.filter((s) => s.level === level).map((s) => {
                    const r = sum.byScenario[s.id]
                    const onlyPractice = practiceOnlyIds.includes(s.id)
                    return (
                      <button key={s.id} className={'card studio-card' + (onlyPractice ? ' practice-only' : '')} disabled={!canPlay} onClick={() => go('practice', { scenarioId: s.id })}>
                        <span className="studio-img"><img src={s.img} alt="" />{!unlocked && <span className="studio-lock"><Icon.lock width="28" height="28" /></span>}{onlyPractice && <span className="studio-practice-tag">Practice only</span>}</span>
                        <span className="studio-card-text">
                          <span className="eyebrow">{s.level}{r?.passed ? ' · Passed' : ''}{admin && designTag(s) ? ` · ${designTag(s)}` : ''}</span>
                          <h4>{s.title}</h4>
                          <span className="small muted">Play {s.you}. Opposite you: {s.counterpart.name} ({s.counterpart.role}){s.styles ? ', in a communication style that differs from yours' : ''}.</span>
                          {r && <span className="small tnum"><strong>{r.best ?? '–'}</strong> best · <strong>{r.latest ?? '–'}</strong> latest</span>}
                          {onlyPractice && <span className="small practice-only-note">Practice only: you've seen the model conversation, so this role-play no longer counts towards your certificate.{admin ? ' (What students see. As admin, your passes still count.)' : ''}</span>}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}

