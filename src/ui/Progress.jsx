import { useApp } from '../App.jsx'
import { certificateChecklist, courseStats } from '../platform/progress.js'
import { RANKS } from '../coach/scoring.js'
import { useArenaAccess } from '../coach/plan.jsx'
import { MODULE_PRICE, money } from '../content/pricing.js'
import { Icon } from './icons.jsx'

// The progress summary: everything the certificate of completion needs, done and still to do.
// The rules come from course.certificate and platform/progress.js, so the list always matches them.

const pctLabel = (n) => `${n}%`

function moduleStatus(it, owned) {
  if (!it.released) return { tone: '', text: 'Coming soon' }
  if (!owned.has(it.id)) return { tone: '', text: 'Locked' }
  if (it.complete) return { tone: 'good', text: 'Complete' }
  const done = it.groups.reduce((a, g) => a + g.done, 0)
  if (!done && !it.quiz.attempts) return { tone: '', text: 'Not started' }
  return { tone: 'orange', text: 'In progress' }
}

function moduleLine(it, owned) {
  if (!it.released) return 'Not released yet'
  const done = it.groups.reduce((a, g) => a + g.done, 0)
  const total = it.groups.reduce((a, g) => a + g.total, 0)
  const quiz = it.quiz.passed ? `quiz passed (best ${Math.round((it.quiz.best || 0) * 100)}%)` : it.quiz.attempts ? 'quiz not passed yet' : 'quiz not taken'
  if (!owned.has(it.id) && !done) return `${total} sections and a graded quiz`
  return `${done} of ${total} sections · ${quiz}`
}

function selfEvalLine(it, n) {
  if (it.complete) return 'Starting ratings and all module checks done'
  const parts = []
  if (!it.beforeOk) parts.push('starting ratings')
  if (it.missing.length) parts.push(`${it.missing.length} of ${n} module checks`)
  return parts.join(' and ') + ' still to do'
}
const selfEvalStatus = (it) => ({ tone: it.complete ? 'good' : '', text: it.complete ? 'Complete' : 'Not finished' })

function arenaLine(it) {
  const n = it.levels.filter((l) => l.passed).length
  return `${n} of ${it.levels.length} levels passed`
}

// Short version for the dashboard: one line per module and one for the Arena.
export function ProgressSummaryCard() {
  const { course, modules, progress, practice, owned, go } = useApp()
  const stats = courseStats(course, modules, progress, practice)
  const items = certificateChecklist(course, modules, progress, practice)
  const left = items.filter((i) => !i.complete).length
  return (
    <div className="card prog-card">
      <div className="prog-card-head">
        <div>
          <span className="eyebrow">Progress summary</span>
          <h3>Your path to the certificate</h3>
          <p className="small muted">{stats.eligible ? 'Everything is done. Your certificate of completion is ready.' : `${left} of ${items.length} parts still to finish: all ${course.modules.length} modules with their quizzes, the Arena and your self-evaluation.`}</p>
        </div>
        <div className="prog-card-pct"><strong className="tnum">{pctLabel(stats.pctCert)}</strong><span className="small muted">towards your certificate</span></div>
      </div>
      <div className="bar prog-card-bar"><span style={{ width: stats.pctCert + '%' }} /></div>
      <ul className="prog-mini">
        {items.map((it) => {
          const st = it.kind === 'selfeval' ? selfEvalStatus(it) : it.kind === 'arena' ? { tone: it.complete ? 'good' : it.levels.some((l) => l.passed) ? 'orange' : '', text: it.complete ? 'Complete' : it.levels.some((l) => l.passed) ? 'In progress' : 'Not started' } : moduleStatus(it, owned)
          return (
            <li key={it.id} className={it.complete ? 'done' : ''}>
              <span className="prog-dot" aria-hidden="true">{it.complete ? <Icon.check width="14" height="14" /> : it.kind === 'selfeval' ? 'S' : it.kind === 'arena' ? 'A' : it.number}</span>
              <span className="prog-mini-name"><strong>{it.kind === 'selfeval' ? 'Self-evaluation' : it.kind === 'arena' ? 'The Arena' : `Module ${it.number}`}</strong> <span className="muted">{it.kind === 'selfeval' ? 'your before and after ratings' : it.kind === 'arena' ? 'live AI role-play practice' : it.title}</span></span>
              <span className="small muted tnum prog-mini-line">{it.kind === 'selfeval' ? selfEvalLine(it, course.modules.length) : it.kind === 'arena' ? arenaLine(it) : moduleLine(it, owned)}</span>
              <span className={'pill ' + st.tone}>{st.text}</span>
            </li>
          )
        })}
      </ul>
      <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
        <button className="btn btn-primary btn-sm" onClick={() => go('progress')}>See every section</button>
        <button className="btn btn-sm" onClick={() => go('certificate')}>{stats.eligible ? 'View certificate' : 'Preview the certificate'}</button>
      </div>
    </div>
  )
}

// The full checklist: every lesson section of every module, the quizzes and the Arena levels.
export default function ProgressPage() {
  const { course, modules, progress, practice, owned, go, openModule } = useApp()
  const arenaAccess = useArenaAccess()
  const stats = courseStats(course, modules, progress, practice)
  const items = certificateChecklist(course, modules, progress, practice)
  const levels = course.certificate.practiceLevels || []
  // Only the first unfinished module starts open, so the page stays short.
  const firstOpen = items.find((i) => i.kind === 'module' && i.released && owned.has(i.id) && !i.complete)?.id
  return (
    <div className="wrap dash prog-page">
      <div className="dash-head">
        <div className="stack dash-hello">
          <button className="btn btn-ghost btn-sm" style={{ justifySelf: 'start' }} onClick={() => go('dashboard')}><Icon.arrowL /> Dashboard</button>
          <span className="eyebrow">Progress summary</span>
          <h1>Your path to the certificate</h1>
          <p className="muted">
            To earn your certificate of completion, finish every section of all {course.modules.length} modules, pass each module's quiz
            {levels.length ? <>, pass one role-play at each level ({levels.join(', ')}) in the Arena, our live AI role-play practice</> : null}, and complete your self-evaluation: your starting ratings and the skill check at the end of each module.
          </p>
        </div>
        <div className="ring" style={{ '--p': stats.pctCert }} aria-label={`${stats.pctCert}% towards your certificate`}>
          <div><span><strong className="tnum">{stats.pctCert}%</strong><br /><span className="small muted">certificate</span></span></div>
        </div>
      </div>

      {stats.eligible && (
        <div className="card cert-teaser">
          <Icon.award />
          <div><h4>All done</h4><p className="small muted">You have completed everything. Your certificate of completion is ready.</p></div>
          <button className="btn btn-primary" onClick={() => go('certificate')}>View certificate</button>
        </div>
      )}

      <div className="stack dash-stack">
        {items.map((it) => it.kind === 'selfeval' ? (
          <section key={it.id} className={'card prog-mod' + (it.complete ? ' done' : '')}>
            <div className="prog-mod-head">
              <span className="prog-dot lg" aria-hidden="true">{it.complete ? <Icon.check /> : <Icon.target width="18" height="18" />}</span>
              <div>
                <span className="eyebrow">Self-evaluation</span>
                <h3>Your before and after</h3>
                <p className="small muted">Rate 20 statements at the start of the course, then each module's statements again on its "Key takeaways" page.</p>
              </div>
              <span className={'pill ' + selfEvalStatus(it).tone}>{selfEvalStatus(it).text}</span>
            </div>
            <ul className="prog-steps">
              <li className={it.beforeOk ? 'done' : ''}>
                <span className="prog-tick" aria-hidden="true">{it.beforeOk ? <Icon.check width="14" height="14" /> : null}</span>
                <span>Starting ratings</span>
                <button className="btn btn-ghost btn-sm" onClick={() => go('selfeval', { phase: it.beforeOk ? 'results' : 'before' })}>{it.beforeOk ? 'View' : 'Open'}</button>
              </li>
              {course.modules.map((m) => {
                const ok = !it.missing.includes(m.id)
                return (
                  <li key={m.id} className={ok ? 'done' : ''}>
                    <span className="prog-tick" aria-hidden="true">{ok ? <Icon.check width="14" height="14" /> : null}</span>
                    <span>Module {m.number} skill check</span>
                    {owned.has(m.id) && modules[m.id] ? <button className="btn btn-ghost btn-sm" onClick={() => openModule(m.id, 'takeaways')}>{ok ? 'Review' : 'Open'}</button> : <span />}
                  </li>
                )
              })}
            </ul>
          </section>
        ) : it.kind === 'arena' ? (
          <section key={it.id} className={'card prog-mod' + (it.complete ? ' done' : '')}>
            <div className="prog-mod-head">
              <span className="prog-dot lg" aria-hidden="true">{it.complete ? <Icon.check /> : <Icon.chat width="18" height="18" />}</span>
              <div>
                <span className="eyebrow">Final part</span>
                <h3>The Arena</h3>
                <p className="small muted">Live AI role-play practice: you negotiate with an AI counterpart who answers back, then get a score. Pass one role-play at each level. Levels unlock in order.</p>
              </div>
              <span className={'pill ' + (it.complete ? 'good' : it.levels.some((l) => l.passed) ? 'orange' : '')}>{arenaLine(it)}</span>
            </div>
            <ul className="prog-steps">
              {it.levels.map((l) => (
                <li key={l.level} className={l.passed ? 'done' : ''}>
                  <span className="prog-tick" aria-hidden="true">{l.passed ? <Icon.check width="14" height="14" /> : null}</span>
                  <span><strong>{l.level}</strong> <span className="muted small">· {RANKS[l.level]?.title || 'badge'}</span></span>
                  <span className="small muted">{l.passed ? 'Passed' : 'Still to pass'}</span>
                </li>
              ))}
            </ul>
            <div><button className={'btn btn-sm' + (it.complete ? '' : ' btn-primary')} onClick={() => go('practice')}>{it.complete ? 'Open the Arena' : arenaAccess ? 'Go to the Arena' : 'Look inside the Arena'}</button></div>
          </section>
        ) : (
          <ModuleBlock key={it.id} it={it} owned={owned} openModule={openModule} go={go} first={it.id === firstOpen} />
        ))}
      </div>
    </div>
  )
}

function ModuleBlock({ it, owned, openModule, go, first }) {
  const st = moduleStatus(it, owned)
  const has = owned.has(it.id)
  const pending = it.groups.flatMap((g) => g.steps.filter((s) => !s.done))
  return (
    <section className={'card prog-mod' + (it.complete ? ' done' : '') + (!has ? ' locked' : '')}>
      <div className="prog-mod-head">
        <span className="prog-dot lg" aria-hidden="true">{it.complete ? <Icon.check /> : it.number}</span>
        <div>
          <span className="eyebrow">Module {it.number}</span>
          <h3>{it.title}</h3>
          <p className="small muted tnum">{moduleLine(it, owned)}</p>
        </div>
        <span className={'pill ' + st.tone}>{st.text}</span>
      </div>
      {it.released && (
        <details className="prog-details" open={first}>
          <summary>{it.complete ? 'Show all sections' : has ? `Show what is done and what is left (${pending.length} section${pending.length === 1 ? '' : 's'}${it.quiz.passed ? '' : ' and the quiz'})` : 'Show the sections'}</summary>
          <ul className="prog-groups">
            {it.groups.map((g) => (
              <li key={g.id}>
                <div className="prog-group-head">
                  <strong>{g.title}</strong>
                  <span className={'small tnum ' + (g.done === g.total ? 'prog-ok' : 'muted')}>{g.done === g.total ? 'Done' : `${g.done} of ${g.total}`}</span>
                </div>
                <ul className="prog-steps">
                  {g.steps.map((s) => (
                    <li key={s.id} className={s.done ? 'done' : ''}>
                      <span className="prog-tick" aria-hidden="true">{s.done ? <Icon.check width="14" height="14" /> : null}</span>
                      <span>{s.title}</span>
                      {has ? <button className="btn btn-ghost btn-sm" onClick={() => openModule(it.id, s.id)}>{s.done ? 'Review' : 'Open'}</button> : <span />}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
            <li>
              <div className="prog-group-head">
                <strong>Knowledge check</strong>
                <span className={'small tnum ' + (it.quiz.passed ? 'prog-ok' : 'muted')}>{it.quiz.passed ? 'Passed' : 'Required'}</span>
              </div>
              <ul className="prog-steps">
                <li className={it.quiz.passed ? 'done' : ''}>
                  <span className="prog-tick" aria-hidden="true">{it.quiz.passed ? <Icon.check width="14" height="14" /> : null}</span>
                  <span>Graded quiz{it.quiz.passMark ? <span className="muted small"> · pass mark {Math.round(it.quiz.passMark * 100)}%</span> : null}{it.quiz.best != null && it.quiz.attempts ? <span className="muted small"> · best {Math.round(it.quiz.best * 100)}%</span> : null}</span>
                  {has ? <button className="btn btn-ghost btn-sm" onClick={() => openModule(it.id, 'quiz')}>{it.quiz.passed ? 'Retake' : it.quiz.attempts ? 'Try again' : 'Take quiz'}</button> : <span />}
                </li>
              </ul>
            </li>
          </ul>
        </details>
      )}
      {it.released && !has && <div><button className="btn btn-sm" onClick={() => go('checkout', { choice: it.id })}><Icon.lock width="12" height="12" /> Unlock · {money(MODULE_PRICE)}</button></div>}
    </section>
  )
}
