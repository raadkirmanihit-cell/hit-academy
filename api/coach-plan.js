// The AI coach subscription for the signed-in student.
//   GET                          -> what the student may do with the coach (free messages left, subscription status)
//   POST { action: 'subscribe' } -> Stripe Checkout page for the €24/month subscription
//   POST { action: 'portal' }    -> Stripe's page to cancel the subscription or change the card
import Stripe from 'stripe'
import { env, requireUser, readJson, siteUrl, fail, coachAccess, getCoachSubscription, COACH_PRICE_CENTS, stripeCustomerFor } from './_lib.js'
import { MENTOR_ON } from '../src/content/pricing.js'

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

    if (body.action === 'portal') {
      if (!sub?.stripe_customer_id) return res.status(400).json({ error: 'You don\'t have a HIT Mentor subscription yet.' })
      const portal = await stripe.billingPortal.sessions.create({ customer: sub.stripe_customer_id, return_url: `${base}/?coach=portal` })
      return res.status(200).json({ url: portal.url })
    }

    if (body.action === 'subscribe') {
      // HIT Mentor is switched off for now (Raad 2026-12-24): no new subscriptions, admins included.
      if (!MENTOR_ON) return res.status(403).json({ error: 'HIT Mentor is not available at the moment.', code: 'mentor_off' })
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
