// Raad's actions from the control board: refund a payment, send a password-reset email, mark a message read,
// delete a student's account (GDPR right to erasure).
import Stripe from 'stripe'
import { env, db, requireAdmin, readJson, siteUrl, markRefunded, fail, getCoachSubscription, sendEmail } from './_lib.js'
import { newInviteCode, seatUser, accountSide, isUniversity } from './_team.js'
import { UNI_KIND } from '../src/content/pricing.js'

// The account with this email (managers must have an account before they can run a team).
async function accountByEmail(email) {
  const e = String(email || '').trim().toLowerCase()
  if (!e) return null
  const { data } = await db().from('profiles').select('id, email, name').eq('email', e).maybeSingle()
  return data || null
}

// One email, one edition (Raad 2026-12-12): a company team needs a HIT Academy for Business login as its
// manager, a university team (database update 18) a HIT Academy login for individuals.
async function wrongManager(id, university) {
  const { data: { user } = {} } = await db().auth.admin.getUserById(id)
  const side = await accountSide(user, { side: university ? 'individual' : 'business' })
  if (side === 'both') return null
  if (university && side === 'business') return BUSINESS_MANAGER
  if (!university && side === 'individual') return INDIVIDUAL_MANAGER
  return null
}
const INDIVIDUAL_MANAGER = 'That email is used for a HIT Academy account for individuals. A team manager needs a HIT Academy for Business login with a different email address.'
const BUSINESS_MANAGER = 'That email is used for HIT Academy for Business. A university team is run from a HIT Academy login for individuals, so the lecturer or careers office needs to sign up with a different email address (for example their university email).'

// Company teams set up by hand, for companies that pay by invoice (database update 16).
async function teamAction(res, body) {
  const seats = Math.max(0, Math.min(10000, Math.floor(Number(body.extraSeats) || 0)))
  if (body.action === 'team-create') {
    const name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 80)
    if (name.length < 2) return res.status(400).json({ error: 'Type the company or team name.' })
    const mgr = await accountByEmail(body.managerEmail)
    if (!mgr) return res.status(400).json({ error: 'No account with that email yet. Ask the manager to create an account first (free), then try again.' })
    const university = body.kind === UNI_KIND
    const wrong = await wrongManager(mgr.id, university)
    if (wrong) return res.status(400).json({ error: wrong })
    const row = { name, manager_id: mgr.id, invite_code: newInviteCode(), extra_seats: seats, note: String(body.note || '').slice(0, 500) || null }
    if (university) row.kind = UNI_KIND // needs database update 18
    const { data: team, error } = await db().from('teams').insert(row).select().single()
    if (error && university && /kind/.test(error.message || '')) return res.status(400).json({ error: 'University teams need database update 18 first: run supabase/update-18-university-teams.sql in Supabase, then try again.' })
    if (error) throw error
    if (body.managerSeat && seats > 0) {
      const { data: { user } } = await db().auth.admin.getUserById(mgr.id)
      if (user) await seatUser(team, user).catch(() => {})
    }
    return res.status(200).json({ ok: true, id: team.id })
  }
  const id = String(body.teamId || '')
  if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: 'Team missing.' })
  if (body.action === 'team-seats') {
    // One-year licence (Raad 2026-12-22): seats added by hand run from extraFrom to extraUntil (database update 20).
    const date = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? new Date(`${v}T00:00:00+01:00`).toISOString() : null)
    const from = date(body.extraFrom), until = date(body.extraUntil)
    if (from && until && until <= from) return res.status(400).json({ error: 'The end date must be after the start date.' })
    const change = { extra_seats: seats, ...(from ? { extra_from: from } : {}), ...(until ? { extra_until: until } : {}) }
    const { error } = await db().from('teams').update(change).eq('id', id)
    if (error && /extra_(from|until)/.test(error.message || '')) return res.status(400).json({ error: 'Dates for seats added by hand need database update 20 first: run supabase/update-20-licence-year.sql in Supabase, then try again.' })
    if (error) throw error
    return res.status(200).json({ ok: true })
  }
  if (body.action === 'team-note') {
    const { error } = await db().from('teams').update({ note: String(body.note || '').slice(0, 500) || null }).eq('id', id)
    if (error) throw error
    return res.status(200).json({ ok: true })
  }
  if (body.action === 'team-manager') {
    const mgr = await accountByEmail(body.managerEmail)
    if (!mgr) return res.status(400).json({ error: 'No account with that email yet. Ask them to create an account first.' })
    const { data: team } = await db().from('teams').select('*').eq('id', id).maybeSingle()
    const wrong = await wrongManager(mgr.id, isUniversity(team))
    if (wrong) return res.status(400).json({ error: wrong })
    const { error } = await db().from('teams').update({ manager_id: mgr.id }).eq('id', id)
    if (error) throw error
    return res.status(200).json({ ok: true })
  }
  if (body.action === 'team-delete') {
    // Members lose the company seat (their own purchases and progress stay). Payments stay recorded.
    const { error } = await db().from('teams').delete().eq('id', id)
    if (error) throw error
    return res.status(200).json({ ok: true })
  }
  return res.status(400).json({ error: 'Unknown action.' })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' })
  try {
    const admin = await requireAdmin(req)
    const body = await readJson(req)

    if (String(body.action || '').startsWith('team-')) return await teamAction(res, body)

    // A HIT Mentor payment (from a "Request a refund" message): refund it and cancel the subscription.
    if (body.action === 'refund' && String(body.purchaseId || '').startsWith('mentor:')) {
      const invoice = String(body.purchaseId).slice(7)
      const { data: c, error } = await db().from('coach_payments').select('*').eq('stripe_invoice_id', invoice).maybeSingle()
      if (error) throw error
      if (!c) return res.status(404).json({ error: 'HIT Mentor payment not found.' })
      if (c.status === 'refunded') return res.status(200).json({ ok: true, already: true })
      if (!c.payment_intent) return res.status(400).json({ error: 'This HIT Mentor payment has no Stripe charge to refund. Please refund it in Stripe.' })
      const stripe = new Stripe(env('STRIPE_SECRET_KEY'))
      try { await stripe.refunds.create({ payment_intent: c.payment_intent, reason: 'requested_by_customer' }) } catch (e) {
        if (!/already been refunded/i.test(e.message || '')) return res.status(400).json({ error: `Stripe said: ${e.message}` })
      }
      await db().from('coach_payments').update({ status: 'refunded', refunded_at: new Date().toISOString() }).eq('stripe_invoice_id', invoice)
      const sub = await getCoachSubscription(c.user_id).catch(() => null)
      if (sub?.stripe_subscription_id) {
        try { await stripe.subscriptions.cancel(sub.stripe_subscription_id) } catch (e) {
          if (!/No such subscription|canceled/i.test(e.message || '')) return res.status(200).json({ ok: true, warning: `Refunded, but Stripe couldn't cancel the subscription: ${e.message}` })
        }
      }
      return res.status(200).json({ ok: true })
    }

    if (body.action === 'refund') {
      const { data: p, error } = await db().from('purchases').select('*').eq('id', body.purchaseId).maybeSingle()
      if (error) throw error
      if (!p) return res.status(404).json({ error: 'Payment not found.' })
      if (p.status === 'refunded') return res.status(200).json({ ok: true, already: true })
      const stripe = new Stripe(env('STRIPE_SECRET_KEY'))
      let pi = p.payment_intent
      if (!pi) {
        try { pi = (await stripe.checkout.sessions.retrieve(p.stripe_session_id)).payment_intent } catch (e) {
          // A test-mode payment can't be found with a live key (and the other way round).
          return res.status(400).json({ error: 'Stripe couldn\'t find this payment. It may have been made in test mode while the site now uses live payments (or the other way round).' })
        }
      }
      if (!pi) return res.status(400).json({ error: 'This payment has no Stripe charge to refund.' })
      try {
        await stripe.refunds.create({ payment_intent: typeof pi === 'string' ? pi : pi.id, reason: 'requested_by_customer' })
      } catch (e) {
        if (!/already been refunded/i.test(e.message || '')) return res.status(400).json({ error: `Stripe said: ${e.message}` })
      }
      await markRefunded(p.stripe_session_id)
      return res.status(200).json({ ok: true })
    }

    if (body.action === 'reset') {
      const email = String(body.email || '').trim().toLowerCase()
      if (!email) return res.status(400).json({ error: 'Email missing.' })
      const { error } = await db().auth.resetPasswordForEmail(email, { redirectTo: siteUrl(req) })
      if (error) return res.status(400).json({ error: error.message })
      return res.status(200).json({ ok: true })
    }

    if (body.action === 'read') {
      const { error } = await db().from('messages').update({ read_at: body.unread ? null : new Date().toISOString() }).eq('id', body.messageId)
      if (error) throw error
      return res.status(200).json({ ok: true })
    }

    if (body.action === 'delete-user') {
      const id = String(body.userId || '')
      if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: 'Student missing.' })
      if (admin?.id === id) return res.status(400).json({ error: 'You can\'t delete your own admin account here.' })
      const { data: { user: u }, error: e0 } = await db().auth.admin.getUserById(id)
      if (e0 || !u) return res.status(404).json({ error: 'Student not found.' })
      // Stop any running coach subscription first, so they are never charged again.
      const sub = await getCoachSubscription(id)
      if (sub?.stripe_subscription_id && ['active', 'trialing', 'past_due', 'unpaid'].includes(sub.status)) {
        try { await new Stripe(env('STRIPE_SECRET_KEY')).subscriptions.cancel(sub.stripe_subscription_id) } catch (e) {
          if (!/No such subscription|canceled/i.test(e.message || '')) return res.status(400).json({ error: `Stripe couldn't cancel the HIT Mentor subscription, so nothing was deleted: ${e.message}` })
        }
      }
      // Deleting the sign-in account removes their profile, progress, Arena role-plays, usage and posts
      // (the database deletes them with it). Payment records stay, without the link to the account (update 8).
      const { error } = await db().auth.admin.deleteUser(id)
      if (error) return res.status(400).json({ error: error.message })
      if (u.email) await sendEmail(u.email, 'Your H.I.T. Academy account has been deleted', [
        'Hello,', '', 'As you asked, we have deleted your H.I.T. Academy account and the personal data that belongs to it: your profile, course progress, Arena role-plays and community posts. Any HIT Mentor subscription has been cancelled.', '',
        'If you earned a certificate of completion, we have kept its record (name, ID and date only) so you and others can still check it. Reply to this email if you want it removed as well.', '',
        'We keep payment and invoice records only for as long as German tax law requires.', '', 'Thank you for learning with us.', 'Human Interactions Translated',
      ]).catch((e) => console.error(e))
      return res.status(200).json({ ok: true })
    }

    res.status(400).json({ error: 'Unknown action.' })
  } catch (e) { fail(res, e) }
}
