import { useState } from 'react'
import { useArenaDe, STYLE_TITLES_DE } from './arenaDe.js'
import { useApp } from '../App.jsx'
import { SCALES, STYLE_QUIZ, QUIZ_POINTS, positionsFrom, counterpartFor, hasStyleProfile } from '../content/style-profile.js'

// The Arena's style quiz and style-gap helpers (Raad, 4 December 2026). Before anything else in the Arena, the
// learner takes the "your style" quiz once (saved in progress.arenaStyle, Arena only, never sent to the HIT Mentor).
// The Advanced role-plays then put them opposite a counterpart in the style furthest from theirs, and name the two
// scales where they differ most, without naming the style: spotting it from behaviour is part of the practice.

// One question at a time: two opposite answers (A and B) with a 5-point scale between them. The learner taps
// where they sit, then moves on. Answers are 0 (just like A) to 4 (just like B), keyed by question id.
export function StyleQuiz({ onDone, onCancel }) {
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState({})
  const item = STYLE_QUIZ[i]
  const val = answers[item.id]
  const last = i === STYLE_QUIZ.length - 1
  const next = () => (last ? onDone(answers) : setI(i + 1))
  return (
    <section className="activity style-quiz">
      <div className="activity-head">
        <span className="activity-kind">Your style · {i + 1} of {STYLE_QUIZ.length}</span>
        <h3>{item.q}</h3>
        <p className="muted small">Place yourself between the two answers: tap the point that fits how you would most naturally act at work. There are no right answers.</p>
      </div>
      <div className="style-quiz-bar" aria-hidden="true"><span style={{ width: `${(i / STYLE_QUIZ.length) * 100}%` }} /></div>
      <div className="style-quiz-pair">
        <p className={'style-quiz-pole a' + (val != null && val < 2 ? ' on' : '')}><span className="tag">A</span>{item.A}</p>
        <div className="style-quiz-scale" role="radiogroup" aria-label="Where do you sit between A and B?">
          <div className="line" aria-hidden="true" />
          {QUIZ_POINTS.map((label, v) => (
            <button key={v} type="button" role="radio" aria-checked={val === v} className={'pt' + (val === v ? ' on' : '')} onClick={() => setAnswers({ ...answers, [item.id]: v })}>
              <span className="dot" /><span className="lbl">{label}</span>
            </button>
          ))}
        </div>
        <p className={'style-quiz-pole b' + (val != null && val > 2 ? ' on' : '')}><span className="tag">B</span>{item.B}</p>
      </div>
      <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" disabled={val == null} onClick={next}>{last ? 'See my style' : 'Next'}</button>
        {i > 0 && <button type="button" className="btn btn-sm" onClick={() => setI(i - 1)}>← Back</button>}
        {onCancel && <button type="button" className="btn btn-sm" onClick={onCancel}>Cancel</button>}
      </div>
    </section>
  )
}

// Your style on the eight scales, read-only.
function StyleMap({ positions }) {
  const pct = (x) => `${(x / 4) * 100}%`
  return (
    <ol className="cscales-list style-map">
      {SCALES.map((s) => (
        <li key={s.key} className="cscale">
          <h4>{s.n}. {s.title}</h4>
          <div className="cscale-row">
            <span className="cscale-end left"><strong>{s.left}</strong></span>
            <div className="cscale-track">
              <div className="bar" />
              <span className="stop static" style={{ left: pct(positions[s.key]), background: 'var(--orange)', borderColor: 'var(--orange)' }}><span className="mk" style={{ background: 'var(--orange)' }}>You</span></span>
            </div>
            <span className="cscale-end right"><strong>{s.right}</strong></span>
          </div>
        </li>
      ))}
    </ol>
  )
}

// The quiz gate: shown in place of the Arena until the learner has a saved style.
export function StyleGate() {
  const { go, saveArenaStyle } = useApp()
  return (
    <div className="stack" style={{ gap: '1rem' }}>
      <div className="card" style={{ padding: '1.25rem 1.4rem', display: 'grid', gap: '.4rem' }}>
        <span className="eyebrow">The Arena · before you start</span>
        <h2 style={{ fontSize: 'clamp(1.4rem,3vw,1.8rem)' }}>First, your communication style</h2>
        <p className="muted">Sixteen quick questions (about three minutes), each with two opposite answers, place you on the eight culture scales from Module 3, Lesson 5. In the Advanced role-plays, where you earn the Master Negotiator badge, the Arena then plays your counterpart in a style that differs from yours, so you practise bridging a real gap. Your answers are kept for the Arena only, and you can retake the quiz any time.</p>
      </div>
      <StyleQuiz onDone={(answers) => saveArenaStyle(answers, positionsFrom(answers))} onCancel={() => go('dashboard')} />
    </div>
  )
}

// On the Arena page: the saved style, with the map and a retake.
export function StyleCard() {
  const { progress, saveArenaStyle } = useApp()
  const [retake, setRetake] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const de = useArenaDe()
  if (!hasStyleProfile(progress)) return null
  if (retake) return <StyleQuiz onDone={(answers) => { saveArenaStyle(answers, positionsFrom(answers)); setRetake(false) }} onCancel={() => setRetake(false)} />
  return (
    <div className="card style-card">
      <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        {de ? <p className="small" style={{ margin: 0 }}><strong>Ihr Kommunikationsstil ist gespeichert.</strong> In den Rollenspielen der Stufe Profi unterscheidet sich der Stil Ihres Gegenübers von Ihrem.</p>
          : <p className="small" style={{ margin: 0 }}><strong>Your communication style is saved.</strong> In the Advanced role-plays, your counterpart's style differs from yours.</p>}
        <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={() => setShowMap(!showMap)}>{de ? (showMap ? 'Stilkarte ausblenden' : 'Ihre Stilkarte ansehen') : `${showMap ? 'Hide' : 'See'} your style map`}</button>
          <button type="button" className="btn btn-sm" onClick={() => setRetake(true)}>{de ? 'Quiz wiederholen' : 'Retake the quiz'}</button>
        </div>
      </div>
      {showMap && <StyleMap positions={progress.arenaStyle.positions} />}
    </div>
  )
}

// The style a style-gap role-play uses for this learner: the one furthest from their saved style.
export const counterpartStyle = (progress) => (hasStyleProfile(progress) ? counterpartFor(progress.arenaStyle.positions).style : null)

// Shown at the top of a style-gap role-play.
export function StyleGapNote({ sc }) {
  const { progress } = useApp()
  const de = useArenaDe()
  if (!hasStyleProfile(progress)) return null
  const { top } = counterpartFor(progress.arenaStyle.positions, sc.styleKey)
  if (de) return <p className="small style-gap-note">Aus Ihrem Stil-Quiz: In diesem Rollenspiel unterscheiden Sie sich von {sc.counterpart.name} am stärksten bei <strong>{top.map((s) => STYLE_TITLES_DE[s.title] || s.title).join(' und ')}</strong>. Erkennen Sie das Verhalten und passen Sie Ihre Art an, nicht Ihre Position: Hold, Inquire, Translate.</p>
  return <p className="small style-gap-note">From your style quiz: in this role-play you and {sc.counterpart.name} differ most on <strong>{top.map((s) => s.title).join(' and ')}</strong>. Spot the behaviour, then adapt your delivery, not your position: Hold, Inquire, Translate.</p>
}
