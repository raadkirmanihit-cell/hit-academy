import { useState } from 'react'
import { useApp } from '../App.jsx'
import { QUESTIONS, SCALE } from '../content/self-eval.js'

// End-of-module skill check on the "Key takeaways" page. It asks this module's statements from the
// course self-evaluation (content/self-eval.js), so no skill is rated under two different wordings.
// Answers are saved in progress.selfEval.check[moduleId] and pre-fill the final self-evaluation.
export default function Confidence({ module }) {
  const { progress, saveSelfEvalCheck } = useApp()
  const qs = QUESTIONS.filter((q) => q.area === module.id)
  const se = progress.selfEval || {}
  const saved = se.check?.[module.id]
  const before = se.before?.answers || {}
  const hasBefore = qs.some((q) => before[q.id])
  const [vals, setVals] = useState(saved?.answers || {})
  const [editing, setEditing] = useState(!saved)
  if (!qs.length) return null
  const complete = qs.every((q) => vals[q.id])

  function submit() {
    saveSelfEvalCheck(module.id, vals)
    setEditing(false)
  }
  const avg = (o) => { const xs = qs.map((q) => o[q.id]).filter(Boolean); return xs.length ? xs.reduce((a, x) => a + x, 0) / xs.length : null }

  return (
    <section className="activity confidence" aria-label="Skill check">
      <div className="activity-head">
        <span className="activity-kind">Skill check · end of the module</span>
        <h3>How would you rate yourself now?</h3>
        <p className="muted">{hasBefore
          ? 'These are the statements from your starting self-evaluation that this module covers. Rate them again to see the change. Your answers carry over to the final self-evaluation, so you won\'t need to rate them from scratch at the end. Only you can see this.'
          : 'These are the statements from the course self-evaluation that this module covers. Rate each from 1 to 5. Your answers carry over to the final self-evaluation at the end of the course. Only you can see this.'}</p>
      </div>
      {editing ? (
        <>
          <div className="conf-list">
            {qs.map((q) => (
              <div key={q.id} className="conf-row">
                <span id={`cf-${q.id}`}>{q.text}</span>
                <div className="conf-scale" role="radiogroup" aria-labelledby={`cf-${q.id}`}>
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button key={v} type="button" role="radio" aria-checked={vals[q.id] === v} title={SCALE[v]} aria-label={`${v}: ${SCALE[v]}`}
                      className={'conf-dot' + (vals[q.id] === v ? ' on' : '')} onClick={() => setVals((x) => ({ ...x, [q.id]: v }))}>{v}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="row small muted" style={{ justifyContent: 'space-between' }}><span>1 = {SCALE[1].toLowerCase()}</span><span>5 = {SCALE[5].toLowerCase()}</span></div>
          <button className="btn btn-dark btn-sm" style={{ justifySelf: 'start' }} disabled={!complete} onClick={submit}>Save my ratings</button>
        </>
      ) : hasBefore ? (
        <>
          <div className="conf-list">
            {qs.map((q) => {
              const b = before[q.id] || 0, a = vals[q.id] || 0, d = a - b
              return (
                <div key={q.id} className="conf-compare">
                  <span>{q.text}</span>
                  <div className="conf-bars" aria-label={`At the start ${b || 'not rated'}, now ${a} of 5`}>
                    <div className="conf-bar before"><span style={{ width: (b / 5) * 100 + '%' }} /><em>Start {b || '–'}</em></div>
                    <div className="conf-bar after"><span style={{ width: (a / 5) * 100 + '%' }} /><em>Now {a}</em></div>
                  </div>
                  <strong className={'conf-delta tnum' + (d > 0 ? ' up' : d < 0 ? ' down' : '')}>{b ? (d > 0 ? '+' + d : d) : ''}</strong>
                </div>
              )
            })}
          </div>
          {(() => {
            const d = avg(vals) - avg(before)
            return <p className="feedback neutral"><b>{d > 0.05 ? `You rate these skills ${d.toFixed(1)} points higher on average than at the start.` : 'Your ratings are about where they started.'}</b>
              <span>{d > 0.05 ? 'Keep it growing: use the planner on the next page before your next real negotiation.' : 'That\'s useful to know. Pick the skill you rated lowest and revisit that lesson, or practise it in the Arena.'}</span></p>
          })()}
          <button className="btn btn-sm" style={{ justifySelf: 'start' }} onClick={() => setEditing(true)}>Change my ratings</button>
        </>
      ) : (
        <>
          <p className="feedback good"><b>Saved.</b><span>These ratings are filled in for you when you take the final self-evaluation.</span></p>
          <button className="btn btn-sm" style={{ justifySelf: 'start' }} onClick={() => setEditing(true)}>Change my ratings</button>
        </>
      )}
    </section>
  )
}
