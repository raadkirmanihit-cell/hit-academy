// Pure helpers for course progress. A module's steps are flattened from its sections.
import { QUESTIONS } from '../content/self-eval.js'

// End-of-course self-evaluation ratings: the skill check at the end of each module, plus any answers
// from the former end-of-course survey (older accounts). Returns {} when there are none.
export function selfEvalAfter(progress) {
  const se = progress.selfEval || {}
  return { ...(se.after?.answers || {}), ...Object.assign({}, ...Object.values(se.check || {}).map((c) => c.answers || {})) }
}

// The self-evaluation is part of the certificate: all 20 starting ratings, and every module's end-of-module check.
// missing: module ids whose check still has unrated statements.
export function selfEvalStatus(progress) {
  const se = progress.selfEval || {}
  const before = se.before?.answers || {}, after = selfEvalAfter(progress)
  const beforeOk = QUESTIONS.every((q) => before[q.id])
  const missing = [...new Set(QUESTIONS.filter((q) => !after[q.id]).map((q) => q.area))]
  return { beforeOk, missing, ok: beforeOk && missing.length === 0 }
}

export function emptyProgress() {
  return { version: 1, modules: {}, last: null, startedAt: new Date().toISOString() }
}

export function flatSteps(module) {
  const out = []
  module.sections.forEach((sec) => sec.steps.forEach((st) => out.push({ ...st, sectionId: sec.id, sectionTitle: sec.title, sectionKind: sec.kind })))
  return out
}

export function moduleState(progress, moduleId) {
  return progress.modules[moduleId] || { done: {}, activities: {}, reflections: {}, quiz: null, completedAt: null }
}

// A student who has been issued a certificate stays finished for good: lessons, quiz questions or
// requirements added to the course later never reopen their modules or lock their certificate again
// (Raad 2026-12-31). New lesson steps still show unticked, as optional extras.
// progress.certified = { id, at } is set when the server issues or returns their certificate
// (see Certificate.jsx); the server never trusts it (api/content.js strips it before its own check).
export const isCertified = (progress) => !!progress?.certified?.id

export function moduleStats(module, progress) {
  const steps = flatSteps(module)
  const ms = moduleState(progress, module.id)
  const done = steps.filter((s) => ms.done[s.id]).length
  const certified = isCertified(progress)
  const quizPassed = !!ms.quiz?.passed || certified
  const complete = (done === steps.length && quizPassed) || certified
  const pct = complete ? 100 : steps.length ? Math.round((done / steps.length) * 100) : 0
  return { total: steps.length, done, pct, quizPassed, complete, best: ms.quiz?.best ?? null }
}

// practice: the student's scored Arena role-plays (see coach/scoring.js).
export function courseStats(course, modules, progress, practice = []) {
  const published = course.modules.filter((m) => modules[m.id])
  const stats = published.map((m) => moduleStats(modules[m.id], progress))
  const required = course.certificate.requires === 'all' ? course.modules.length : published.length
  const completeCount = stats.filter((s) => s.complete).length
  const totalSteps = stats.reduce((a, s) => a + s.total, 0)
  const doneSteps = stats.reduce((a, s) => a + s.done, 0)
  // Overall % counts unpublished modules as 0% so the ring stays honest.
  const pctAll = Math.round(stats.reduce((a, s) => a + s.pct, 0) / course.modules.length)
  // The certificate can also ask for a passed role-play at each difficulty level.
  const needLevels = course.certificate.practiceLevels || []
  const passedLevels = new Set((practice || []).filter((a) => a.passed).map((a) => a.level))
  const practiceDone = needLevels.filter((l) => passedLevels.has(l))
  const certified = isCertified(progress)
  const practiceOk = practiceDone.length === needLevels.length || certified
  const selfEval = selfEvalStatus(progress)
  if (certified) selfEval.ok = true
  const pct = certified ? 100 : certificatePct(course, stats, needLevels.length, practiceDone.length)
  return {
    certified,
    completeCount, required, published: published.length, totalSteps, doneSteps, pctAll,
    practiceLevels: needLevels, practicePassed: practiceDone, practiceOk,
    modulesOk: certified || (completeCount >= required && required > 0),
    selfEval, selfEvalOk: selfEval.ok,
    eligible: certified || (completeCount >= required && required > 0 && practiceOk && selfEval.ok),
    // Progress towards the certificate: each module and the Arena count as one equal part,
    // so finishing the seven modules alone never shows 100%.
    // Never 100% while the self-evaluation is unfinished.
    pctCert: selfEval.ok ? pct : Math.min(pct, 99),
  }
}

function certificatePct(course, stats, levels, passed) {
  const parts = course.modules.length + (levels ? 1 : 0)
  const sum = stats.reduce((a, s) => a + (s.complete ? 100 : Math.min(s.pct, 99)), 0) + (levels ? (passed / levels) * 100 : 0)
  return parts ? Math.floor(sum / parts) : 0
}

// Everything the certificate needs, item by item, for the progress summary.
// Per module: each lesson group with its done and pending sections, and the quiz.
export function certificateChecklist(course, modules, progress, practice = []) {
  const items = course.modules.map((m) => {
    const mod = modules[m.id]
    if (!mod) return { id: m.id, kind: 'module', number: m.number, title: m.title, released: false, complete: false, groups: [], quiz: null }
    const ms = moduleState(progress, m.id)
    const s = moduleStats(mod, progress)
    const groups = mod.sections.filter((sec) => sec.kind !== 'quiz').map((sec) => {
      const steps = sec.steps.map((st) => ({ id: st.id, title: st.title, done: !!ms.done[st.id] }))
      return { id: sec.id, title: sec.title, steps, done: steps.filter((x) => x.done).length, total: steps.length }
    })
    const quiz = { passed: s.quizPassed, best: s.best, attempts: ms.quiz?.attempts || 0, passMark: mod.quiz?.passMark ?? null }
    return { id: m.id, kind: 'module', number: m.number, title: m.title, released: true, complete: s.complete, pct: s.pct, groups, quiz }
  })
  const levels = course.certificate.practiceLevels || []
  if (levels.length) {
    const passed = new Set((practice || []).filter((a) => a.passed).map((a) => a.level))
    items.push({ id: 'arena', kind: 'arena', title: 'The Arena', levels: levels.map((l) => ({ level: l, passed: passed.has(l) })), complete: isCertified(progress) || levels.every((l) => passed.has(l)) })
  }
  const se = selfEvalStatus(progress)
  const seOk = se.ok || isCertified(progress)
  items.push({ id: 'selfeval', kind: 'selfeval', title: 'Self-evaluation', beforeOk: se.beforeOk || seOk, missing: seOk ? [] : se.missing, complete: seOk })
  return items
}

export function update(progress, moduleId, fn) {
  const ms = structuredClone(moduleState(progress, moduleId))
  fn(ms)
  return { ...progress, modules: { ...progress.modules, [moduleId]: ms } }
}
