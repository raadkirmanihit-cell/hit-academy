// A signed-in student sends Raad a message. It is saved for the control board and emailed to Raad.
// POST { action: 'signup' }: called once after a student registers, so Raad gets an email about the
// new sign-up (it lives here because the Vercel Hobby plan allows only 12 server functions).
// POST { action: 'quote', ... }: the HIT Academy for Business quote form (#/teams) and the university one (#/universities, kind 'university'). No sign-in needed; it only
// ever emails Raad (never the address typed in the form), so it can't be used to send mail to others.
// POST { action: 'refundable' } / { action: 'refund', purchaseId, reason }: "Request a refund" (Raad 2026-12-12).
// A signed-in buyer asks for the 14-day money-back guarantee. Nothing is paid back here: the request lands on the
// control board (Messages, with a one-click Refund button) and in Raad's inbox, and Raad decides.
// POST { action: 'seats', ... }: the seat request form on #/teams and #/universities (Raad 2026-12-12), no sign-in.
//   type 'standard' (the ready-made course): emails the buyer a private link to their price (#/offer/TOKEN, see _offer.js).
//   type 'custom' (a course made for them): emails us the brief, and the buyer gets the link to book a 15-minute call.
// POST { action: 'offer', token }: reads a price link for the offer page (no sign-in).
import { requireUser, db, readJson, notifyOwner, sendEmail, siteUrl, fail, COACH_MONTHLY_LIMIT } from './_lib.js'
import { BUNDLE_ID, ARENA_ID, TOPUP_ID, TEAM_ID, moduleFromProduct, TEAM_MIN_SEATS, TEAM_MAX_ONLINE, UNI_MIN_SEATS, UNI_MAX_ONLINE, OFFER_DAYS, BOOKING_URL, topUpShare } from '../src/content/pricing.js'
import { makeOfferToken, readOfferToken, buttonEmail } from './_offer.js'
import { licence, isUniversity } from './_team.js'

const GUARANTEE_DAYS = 14
// Guarantee rules (Raad, 12 December 2026), all within 14 days:
//   complete course, modules, the Arena on its own, seat packs: full refund, even after use;
//   extra Arena token packs: only if not a single Arena token was used since buying;
//   HIT Mentor: the first month's payment, only if less than half of the month's messages were used.
// What each purchase is called; covered false = only if unused (token packs).
function refundItem(p) {
  const m = moduleFromProduct(p.product_id)
  if (p.product_id === BUNDLE_ID) return { label: 'The complete course', covered: true }
  if (m) return { label: `Module ${m.slice(1)}`, covered: true }
  if (p.product_id === TEAM_ID) return { label: `Seat pack: ${p.seats || 'several'} seats`, covered: true, seats: true }
  if (p.product_id === ARENA_ID) return { label: 'The Arena', covered: true }
  if (p.product_id === TOPUP_ID) return { label: 'Arena token pack', covered: false }
  return null
}

// The buyer's purchases still inside the 14 days, newest first, with any refund request already sent.
async function refundable(user) {
  const since = new Date(Date.now() - GUARANTEE_DAYS * 864e5).toISOString()
  let { data, error } = await db().from('purchases').select('id, product_id, amount, currency, created_at, seats')
    .eq('user_id', user.id).eq('status', 'paid').gte('created_at', since).order('created_at', { ascending: false })
  if (error && /seats|column|schema cache/i.test(error.message || '')) ({ data, error } = await db().from('purchases').select('id, product_id, amount, currency, created_at')
    .eq('user_id', user.id).eq('status', 'paid').gte('created_at', since).order('created_at', { ascending: false }))
  if (error) throw error
  const { data: asked } = await db().from('messages').select('subject, body').eq('user_id', user.id).ilike('subject', 'Refund request%').gte('created_at', since)
  const askedIds = new Set((asked || []).map((m) => (/Payment ID: (\S+)/.exec(m.body || '') || [])[1]).filter(Boolean))
  // Token packs: not refundable once even one Arena token has been used since the day of buying
  // (Arena use is counted per day, so any use that day counts too).
  const packs = (data || []).filter((p) => p.product_id === TOPUP_ID)
  let usedDays = []
  if (packs.length) {
    const first = packs.map((p) => p.created_at.slice(0, 10)).sort()[0]
    const { data: use } = await db().from('practice_usage').select('day, count').eq('user_id', user.id).gte('day', first).gt('count', 0)
    usedDays = (use || []).map((u) => String(u.day).slice(0, 10))
  }
  const started = (p) => p.product_id === TOPUP_ID && usedDays.some((d) => d >= new Date(p.created_at).toISOString().slice(0, 10))
  const until = (at) => new Date(new Date(at).getTime() + GUARANTEE_DAYS * 864e5).toISOString()
  const list = (data || []).map((p) => {
    const item = refundItem(p)
    if (!item) return null
    return { id: String(p.id), ...item, started: started(p), amount: p.amount, currency: p.currency, paidAt: p.created_at,
      until: until(p.created_at), requested: askedIds.has(String(p.id)) }
  }).filter(Boolean)
  // HIT Mentor: the first subscription payment, within 14 days, if under half of the month's messages are used.
  const { data: pays, error: pe } = await db().from('coach_payments').select('stripe_invoice_id, amount, currency, paid_at, status').eq('user_id', user.id).order('paid_at', { ascending: true }).limit(1)
  const firstPay = !pe && pays?.[0]
  if (firstPay && firstPay.status !== 'refunded' && firstPay.paid_at >= since && firstPay.amount > 0) {
    const { data: used } = await db().rpc('coach_usage_since', { p_user: user.id, p_since: firstPay.paid_at.slice(0, 10) })
    const id = `mentor:${firstPay.stripe_invoice_id}`
    list.push({ id, label: 'HIT Mentor, first month', covered: false, mentor: true, used: used || 0, limit: COACH_MONTHLY_LIMIT,
      started: (used || 0) >= COACH_MONTHLY_LIMIT / 2, amount: firstPay.amount, currency: firstPay.currency, paidAt: firstPay.paid_at,
      until: until(firstPay.paid_at), requested: askedIds.has(id) })
  }
  return list.sort((x, y) => (x.paidAt < y.paidAt ? 1 : -1))
}

const money = (amount, currency) => `${(Number(amount || 0) / 100).toFixed(2)} ${String(currency || 'eur').toUpperCase()}`

async function refundRequest(user, body, res) {
  const list = await refundable(user)
  const item = list.find((p) => p.id === String(body.purchaseId))
  if (!item) return res.status(400).json({ error: 'This purchase is no longer inside the 14 days, or it was already refunded. Please message us if something has gone wrong.' })
  if (item.requested) return res.status(200).json({ ok: true, already: true })
  if (item.started) return res.status(400).json({ error: item.mentor ? 'You have used half or more of this month\'s HIT Mentor messages, so it can no longer be refunded.' : 'You have used Arena tokens since buying this pack, so it can no longer be refunded.' })
  const reason = String(body.reason || '').trim().slice(0, 2000)
  const { data: p } = await db().from('profiles').select('name').eq('id', user.id).maybeSingle()
  const name = p?.name || user.user_metadata?.name || ''
  const subject = `Refund request: ${item.label}`
  const text = [
    `${name || user.email} asks for a refund under the 14-day money-back guarantee.`, '',
    `Purchase: ${item.label}`, `Paid: ${money(item.amount, item.currency)} on ${new Date(item.paidAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' })}`,
    `Payment ID: ${item.id}`,
    item.seats ? 'This is a seat pack: refunding it ends the seats from this purchase for everyone using them.' : null,
    item.mentor ? `HIT Mentor messages used this month: ${item.used} of ${item.limit} (under half, checked automatically). Refunding also cancels the subscription.` : null,
    !item.covered && !item.mentor ? 'Unused: no Arena token has been used since it was bought (checked automatically).' : null,
    '', reason ? `Reason given:\n${reason}` : '(no reason given)',
  ].filter((l) => l !== null).join('\n')
  const { error } = await db().from('messages').insert({ user_id: user.id, name, email: user.email, subject, body: text })
  if (error) {
    console.error(error)
    return res.status(503).json({ error: 'We couldn\'t send your request just now. Please email info@humaninteractionstranslated.com.' })
  }
  await notifyOwner(`${subject} (${name || user.email})`, [text, '', 'Refund it with one click on your control board (Messages), or reply to this email.'], { replyTo: user.email })
  res.status(200).json({ ok: true })
}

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


async function seatRequest(req, body, res) {
  if (body.website || (Number(body.elapsed) > 0 && Number(body.elapsed) < 3000)) return res.status(200).json({ ok: true })
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown'
  const now = Date.now()
  const times = (recentQuotes.get(ip) || []).filter((t) => now - t < 3600e3)
  if (times.length >= 5) return res.status(429).json({ error: 'Too many requests. Please email us at info@humaninteractionstranslated.com.' })
  const uni = body.kind === 'university'
  const custom = body.type === 'custom'
  const r = {
    name: clean(body.name, 120), email: clean(body.email, 200), org: clean(body.org, 120), role: clean(body.role, 120),
    country: clean(body.country, 80), seats: Math.floor(Number(body.seats)), brief: String(body.brief ?? '').trim().slice(0, 3000),
  }
  const people = uni ? 'students' : 'people'
  if (!r.name) return res.status(400).json({ error: 'Please fill in your name.' })
  if (!EMAIL_RE.test(r.email)) return res.status(400).json({ error: uni ? 'Please enter a valid email address.' : 'Please enter a valid work email.' })
  if (r.org.length < 2) return res.status(400).json({ error: uni ? 'Please fill in the name of your university or college, for the invoice.' : 'Please fill in your company or organisation name, for the invoice.' })
  const min = uni ? UNI_MIN_SEATS : TEAM_MIN_SEATS
  const max = uni ? UNI_MAX_ONLINE : TEAM_MAX_ONLINE
  if (!Number.isFinite(r.seats) || r.seats < 1) return res.status(400).json({ error: `Please choose the number of ${people}.` })
  const lines = [`Name: ${r.name}`, `Email: ${r.email}`, `${uni ? 'University or college' : 'Organisation'} (invoice to): ${r.org}`, r.role && `Role: ${r.role}`, r.country && `Country: ${r.country}`, `Number of ${people}: ${r.seats}`]
  const site = siteUrl(req)
  const label = uni ? 'University' : 'HIT Academy for Business'

  if (custom) {
    const sent = await notifyOwner(`${label}: custom course request from ${r.org}`, [
      `A request for a CUSTOM course from the ${uni ? 'university' : 'Business'} page. They were sent ${BOOKING_URL ? 'to the booking page for a 15-minute call' : 'a note that we will email them to find a time for a 15-minute call'}. Send the formal offer after the call.`, '',
      ...lines.filter(Boolean), '', r.brief ? `What they have in mind:\n${r.brief}` : '(nothing written about what they have in mind)', '', 'Reply to this email to answer them directly.',
    ], { replyTo: r.email })
    if (!sent) return res.status(503).json({ error: 'We couldn\'t send your request just now. Please email info@humaninteractionstranslated.com.' })
    recentQuotes.set(ip, [...times, now])
    const paras = [`Dear ${r.name},`, `Thank you for your interest in a custom negotiation and conflict resolution course for ${r.org}. We have your request.`,
      BOOKING_URL ? 'The next step is a 15-minute call to talk through your goals and expectations. Please pick a time that suits you:' : 'We will email you within two working days to find a time for a 15-minute call about your goals and expectations.',
      'After the call we send you a formal offer.']
    await sendEmail(r.email, 'Your custom course request: book your 15-minute call', [...paras, BOOKING_URL ? `\n${BOOKING_URL}` : '', '', 'Kind regards,', 'Human Interactions Translated'],
      { html: buttonEmail(paras, 'Book your 15-minute call', BOOKING_URL), replyTo: 'info@humaninteractionstranslated.com' })
    return res.status(200).json({ ok: true, booking: BOOKING_URL || '' })
  }

  if (r.seats < min) return res.status(400).json({ error: `The ready-made course starts at ${min} ${people}.` })
  if (r.seats > max) return res.status(400).json({ error: `For more than ${max} ${people}, please choose a custom course and we will make you an offer.` })
  const token = makeOfferToken({ kind: uni ? 'university' : 'business', seats: r.seats, org: r.org, name: r.name, email: r.email, country: r.country })
  const link = `${site}/#/offer/${token}`
  const paras = [`Dear ${r.name},`, `Thank you for your request. Your price for ${r.seats} ${uni ? 'student seats' : 'seats'} for ${r.org} is ready.`,
    `The link below shows the full price breakdown, including taxes, and takes you to secure card payment. It works for ${OFFER_DAYS} days.`,
    'Prefer to pay by bank transfer or purchase order? Simply reply to this email.']
  const sent = await sendEmail(r.email, `Your price for ${r.org}: HIT Academy ${uni ? 'for universities' : 'for Business'}`, [...paras, '', link, '', 'Kind regards,', 'Human Interactions Translated'],
    { html: buttonEmail(paras, 'See my price', link), replyTo: 'info@humaninteractionstranslated.com' })
  if (!sent) return res.status(503).json({ error: 'We couldn\'t send the email just now. Please try again, or email info@humaninteractionstranslated.com.' })
  recentQuotes.set(ip, [...times, now])
  await notifyOwner(`${label}: price request from ${r.org}, ${r.seats} ${people}`, [
    `Someone asked for the ready-made course price on the ${uni ? 'university' : 'Business'} page. We emailed them their private price link (valid ${OFFER_DAYS} days). You will get the usual purchase email if they pay.`, '',
    ...lines.filter(Boolean), '', `Their price page: ${link}`, '', 'Reply to this email to answer them directly.',
  ], { replyTo: r.email })
  res.status(200).json({ ok: true })
}

// More seats or a renewal for a team that exists (Raad 2026-12-22). Companies usually need a purchase order
// before they can buy, so the manager page asks for a price instead of opening card payment: we email the
// manager a private price link (card payment, or reply with the PO and we invoice) and tell ourselves.
const longDay = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' })
async function moreSeats(req, user, body, res) {
  const { data: managed, error } = await db().from('teams').select('*').eq('manager_id', user.id).order('created_at', { ascending: false }).limit(1)
  if (error) throw error
  const team = managed?.[0]
  if (!team) return res.status(403).json({ error: 'Only the team manager can ask for more seats.' })
  const uni = isUniversity(team)
  const lic = await licence(team)
  const renew = !!body.renew || lic.ended || !lic.endsAt
  if (renew && lic.endsAt && !lic.canRenew) return res.status(400).json({ error: 'You can renew from 60 days before your licence ends.' })
  const seats = Math.floor(Number(body.seats))
  const existing = renew ? lic.renewal?.seats || 0 : lic.seats
  const min = existing ? 1 : uni ? UNI_MIN_SEATS : TEAM_MIN_SEATS
  const max = uni ? UNI_MAX_ONLINE : TEAM_MAX_ONLINE
  if (!Number.isFinite(seats) || seats < min) return res.status(400).json({ error: `Please choose at least ${min} ${min === 1 ? 'seat' : 'seats'}.` })
  if (existing + seats > max) return res.status(400).json({ error: `For more than ${max} seats, please write to us at info@humaninteractionstranslated.com.` })
  const po = String(body.po || '').trim().slice(0, 80)
  const date = renew ? lic.renewal?.from || lic.endsAt || null : lic.endsAt
  const name = user.user_metadata?.name || user.email
  const token = makeOfferToken({ kind: uni ? 'university' : 'business', seats, org: team.name, name, email: user.email, mode: renew ? 'renew' : 'add', existing, date, po })
  const link = `${siteUrl(req)}/#/offer/${token}`
  const what = renew
    ? `renewing ${seats} ${seats === 1 ? 'seat' : 'seats'} for another 12 months${date ? ` from ${longDay(date)}` : ''}`
    : `${seats} more ${seats === 1 ? 'seat' : 'seats'} until ${longDay(lic.endsAt)}, when your licence ends${topUpShare(lic.daysLeft) < 1 ? ' (half price, as half the year or less is left)' : ''}`
  const paras = [`Dear ${name},`, `Your price for ${what} for ${team.name} is ready.`,
    `The link below shows the price with taxes and takes you to secure card payment. It works for ${OFFER_DAYS} days.`,
    po ? `We have your purchase order number ${po}. If you prefer an invoice, simply reply to this email.` : 'Paying by purchase order or bank transfer? Simply reply to this email with your PO number and we send you an invoice.']
  const sent = await sendEmail(user.email, `Your price for ${team.name}: ${renew ? 'renewal' : 'more seats'}`, [...paras, '', link, '', 'Kind regards,', 'Human Interactions Translated'],
    { html: buttonEmail(paras, 'See my price', link), replyTo: 'info@humaninteractionstranslated.com' })
  if (!sent) return res.status(503).json({ error: 'We couldn\'t send the email just now. Please try again, or email info@humaninteractionstranslated.com.' })
  await notifyOwner(`${uni ? 'University' : 'Business'} ${renew ? 'renewal' : 'more seats'} request: ${team.name}, ${seats} seats`, [
    `The manager of ${team.name} asked for a price for ${what}. We emailed them their private price link (valid ${OFFER_DAYS} days).`, '',
    `Manager: ${name} <${user.email}>`, `Seats in force now: ${lic.seats}${lic.endsAt ? `, licence ends ${longDay(lic.endsAt)}` : lic.endedAt ? `, licence ended ${longDay(lic.endedAt)}` : ''}`,
    po ? `Purchase order number: ${po}` : '(no PO number given)', '', `Their price page: ${link}`, '',
    'If they pay by invoice, add the seats on the admin Teams page with the end date above.', 'Reply to this email to answer them directly.',
  ], { replyTo: user.email })
  res.status(200).json({ ok: true })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' })
  try {
    const peek = await readJson(req)
    if (peek.action === 'quote') return await quoteRequest(req, peek, res)
    if (peek.action === 'seats') return await seatRequest(req, peek, res)
    if (peek.action === 'offer') { const o = readOfferToken(peek.token); return res.status(o.error ? 400 : 200).json(o) }
    const user = await requireUser(req)
    const body = peek
    if (body.action === 'signup') return await announceSignup(user, res)
    if (body.action === 'moreSeats') return await moreSeats(req, user, body, res)
    if (body.action === 'refundable') return res.status(200).json({ purchases: await refundable(user) })
    if (body.action === 'refund') return await refundRequest(user, body, res)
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
