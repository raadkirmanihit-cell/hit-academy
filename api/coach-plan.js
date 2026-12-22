// The AI coach subscription for the signed-in student.
//   GET                          -> what the student may do with the coach (free messages left, subscription status)
//   POST { action: 'subscribe' } -> Stripe Checkout page for the €24/month subscription
//   POST { action: 'portal' }    -> Stripe's page to cancel the subscription or change the card
//   POST { action: 'arena-subscribe' } -> Stripe Checkout page for Arena Practice (€10/month, students who own everything)
import Stripe from 'stripe'
import { env, requireUser, readJson, siteUrl, fail, coachAccess, getCoachSubscription, COACH_PRICE_CENTS, stripeCustomerFor } from './_lib.js'
import { ARENA_MONTHLY_PRICE, ARENA_MONTHLY_TOKENS } from '../src/content/pricing.js'

export default async function handler(req, res) {
  try {
    const user = await requireUser(req)
    if (req.method === 'GET') {
      return res.status(200).json(await coachAccess(user))
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Use GET or POST.' })

    const body = await readJson(req)
    if (!process.env.STRIPE_SECRET_KEY) return res.status(503).json({ error: 'Online payment isn\'t switched on yet. Please try again later.' })
    const stripe = new Stripe(env('STRIPE_SECRET_KEY'))
    const base = siteUrl(req)
    const sub = await getCoachSubscription(user.id)

    const arenaPlan = user.app_metadata?.arena_plan
    if (body.action === 'portal') {
      // One Stripe page for both subscriptions (HIT Mentor and Arena Practice share the student's Stripe customer).
      const customer = sub?.stripe_customer_id || arenaPlan?.customer
      if (!customer) return res.status(400).json({ error: 'You don\'t have a subscription yet.' })
      const portal = await stripe.billingPortal.sessions.create({ customer, return_url: `${base}/?coach=portal` })
      return res.status(200).json({ url: portal.url })
    }

    if (body.action === 'arena-subscribe') {
      if (!body.consent) return res.status(400).json({ error: 'Please confirm the box about starting Arena Practice right away first.' })
      const access = await coachAccess(user)
      if (!access.arenaMonthly.eligible) return res.status(403).json({ error: 'Arena Practice is for students who own the complete course (all seven modules and the Arena).' })
      if (access.arenaMonthly.active) return res.status(200).json({ alreadySubscribed: true })
      const consentAt = new Date().toISOString()
      const meta = { user_id: user.id, kind: 'arena', consent_at: consentAt }
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: ARENA_MONTHLY_PRICE * 100, tax_behavior: 'inclusive', recurring: { interval: 'month' }, product_data: { name: `Arena Practice: ${ARENA_MONTHLY_TOKENS} Arena tokens a month` } } }],
        customer: await stripeCustomerFor(stripe, user, sub?.stripe_customer_id || arenaPlan?.customer),
        client_reference_id: user.id,
        metadata: meta,
        subscription_data: { metadata: meta },
        automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'true' },
        ...(process.env.STRIPE_AUTOMATIC_TAX === 'true' ? { billing_address_collection: 'required' } : {}),
        allow_promotion_codes: true,
        success_url: `${base}/?arena=success`,
        cancel_url: `${base}/?arena=cancel`,
      })
      return res.status(200).json({ url: session.url })
    }

    if (body.action === 'subscribe') {
      if (!body.consent) return res.status(400).json({ error: 'Please confirm the box about starting HIT Mentor right away first.' })
      const access = await coachAccess(user)
      if (access.subscribed && !access.included) return res.status(200).json({ alreadySubscribed: true })
      // Still in the coach months included with the course: the subscription starts when they end.
      const trialEnd = access.included && access.periodEnd && new Date(access.periodEnd) > Date.now() + 2 * 864e5
        ? Math.floor(new Date(access.periodEnd).getTime() / 1000) : null
      const consentAt = new Date().toISOString()
      const priceId = process.env.STRIPE_COACH_PRICE_ID
      const session = await stripe.checkout.sessions.create({
        mode: 'subscription',
        line_items: [priceId
          ? { price: priceId, quantity: 1 }
          : { quantity: 1, price_data: { currency: 'eur', unit_amount: COACH_PRICE_CENTS, tax_behavior: 'inclusive', recurring: { interval: 'month' }, product_data: { name: 'HIT Mentor (monthly)' } } }],
        // One Stripe customer per student (reused, so the portal shows everything in one place),
        // carrying the invoice footer (if any) for the first invoice and every monthly renewal.
        customer: await stripeCustomerFor(stripe, user, sub?.stripe_customer_id),
        client_reference_id: user.id,
        metadata: { user_id: user.id, kind: 'coach', consent_at: consentAt },
        subscription_data: { metadata: { user_id: user.id, kind: 'coach', consent_at: consentAt }, ...(trialEnd ? { trial_end: trialEnd } : {}) },
        automatic_tax: { enabled: process.env.STRIPE_AUTOMATIC_TAX === 'true' },
        ...(process.env.STRIPE_AUTOMATIC_TAX === 'true' ? { billing_address_collection: 'required' } : {}),
        allow_promotion_codes: true,
        success_url: `${base}/?coach=success`,
        cancel_url: `${base}/?coach=cancel`,
      })
      return res.status(200).json({ url: session.url })
    }

    res.status(400).json({ error: 'Unknown action.' })
  } catch (e) { fail(res, e) }
}
