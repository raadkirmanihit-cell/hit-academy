// Paid course content, graded quizzes and certificates.
//   GET  ?modules=m2,m3        -> { modules: { m2: {...} } } the full lessons of the modules the student owns
//                                 (the website itself only carries Module 1 and an outline of the others)
//   GET  ?verify=HIT-XXXXXXXX  -> { valid, name, course, issuedAt } public check of a certificate (no sign-in)
//   POST { action: 'quiz', moduleId, answers }  -> marks a module's graded quiz here, on the server, and records it
//   POST { action: 'certificate' }              -> issues (or returns) the student's certificate, if they have earned it
// Quiz results and certificates need database update 15.
import { randomInt } from 'node:crypto'
import { requireUser, isAdmin, db, readJson, fail, coursePurchases } from './_lib.js'
import { modules } from '../src/content/index.js'
import { course } from '../src/content/course.js'
import { ownedModules } from '../src/content/pricing.js'
import { courseStats, emptyProgress } from '../src/platform/progress.js'
import teamHandler, { teamSeat, isUniversity, licenceReminders } from './_team.js'
import { companyModule } from '../src/content/company/index.js'

const bad = (msg, status = 400) => Object.assign(new Error(msg), { status })
const notReady = (e) => /relation|schema cache|does not exist/i.test(e?.message || '')
const NOT_READY = 'Certificates are being switched on. Please try again soon.'
const CERT_ID = /^HIT-[0-9A-Z]{6,10}$/

function query(req) {
  if (req.query && Object.keys(req.query).length) return req.query
  return Object.fromEntries(new URL(req.url || '/', 'http://x').searchParams)
}

// Modules this user may read in full: the ones they own (Module 1 is free), or all of them for Raad.
async function readable(user) {
  if (isAdmin(user)) return new Set(Object.keys(modules))
  return ownedModules(await coursePurchases(user.id))
}

// A new certificate ID: 8 characters without look-alikes (no 0/O, 1/I/L).
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const newCertId = () => 'HIT-' + Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')

// The company edition (workplace examples instead of salary ones) for members of a company team.
// Raad (admin) can look at it with ?edition=company.
async function editionOf(user, q) {
  if (isAdmin(user) && q.edition) return q.edition === 'company' ? 'company' : 'standard'
  // A university seat (database update 18) gives the standard course, like HIT Academy for individuals.
  const seat = await teamSeat(user.id).catch(() => null)
  if (seat) return isUniversity(seat.team) ? 'standard' : 'company'
  // A business login without a seat is on the free Business trial: only swaps the examples in what they
  // already own (the free module), never access. Accounts not yet sorted fall back to the trial switch.
  const side = user.app_metadata?.hit_account
  if (side) return side === 'business' ? 'company' : 'standard'
  return user.user_metadata?.business_trial ? 'company' : 'standard'
}

export default async function handler(req, res) {
  if (/[?&]team=1\b/.test(req.url || '') || req.query?.team) return teamHandler(req, res) // company teams, see _team.js
  if (/[?&]cron=licence\b/.test(req.url || '')) return licenceReminders(req, res) // daily, see vercel.json
  try {
    if (req.method === 'GET') {
      const q = query(req)
      if (q.verify !== undefined) return await verify(res, String(q.verify).trim().toUpperCase())
      const user = await requireUser(req)
      const may = await readable(user)
      const want = String(q.modules || '').split(',').map((s) => s.trim()).filter((id) => modules[id])
      const edition = await editionOf(user, q)
      const pick = (id) => (edition === 'company' ? companyModule(modules[id]) : modules[id])
      const out = Object.fromEntries(want.filter((id) => may.has(id)).map((id) => [id, pick(id)]))
      res.setHeader('Cache-Control', 'private, no-store')
      return res.status(200).json({ modules: out, edition })
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Use GET or POST.' })
    const user = await requireUser(req)
    const body = await readJson(req)
    if (body.action === 'quiz') return await gradeQuiz(res, user, body)
    if (body.action === 'certificate') return await issueCertificate(res, user)
    throw bad('Unknown action.')
  } catch (e) { fail(res, e) }
}

// Marks the quiz with the server's own copy of the answers, and keeps the best result.
async function gradeQuiz(res, user, body) {
  const mod = modules[body.moduleId]
  if (!mod?.quiz) throw bad('Unknown module.', 404)
  if (!(await readable(user)).has(mod.id)) throw bad('Unlock this module first.', 403)
  const answers = body.answers && typeof body.answers === 'object' ? body.answers : {}
  const { questions, passMark } = mod.quiz
  const correct = questions.filter((q) => Number.isInteger(answers[q.id]) && q.options[answers[q.id]]?.correct).length
  const score = correct / questions.length
  const passed = score >= passMark
  const result = { score, correct, total: questions.length, passed }
  const { data: prev, error } = await db().from('quiz_results').select('*').eq('user_id', user.id).eq('module_id', mod.id).maybeSingle()
  if (error && notReady(error)) return res.status(200).json({ ...result, saved: false }) // update 15 not run yet
  if (error) throw error
  const now = new Date().toISOString()
  const row = {
    user_id: user.id, module_id: mod.id,
    attempts: (prev?.attempts || 0) + 1,
    best: Math.max(Number(prev?.best || 0), score),
    passed: !!prev?.passed || passed,
    passed_at: prev?.passed_at || (passed ? now : null),
    updated_at: now,
  }
  const { error: e2 } = await db().from('quiz_results').upsert(row, { onConflict: 'user_id,module_id' })
  if (e2) throw e2
  res.status(200).json({ ...result, saved: true })
}

// Everything the certificate needs, checked here with records the browser can't change: every module
// owned, every quiz passed on the server, every Arena level cleared (scored by the server). Lesson
// pages and the self-evaluation come from the student's saved progress.
async function eligibility(user) {
  const [owned, quiz, attempts, progress, profile] = await Promise.all([
    ownedModules(await coursePurchases(user.id)),
    db().from('quiz_results').select('module_id, passed, best').eq('user_id', user.id),
    db().from('practice_attempts').select('level, passed').eq('user_id', user.id).eq('passed', true),
    db().from('progress').select('data').eq('user_id', user.id).maybeSingle(),
    db().from('profiles').select('name').eq('id', user.id).maybeSingle(),
  ])
  if (quiz.error) throw quiz.error
  const passedQuiz = new Map((quiz.data || []).map((r) => [r.module_id, r]))
  // The saved progress, with each quiz result replaced by the server's own record.
  const data = progress.data?.data && typeof progress.data.data === 'object' ? progress.data.data : emptyProgress()
  const patched = { ...data, modules: { ...(data.modules || {}) } }
  for (const m of course.modules) {
    const ms = patched.modules[m.id] || { done: {}, activities: {}, reflections: {}, quiz: null }
    const q = passedQuiz.get(m.id)
    patched.modules[m.id] = { ...ms, done: { ...(ms.done || {}), quiz: !!q?.passed }, quiz: { ...(ms.quiz || {}), passed: !!q?.passed, best: Number(q?.best || 0) } }
  }
  const stats = courseStats(course, modules, patched, attempts.data || [])
  const missingModules = course.modules.filter((m) => !owned.has(m.id)).map((m) => m.number)
  const missingQuizzes = course.modules.filter((m) => !passedQuiz.get(m.id)?.passed).map((m) => m.number)
  const name = String(profile.data?.name || user.user_metadata?.name || '').trim()
  return { eligible: stats.eligible && !missingModules.length && !!name, stats, missingModules, missingQuizzes, name }
}

async function issueCertificate(res, user) {
  // A certificate already issued belongs to the person, also once their access has ended (a company or
  // university seat that was not renewed, Raad 2026-12-22): return it without checking access again.
  let e
  try { e = await eligibility(user) } catch (err) { if (notReady(err)) throw bad(NOT_READY, 503); throw err }
  if (!e.eligible) {
    const { data: had } = await db().from('certificates').select('*').eq('user_id', user.id).maybeSingle()
    if (had && !had.revoked_at) return res.status(200).json({ eligible: true, id: had.id, name: had.name, issuedAt: had.issued_at })
    return res.status(200).json({
      eligible: false, missingModules: e.missingModules, missingQuizzes: e.missingQuizzes, needName: !e.name,
      message: e.missingQuizzes.length
        ? `Your quiz results are now checked on our server. Please take the quiz again in Module ${e.missingQuizzes.join(', ')} to confirm your pass.`
        : 'Some parts of the course are not finished yet.',
    })
  }
  const now = new Date().toISOString()
  const { data: cur, error } = await db().from('certificates').select('*').eq('user_id', user.id).maybeSingle()
  if (error) { if (notReady(error)) throw bad(NOT_READY, 503); throw error }
  if (cur) {
    // Keep the ID and date; the printed name follows the student's current name.
    if (cur.name !== e.name) await db().from('certificates').update({ name: e.name, updated_at: now }).eq('id', cur.id)
    return res.status(200).json({ eligible: true, id: cur.id, name: e.name, issuedAt: cur.issued_at, revoked: !!cur.revoked_at })
  }
  for (let i = 0; i < 5; i++) {
    const row = { id: newCertId(), user_id: user.id, name: e.name, course: course.title, issued_at: now, updated_at: now }
    const { error: ie } = await db().from('certificates').insert(row)
    if (!ie) return res.status(200).json({ eligible: true, id: row.id, name: row.name, issuedAt: row.issued_at })
    if (ie.code === '23505' && /user_id/.test(ie.message || '')) return issueCertificate(res, user) // issued at the same moment elsewhere
    if (ie.code !== '23505') throw ie // anything but a clash of IDs
  }
  throw new Error('Could not create a certificate ID')
}

// Public: anyone (an employer, for example) can check a certificate by its ID. Shows the name,
// course and date only, never an email or anything else about the student.
async function verify(res, id) {
  res.setHeader('Cache-Control', 'no-store')
  if (!CERT_ID.test(id)) return res.status(200).json({ valid: false })
  const { data, error } = await db().from('certificates').select('id, name, course, issued_at, revoked_at').eq('id', id).maybeSingle()
  if (error && notReady(error)) return res.status(200).json({ valid: false })
  if (error) throw error
  if (!data) return res.status(200).json({ valid: false })
  res.status(200).json({ valid: !data.revoked_at, revoked: !!data.revoked_at, id: data.id, name: data.name, course: data.course, issuedAt: data.issued_at })
}
