// A signed-in student sends Raad a message. It is saved for the control board and emailed to Raad.
// POST { action: 'signup' }: called once after a student registers, so Raad gets an email about the
// new sign-up (it lives here because the Vercel Hobby plan allows only 12 server functions).
// POST { action: 'quote', ... }: the HIT Academy for Business quote form (#/teams) and the university one (#/universities, kind 'university'). No sign-in needed; it only
// ever emails Raad (never the address typed in the form), so it can't be used to send mail to others.
import { requireUser, db, readJson, notifyOwner, fail } from './_lib.js'

async function announceSignup(user, res) {
  // Only announce brand-new accounts (created in the last 2 hours), and only once.
  const created = new Date(user.created_at).getTime()
  if (Date.now() - created > 2 * 3600e3 || user.user_metadata?.announced) return res.status(200).json({ ok: true })
  await db().auth.admin.updateUserById(user.id, { user_metadata: { ...user.user_metadata, announced: true } })
  await notifyOwner(`New registration: ${user.user_metadata?.name || user.email}`, [
    `${user.user_metadata?.name || '(no name)'} <${user.email}> just created an account on H.I.T. Academy.`,
    'They have not paid yet. You will get a separate email when they buy the course.',
  ])
  res.status(200).json({ ok: true })
}

const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const recentQuotes = new Map() // ip -> timestamps (per server instance; a light flood guard)

async function quoteRequest(req, body, res) {
  // Bots fill the hidden "website" field or send the form instantly; pretend it worked.
  if (body.website || (Number(body.elapsed) > 0 && Number(body.elapsed) < 3000)) return res.status(200).json({ ok: true })
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'
  const now = Date.now()
  const times = (recentQuotes.get(ip) || []).filter((t) => now - t < 3600e3)
  if (times.length >= 5) return res.status(429).json({ error: 'Too many requests. Please email us directly.' })
  const q = {
    name: clean(body.name, 120), email: clean(body.email, 200), company: clean(body.company, 160),
    role: clean(body.role, 120), people: clean(body.people, 20), start: clean(body.start, 80),
    payment: clean(body.payment, 60), country: clean(body.country, 80),
    message: String(body.message ?? '').trim().slice(0, 3000),
  }
  // kind 'university': the university page (#/universities), same form with university wording.
  const uni = body.kind === 'university'
  if (!q.name || !q.company) return res.status(400).json({ error: uni ? 'Please fill in your name and university.' : 'Please fill in your name and company.' })
  if (!EMAIL_RE.test(q.email)) return res.status(400).json({ error: uni ? 'Please enter a valid email address.' : 'Please enter a valid work email.' })
  if (!/^\d{1,6}$/.test(q.people) || Number(q.people) < 1) return res.status(400).json({ error: uni ? 'Please enter how many students need a place.' : 'Please enter how many people need access.' })
  const sent = await notifyOwner(uni ? `University quote request: ${q.company}, ${q.people} students` : `HIT Academy for Business quote request: ${q.company}, ${q.people} people`, [
    uni ? 'A new quote request from the university page. Set the group up on the admin board (Teams tab, type University) once it is agreed.' : 'A new quote request from the HIT Academy for Business page.', '',
    `Name: ${q.name}`, `${uni ? 'Email' : 'Work email'}: ${q.email}`, `${uni ? 'University or school' : 'Company'}: ${q.company}`, q.role && `Role: ${q.role}`,
    q.country && `Country: ${q.country}`, `${uni ? 'Number of students' : 'Number of people'}: ${q.people}`, q.start && `Preferred start: ${q.start}`,
    q.payment && `Payment preference: ${q.payment}`, '', q.message ? `Message:\n${q.message}` : '(no message)', '',
    'Reply to this email to answer them directly.',
  ].filter((l) => l !== '' ? Boolean(l) : true), { replyTo: q.email })
  if (!sent) return res.status(503).json({ error: 'We couldn\'t send your request just now. Please email info@humaninteractionstranslated.com.' })
  recentQuotes.set(ip, [...times, now])
  res.status(200).json({ ok: true })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' })
  try {
    const peek = await readJson(req)
    if (peek.action === 'quote') return await quoteRequest(req, peek, res)
    const user = await requireUser(req)
    const body = peek
    if (body.action === 'signup') return await announceSignup(user, res)
    const text = String(body.body || '').trim().slice(0, 5000)
    const subject = String(body.subject || '').trim().slice(0, 200)
    if (text.length < 2) return res.status(400).json({ error: 'Please write a message first.' })
    // Simple flood guard: at most 10 messages per student per day.
    const since = new Date(Date.now() - 864e5).toISOString()
    const { count } = await db().from('messages').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', since)
    if ((count || 0) >= 10) return res.status(429).json({ error: 'You\'ve sent a lot of messages today. Please try again tomorrow.' })
    const { data: p } = await db().from('profiles').select('name, email').eq('id', user.id).maybeSingle()
    const name = p?.name || user.user_metadata?.name || ''
    const { error } = await db().from('messages').insert({ user_id: user.id, name, email: user.email, subject, body: text })
    if (error) {
      console.error(error)
      return res.status(503).json({ error: 'Messages aren\'t switched on yet. Please email us directly for now.' })
    }
    await notifyOwner(`New message from ${name || user.email}${subject ? `: ${subject}` : ''}`, [
      `From: ${name} <${user.email}>`, '', text, '', 'Reply to this student by email, or see it on your control board.',
    ], { replyTo: user.email })
    res.status(200).json({ ok: true })
  } catch (e) { fail(res, e) }
}
