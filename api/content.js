// Paid course content, graded quizzes and certificates.
//   GET  ?modules=m2,m3        -> { modules: { m2: {...} } } the full lessons of the modules the student owns
//                                 (the website itself only carries Module 1 and an outline of the others)
//   GET  ?verify=HIT-XXXXXXXX  -> { valid, name, course, issuedAt } public check of a certificate (no sign-in)
//   POST { action: 'check', moduleId, questionId, pick, attempt? } -> checks one quiz answer here, on the server:
//                                 { correct, right, fb, rightFb, attempt }. The browser never gets the answers.
//   POST { action: 'quiz', moduleId, attempt } -> marks a module's graded quiz from the answers checked in
//                                 that attempt, and records it
//   POST { action: 'certificate' }              -> issues (or returns) the student's certificate, if they have earned it
// Quiz results and certificates need database update 15.
import crypto, { randomInt } from 'node:crypto'
import { requireUser, isAdmin, db, readJson, fail, coursePurchases } from './_lib.js'
import { modules } from '../src/content/index.js'
import { course } from '../src/content/course.js'
import { ownedModules } from '../src/content/pricing.js'
import { courseStats, emptyProgress } from '../src/platform/progress.js'
import teamHandler, { teamSeat, isUniversity } from './_team.js'
import { companyModule } from '../src/content/company/index.js'
import { withoutAnswers, feedback, markQuiz } from '../src/platform/quizCheck.js'
import { translateText } from '../src/content/de/translate.js'
import m1QuizDe from '../src/content/de/m1-quiz.js'

// German trial (admins only, Raad 31 December 2026): the graded quiz explanations in German.
const QUIZ_DE = { m1: m1QuizDe }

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
  try {
    if (req.method === 'GET') {
      const q = query(req)
      if (q.verify !== undefined) return await verify(res, String(q.verify).trim().toUpperCase())
      const user = await requireUser(req)
      const may = await readable(user)
      const want = String(q.modules || '').split(',').map((s) => s.trim()).filter((id) => modules[id])
      const edition = await editionOf(user, q)
      const pick = (id) => (edition === 'company' ? companyModule(modules[id]) : modules[id])
      // The quiz goes without its answers and explanations: each answer is checked here (action 'check').
      const out = Object.fromEntries(want.filter((id) => may.has(id)).map((id) => [id, withoutAnswers(pick(id))]))
      res.setHeader('Cache-Control', 'private, no-store')
      return res.status(200).json({ modules: out, edition })
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Use GET or POST.' })
    const user = await requireUser(req)
    const body = await readJson(req)
    if (body.action === 'check') return await checkAnswer(res, user, body)
    if (body.action === 'quiz') return await gradeQuiz(res, user, body)
    if (body.action === 'certificate') return await issueCertificate(res, user)
    throw bad('Unknown action.')
  } catch (e) { fail(res, e) }
}

// One quiz attempt travels with the browser as a token signed with a server secret: who, which module,
// which edition, and the first option picked for each question. So no database table is needed, an
// answer can't be changed once checked, and the browser can't make up a result.
// Secret: QUIZ_SECRET if set in Vercel, otherwise one derived from the Supabase service key.
const ATTEMPT_HOURS = 24
const b64 = (buf) => Buffer.from(buf).toString('base64url')
function quizSecret() {
  const base = process.env.QUIZ_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base) throw Object.assign(new Error('Server setting QUIZ_SECRET is missing.'), { status: 500 })
  return crypto.createHash('sha256').update('hit-quiz-attempt:' + base).digest()
}
const signAttempt = (data) => b64(crypto.createHmac('sha256', quizSecret()).update(data).digest())
function packAttempt(a) { const data = b64(JSON.stringify(a)); return `${data}.${signAttempt(data)}` }
function readAttempt(token, user, mod) {
  const [data, sig] = String(token || '').split('.')
  const good = data && sig ? signAttempt(data) : ''
  if (!good || sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null
  let a
  try { a = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) } catch { return null }
  if (a?.v !== 1 || a.u !== user.id || a.m !== mod.id || Date.now() - a.t > ATTEMPT_HOURS * 36e5) return null
  return a
}
const EXPIRED = 'This quiz attempt has run out. Please start the quiz again.'

// The quiz as this student sees it (company edition: workplace wording in questions and explanations;
// the answers are the same in both editions, see scripts/check-company.mjs).
const companyQuiz = new Map()
function quizFor(mod, edition) {
  if (edition !== 'company') return mod.quiz
  if (!companyQuiz.has(mod.id)) companyQuiz.set(mod.id, companyModule(mod).quiz)
  return companyQuiz.get(mod.id)
}

// Checks one answer. The first check of an attempt confirms the student may take this quiz; later
// checks only need the signed attempt. A question already answered in this attempt keeps its first pick.
async function checkAnswer(res, user, body) {
  const mod = modules[body.moduleId]
  if (!mod?.quiz) throw bad('Unknown module.', 404)
  let a = body.attempt ? readAttempt(body.attempt, user, mod) : null
  if (body.attempt && !a) throw bad(EXPIRED, 409)
  if (!a) {
    const [may, edition] = await Promise.all([readable(user), editionOf(user, { edition: body.edition })])
    if (!may.has(mod.id)) throw bad('Unlock this module first.', 403)
    a = { v: 1, u: user.id, m: mod.id, e: edition, t: Date.now(), a: {} }
  }
  const quiz = quizFor(mod, a.e)
  const question = quiz.questions.find((q) => q.id === body.questionId)
  if (!question) throw bad('Unknown question.', 404)
  const first = a.a[question.id]
  const pick = Number.isInteger(first) ? first : body.pick
  if (!Number.isInteger(pick) || !question.options[pick]) throw bad('Please choose one of the options.')
  if (!Number.isInteger(first)) a = { ...a, a: { ...a.a, [question.id]: pick } }
  res.setHeader('Cache-Control', 'no-store')
  const fb = feedback(question, pick)
  if (body.lang === 'de' && QUIZ_DE[mod.id] && isAdmin(user)) {
    const d = QUIZ_DE[mod.id]
    Object.assign(fb, { fb: translateText(fb.fb, d), rightFb: translateText(fb.rightFb, d) })
  }
  res.status(200).json({ ...fb, attempt: packAttempt(a) })
}

// Marks the quiz with the server's own copy of the answers and the picks checked in this attempt, and
// keeps the best result.
async function gradeQuiz(res, user, body) {
  const mod = modules[body.moduleId]
  if (!mod?.quiz) throw bad('Unknown module.', 404)
  if (!(await readable(user)).has(mod.id)) throw bad('Unlock this module first.', 403)
  const a = readAttempt(body.attempt, user, mod)
  if (!a) throw bad(body.attempt ? EXPIRED : 'Please reload the page and take the quiz again.', 409)
  const result = markQuiz(mod.quiz, a.a)
  const { score, passed } = result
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
  // certified is the browser's own note and is never trusted here: only the certificates table counts.
  const { certified, ...rest } = data // eslint-disable-line no-unused-vars
  const patched = { ...rest, modules: { ...(rest.modules || {}) } }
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
  const now = new Date().toISOString()
  const { data: cur, error } = await db().from('certificates').select('*').eq('user_id', user.id).maybeSingle()
  if (error) { if (notReady(error)) throw bad(NOT_READY, 503); throw error }
  if (cur) {
    // Once issued, a certificate stays the student's for good, even if the course gains lessons or
    // requirements later (Raad 2026-12-31). Keep the ID and date; the printed name follows the
    // student's current name.
    const { data: profile } = await db().from('profiles').select('name').eq('id', user.id).maybeSingle()
    const name = String(profile?.name || user.user_metadata?.name || '').trim() || cur.name
    if (cur.name !== name) await db().from('certificates').update({ name, updated_at: now }).eq('id', cur.id)
    return res.status(200).json({ eligible: true, id: cur.id, name, issuedAt: cur.issued_at, revoked: !!cur.revoked_at })
  }
  let e
  try { e = await eligibility(user) } catch (err) { if (notReady(err)) throw bad(NOT_READY, 503); throw err }
  if (!e.eligible) {
    return res.status(200).json({
      eligible: false, missingModules: e.missingModules, missingQuizzes: e.missingQuizzes, needName: !e.name,
      message: e.missingQuizzes.length
        ? `Your quiz results are now checked on our server. Please take the quiz again in Module ${e.missingQuizzes.join(', ')} to confirm your pass.`
        : 'Some parts of the course are not finished yet.',
    })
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
