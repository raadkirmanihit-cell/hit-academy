// GET: whether the launch price for the complete course is on (no sign-in needed).
// POST: starts a Stripe Checkout payment for the signed-in student and returns the payment page URL.
//   Also returns the visitor's country (from Vercel), so the site can show prices with that country's tax.
//   body.choice: 'bundle' (all 7 modules: €290 net, less €58 per module already bought)
//   a module id like 'm3' (€58 net), 'arena' (€58 net) or 'practice' (150 extra Arena tokens, €14 net). Module 1 is free.
//   Prices for individuals are net: Stripe Tax adds the buyer's tax on top (see src/content/tax.js).
import Stripe from 'stripe'
import { env, db, requireUser, coursePurchases, readJson, siteUrl, fail, invoiceData, launchStatus, coachAccess, taxMissing } from './_lib.js'
import { quote, teamQuote, TEAM_PRICES_PLUS_VAT, INDIVIDUAL_PRICES_NET } from '../src/content/pricing.js'
import { teamSeat, seatCount } from './_team.js'

export default async function handler(req, res) {
  if (req.method === 'GET') {
    try {
      // The answer depends on the visitor, so no shared cache may keep it.
      res.setHeader('Cache-Control', 'private, no-store')
      return res.status(200).json({ ...(await launchStatus()), country: String(req.headers['x-vercel-ip-country'] || '').slice(0, 2) || null })
    } catch (e) { return fail(res, e) }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use GET or POST.' })
  try {
    const user = await requireUser(req)
    const body = await readJson(req)
    if (!body.waiver) return res.status(400).json({ error: 'Please confirm the box about immediate access first.' })
    if (body.choice === 'team') return await teamCheckout(req, res, user, body)
    const [purchases, launch] = await Promise.all([coursePurchases(user.id), launchStatus()])
    const q = quote(body.choice || 'bundle', purchases, { launch: launch.launch })
    if (q.error) return res.status(400).json({ error: q.error })
    if (!process.env.STRIPE_SECRET_KEY) return res.status(503).json({ error: 'Online payment isn\'t switched on yet. Please try again later.' })
    if (taxMissing()) return res.status(503).json({ error: 'Online payment isn\'t switched on yet. Please try again later.' })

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
        : { quantity: 1, price_data: { currency: 'eur', unit_amount: q.cents, tax_behavior: INDIVIDUAL_PRICES_NET ? 'exclusive' : 'inclusive', product_data: { name: q.name } } }],
      customer_email: user.email,
      client_reference_id: user.id,
      metadata: { user_id: user.id, product_id: q.productId, withdrawal_waiver: 'yes', waiver_at: new Date().toISOString() },
      payment_intent_data: { metadata: { user_id: user.id, product_id: q.productId } },
      // Prices for individuals are net (tax_behavior exclusive): Stripe Tax adds the tax of the billing address.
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

// A pack of company seats. A new team needs its name; a manager adding seats sends addTo (their team).
async function teamCheckout(req, res, user, body) {
  if (!process.env.STRIPE_SECRET_KEY) return res.status(503).json({ error: 'Online payment isn\'t switched on yet. Please try again later.' })
  let teamId = '', teamName = String(body.teamName || '').trim().replace(/\s+/g, ' ').slice(0, 80), existing = 0
  const { data: managed, error } = await db().from('teams').select('*').eq('manager_id', user.id).order('created_at', { ascending: false }).limit(1)
  if (error) return res.status(503).json({ error: 'Company teams are being switched on. Please try again soon.' })
  if (managed?.[0]) { teamId = managed[0].id; teamName = managed[0].name; existing = await seatCount(managed[0]) }
  else {
    if (teamName.length < 2) return res.status(400).json({ error: 'Type your company or team name.' })
    const seat = await teamSeat(user.id)
    if (seat) return res.status(400).json({ error: `You are already a member of ${seat.team.name}. Ask its manager to add seats.` })
  }
  const q = teamQuote(body.seats, existing)
  if (q.error) return res.status(400).json({ error: q.error })
  const stripe = new Stripe(env('STRIPE_SECRET_KEY'))
  const base = siteUrl(req)
  const meta = { user_id: user.id, product_id: q.productId, seats: String(q.seats), team_id: teamId, team_name: teamName }
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: q.cents, tax_behavior: TEAM_PRICES_PLUS_VAT ? 'exclusive' : 'inclusive', product_data: { name: q.name } } }],
    customer_email: user.email,
    client_reference_id: user.id,
    metadata: { ...meta, withdrawal_waiver: 'yes', waiver_at: new Date().toISOString() },
    payment_intent_data: { metadata: meta },
    // A company invoice: billing address on it. Team prices are plus VAT; with Stripe Tax on, a business
    // can enter its VAT number (EU businesses outside Germany then pay no German VAT: reverse charge).
    billing_address_collection: 'required',
    automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'true' },
    ...(process.env.STRIPE_AUTOMATIC_TAX === 'true' ? { tax_id_collection: { enabled: true } } : {}),
    invoice_creation: { enabled: true, invoice_data: invoiceData({ description: `Team: ${teamName}` }) },
    allow_promotion_codes: true,
    success_url: `${base}/?checkout=success&item=team`,
    cancel_url: `${base}/?checkout=cancel`,
  })
  res.status(200).json({ url: session.url })
}

