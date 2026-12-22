// GET: whether the launch price for the complete course is on (no sign-in needed).
// POST: starts a Stripe Checkout payment for the signed-in student and returns the payment page URL.
//   body.choice: 'bundle' (all 7 modules + the Arena: €340, only before any single module is bought)
//   a module id like 'm3' (€62), or 'practice' (TOPUP_MESSAGES extra Arena tokens, TOPUP_PRICE). Module 1 is free.
import Stripe from 'stripe'
import { env, db, requireUser, coursePurchases, readJson, siteUrl, fail, invoiceData, launchStatus, coachAccess } from './_lib.js'
import { quote, teamQuote, uniQuote, TEAM_PRICES_PLUS_VAT, UNI_PRICES_PLUS_VAT, UNI_KIND, proRataCents, topUpShare } from '../src/content/pricing.js'
import { teamSeat, licence, requireSide, isUniversity } from './_team.js'

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try { return res.status(200).json(await launchStatus()) } catch (e) { return fail(res, e) }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use GET or POST.' })
  try {
    const user = await requireUser(req)
    const body = await readJson(req)
    if (!body.waiver) return res.status(400).json({ error: 'Please confirm the box about immediate access first.' })
    // One email, one edition: team seats only for business logins; the course, modules and the Arena
    // only for individual logins. Extra Arena tokens are open to both.
    // University seats (kind 'university') are bought from a HIT Academy login for individuals.
    if (body.choice === 'team') { await requireSide(user, body.kind === UNI_KIND ? 'individual' : 'business'); return await teamCheckout(req, res, user, body) }
    if (body.choice !== 'practice') await requireSide(user, 'individual')
    const [purchases, launch] = await Promise.all([coursePurchases(user.id), launchStatus()])
    const q = quote(body.choice || 'bundle', purchases, { launch: launch.launch })
    if (q.error) return res.status(400).json({ error: q.error })
    if (!process.env.STRIPE_SECRET_KEY) return res.status(503).json({ error: 'Online payment isn\'t switched on yet. Please try again later.' })

    const stripe = new Stripe(env('STRIPE_SECRET_KEY'))
    const base = siteUrl(req)
    // Every price comes from pricing.js (STRIPE_PRICE_ID is no longer used: an old fixed price would
    // charge the wrong amount after a price change).
    const priceId = null
    const choice = body.choice || 'bundle'
    // For a message top-up, the app waits on return until the pack count goes up from this number.
    const had = choice === 'practice' ? (await coachAccess(user)).topups : 0
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [priceId
        ? { price: priceId, quantity: 1 }
        : { quantity: 1, price_data: { currency: 'eur', unit_amount: q.cents, tax_behavior: 'inclusive', product_data: { name: q.name } } }],
      customer_email: user.email,
      client_reference_id: user.id,
      metadata: { user_id: user.id, product_id: q.productId, withdrawal_waiver: 'yes', waiver_at: new Date().toISOString() },
      payment_intent_data: { metadata: { user_id: user.id, product_id: q.productId } },
      // Prices for individuals include VAT (tax_behavior inclusive); Stripe Tax shows it on the invoice.
      invoice_creation: { enabled: true, invoice_data: invoiceData() },
      automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'true' },
      ...(process.env.STRIPE_AUTOMATIC_TAX === 'true' ? { billing_address_collection: 'required' } : {}),
      allow_promotion_codes: true,
      success_url: `${base}/?checkout=success&item=${encodeURIComponent(choice)}${choice === 'practice' ? `&had=${had}` : ''}`,
      cancel_url: `${base}/?checkout=cancel`,
    })
    res.status(200).json({ url: session.url })
  } catch (e) { fail(res, e) }
}

// A pack of company seats, or of university seats (body.kind 'university'). A new team needs its name;
// a manager adding seats adds them to the team they manage.
const RENEW_DAYS = 60
const dayText = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' })

async function teamCheckout(req, res, user, body) {
  const uni = body.kind === UNI_KIND
  if (!process.env.STRIPE_SECRET_KEY) return res.status(503).json({ error: 'Online payment isn\'t switched on yet. Please try again later.' })
  let teamId = '', teamName = String(body.teamName || '').trim().replace(/\s+/g, ' ').slice(0, 80), existing = 0
  const { data: managed, error } = await db().from('teams').select('*').eq('manager_id', user.id).order('created_at', { ascending: false }).limit(1)
  if (error) return res.status(503).json({ error: 'Company teams are being switched on. Please try again soon.' })
  // A manager adds seats of their own team's kind only.
  if (managed?.[0] && isUniversity(managed[0]) !== uni) return res.status(400).json({ error: uni ? 'You already manage a company team. University seats need a separate HIT Academy login.' : 'You manage a university group. Add seats from your group page.' })
  // One-year licence (Raad 2026-12-22): a manager either adds seats to this year (they end with it, priced
  // for the months left) or renews for another year (from 60 days before the end, or once it has ended).
  let mode = 'new', lic = null
  if (managed?.[0]) {
    teamId = managed[0].id; teamName = managed[0].name
    lic = await licence(managed[0])
    mode = body.renew || lic.ended || !lic.endsAt ? 'renew' : 'add'
    if (mode === 'renew' && lic.endsAt && !lic.canRenew) return res.status(400).json({ error: `You can renew from ${RENEW_DAYS} days before your licence ends.` })
    existing = mode === 'renew' ? lic.renewal?.seats || 0 : lic.seats
  }
  else {
    if (teamName.length < 2) return res.status(400).json({ error: uni ? 'Type your university and group name.' : 'Type your company or team name.' })
    const seat = await teamSeat(user.id)
    if (seat) return res.status(400).json({ error: `You are already a member of ${seat.team.name}. Ask its manager to add seats.` })
  }
  const q = uni ? uniQuote(body.seats, existing) : teamQuote(body.seats, existing)
  if (q.error) return res.status(400).json({ error: q.error })
  if (mode === 'add') {
    q.cents = proRataCents(q.cents, lic.daysLeft)
    q.name += `${topUpShare(lic.daysLeft) < 1 ? ', half price (half a year or less left)' : ''}, until ${dayText(lic.endsAt)}`
  } else if (mode === 'renew' && lic?.endsAt) {
    const from = lic.renewal?.from || lic.endsAt
    q.name += `, renewal for 12 months from ${dayText(from)}`
  } else q.name += ', 12 months'

  const stripe = new Stripe(env('STRIPE_SECRET_KEY'))
  const base = siteUrl(req)
  const meta = { user_id: user.id, product_id: q.productId, seats: String(q.seats), team_id: teamId, team_name: teamName, team_kind: uni ? UNI_KIND : 'business', licence: mode }
  const plusVat = uni ? UNI_PRICES_PLUS_VAT : TEAM_PRICES_PLUS_VAT
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: q.cents, tax_behavior: plusVat ? 'exclusive' : 'inclusive', product_data: { name: q.name } } }],
    customer_email: user.email,
    client_reference_id: user.id,
    metadata: { ...meta, withdrawal_waiver: 'yes', waiver_at: new Date().toISOString() },
    payment_intent_data: { metadata: meta },
    // A company invoice: billing address on it. Team prices are plus VAT; with Stripe Tax on, a business
    // can enter its VAT number (EU businesses outside Germany then pay no German VAT: reverse charge).
    billing_address_collection: 'required',
    automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'true' },
    ...(process.env.STRIPE_AUTOMATIC_TAX === 'true' ? { tax_id_collection: { enabled: true } } : {}),
    invoice_creation: { enabled: true, invoice_data: invoiceData({ description: `${uni ? 'University group' : 'Team'}: ${teamName}` }) },
    allow_promotion_codes: true,
    success_url: `${base}/?checkout=success&item=team`,
    cancel_url: `${base}/?checkout=cancel`,
  })
  res.status(200).json({ url: session.url })
}
