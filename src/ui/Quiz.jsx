import { useState } from 'react'
import { useApp } from '../App.jsx'
import { moduleState } from '../platform/progress.js'
import { backend, isLive } from '../platform/backend.js'
import { Icon } from './icons.jsx'
import { Explanation } from './explain.jsx'

const KEYS = 'ABCD'
// The tapped option holds at least this long before the result eases in, so a fast and a slow answer
// from the server feel the same (Raad, 30 December 2026: no abrupt reveal).
const MIN_CHECK_MS = 450
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

// The graded quiz. The website has no answers (Raad, 30 December 2026): when the student picks an
// option, the server checks it and sends back that question's result and explanations
// (backend.checkAnswer, api/content.js). The first pick of each question is the one that counts.
export default function Quiz({ module }) {
  const { progress, saveQuiz, notify } = useApp()
  const { questions, passMark } = module.quiz
  const prev = moduleState(progress, module.id).quiz
  const [phase, setPhase] = useState(prev?.passed ? 'summary' : 'intro')
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState({})
  const [results, setResults] = useState({}) // questionId -> { pick, correct, right, fb, rightFb }
  const [checking, setChecking] = useState(null) // the option being checked
  const [attempt, setAttempt] = useState(null) // the signed attempt from the server
  const [sending, setSending] = useState(false)
  const q = questions[i]
  const res = results[q?.id]
  const need = Math.ceil(passMark * questions.length)

  function start() {
    setAnswers({}); setResults({}); setAttempt(null); setChecking(null); setI(0); setPhase('run')
    // Wake the server while the student reads the first question, so the first tap isn't slower.
    if (isLive) backend.loadModules([]).catch(() => {})
  }

  async function pick(k) {
    if (res || checking != null) return
    setChecking(k)
    try {
      const [r] = await Promise.all([backend.checkAnswer({ module, questionId: q.id, pick: k, attempt }), wait(MIN_CHECK_MS)])
      if (r.attempt) setAttempt(r.attempt)
      setAnswers((a) => ({ ...a, [q.id]: r.pick }))
      setResults((x) => ({ ...x, [q.id]: r }))
    } catch (e) {
      if (e?.status === 409) { notify(e.message, 6000); setPhase('intro') }
      else if (e?.status) notify(e.message, 6000)
      else notify('We could not check your answer. Please check your connection and tap your answer again.', 6000)
    } finally {
      setChecking(null)
    }
  }

  async function nextQ() {
    if (i < questions.length - 1) { setI(i + 1); return }
    let correct = questions.filter((qq) => results[qq.id]?.correct).length
    let score = correct / questions.length
    let passed = score >= passMark
    // Live site: the server marks the quiz from the answers it checked and keeps the result, which the
    // certificate relies on.
    if (isLive) {
      setSending(true)
      let r = null
      try { r = await backend.gradeQuiz(module.id, attempt) } catch (e) {
        setSending(false)
        if (e?.status === 409) { notify(e.message, 6000); setPhase('intro'); return }
        notify(e?.status ? e.message : 'Your score could not be saved. Please check your connection and press "See my score" again.', 6000)
        return
      }
      setSending(false)
      ;({ correct, score, passed } = r)
    }
    saveQuiz(module.id, { score, correct, total: questions.length, passed, answers, review: results, at: new Date().toISOString() })
    notify(passed ? 'Quiz passed. Well done!' : `Not quite. You need ${need} correct to pass.`)
    setPhase('result')
  }

  if (phase === 'intro' || phase === 'summary') {
    return (
      <div className="activity">
        <div className="activity-head">
          <span className="activity-kind">Graded quiz</span>
          <h3>{questions.length} questions · pass mark {Math.round(passMark * 100)}% ({need} correct)</h3>
          <p className="muted">You'll get feedback after every answer. You can retake the quiz as often as you like; your best score counts.</p>
        </div>
        {prev && <div className={'feedback ' + (prev.passed ? 'good' : 'neutral')}><b>{prev.passed ? 'Passed' : 'Not passed yet'}</b><span className="tnum">Best score {Math.round(prev.best * 100)}% · {prev.attempts} attempt{prev.attempts > 1 ? 's' : ''}</span></div>}
        <div className="row">
          <button className="btn btn-primary" onClick={start}>{prev ? 'Retake quiz' : 'Start quiz'} <Icon.arrowR /></button>
          {prev?.last?.review && <button className="btn" onClick={() => { setAnswers(prev.last.answers || {}); setResults(prev.last.review); setPhase('result') }}>Review last attempt</button>}
        </div>
      </div>
    )
  }

  if (phase === 'result') {
    const correct = questions.filter((qq) => results[qq.id]?.correct).length
    const passed = correct / questions.length >= passMark
    return (
      <div className="stack" style={{ gap: '1.25rem' }}>
        <div className="card score-hero celebrate">
          <span className="eyebrow">{passed ? 'Passed' : 'Not passed yet'}</span>
          <div className="big tnum" style={{ color: passed ? 'var(--good)' : 'var(--bad)' }}>{correct}/{questions.length}</div>
          <p className="muted" style={{ maxWidth: '50ch' }}>{passed ? 'Great work. Continue to the key takeaways to wrap up the module.' : `You need ${need} correct answers to pass. Review the feedback below, revisit the lessons, and try again.`}</p>
          <div className="row" style={{ justifyContent: 'center' }}><button className="btn" onClick={start}>Retake quiz</button></div>
        </div>
        <div className="card" style={{ padding: '0 1.25rem' }}>
          {questions.map((qq, n) => {
            const r = results[qq.id]
            const opt = r ? qq.options[r.pick] : null
            const right = r ? qq.options[r.right] : null
            return (
              <div className="review-item" key={qq.id}>
                <span className="small muted">Question {n + 1}{qq.added ? <span data-added="true" className="pill" style={{ marginLeft: '.5rem' }}>Added question</span> : null}</span>
                <strong>{qq.q}</strong>
                <span style={{ color: r?.correct ? 'var(--good)' : 'var(--bad)' }}>{r?.correct ? '✓' : '✗'} Your answer: {opt ? opt.t : 'No answer'}</span>
                {r && !r.correct && right && <span className="small">Correct answer: {right.t}</span>}
                {r && <span className="small muted"><Explanation fb={r.correct ? r.fb : r.rightFb} /></span>}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const answered = !!res
  return (
    <div className="activity quiz-q" data-added={q.added ? 'true' : undefined}>
      <div className="quiz-top">
        <span className="activity-kind">Question {i + 1} of {questions.length}</span>
        <div className="bar" style={{ width: 160 }}><span style={{ width: ((i + (answered ? 1 : 0)) / questions.length) * 100 + '%' }} /></div>
      </div>
      <h3 style={{ fontFamily: 'var(--f-body)', fontWeight: 600, lineHeight: 1.4 }}>{q.q}</h3>
      <div className="choice-list" role="radiogroup" aria-busy={checking != null} aria-live="polite">
        {q.options.map((o, k) => {
          let cls = 'choice'
          if (answered) cls += k === res.right ? ' correct' : k === res.pick ? ' wrong' : ''
          else if (k === checking) cls += ' picked checking'
          const fb = answered ? (k === res.pick ? res.fb : k === res.right ? res.rightFb : '') : ''
          return (
            <button key={k} className={cls} disabled={answered || checking != null} onClick={() => pick(k)} role="radio" aria-checked={answered ? k === res.pick : k === checking}>
              <span className="key">{KEYS[k]}</span>
              <span>{o.t}</span>
              {fb && <span className="fb quiz-reveal"><Explanation fb={fb} /></span>}
            </button>
          )
        })}
      </div>
      {answered && (
        <div className={'feedback quiz-reveal ' + (res.correct ? 'good' : 'bad')}>
          <b>{res.correct ? 'Correct' : 'Not quite'}</b>
          <span>{res.correct ? 'Read the explanation above, then continue.' : 'Your answer and the correct answer are both explained above.'}</span>
        </div>
      )}
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn btn-dark" disabled={!answered || sending} onClick={nextQ}>{sending ? 'Checking…' : i === questions.length - 1 ? 'See my score' : 'Next question'} <Icon.arrowR /></button>
      </div>
    </div>
  )
}
