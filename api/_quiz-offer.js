// The personal 10% offer from the main website's quiz (day 12 follow-up email). The email links to the
// academy with ?offer=<token>; the token belongs to one quiz lead (table quiz_leads, same Supabase project,
// created by the main website). It works only for the complete course at the full price, only for the
// login with the same email address as the lead, only once, and only until offer_expires_at (if set).
import { db } from './_lib.js'

export const QUIZ_OFFER_PERCENT = 10
const isToken = (t) => /^[0-9a-f-]{36}$/i.test(String(t || ''))

// Returns { lead } when the offer can be used by this user, or { error } with a message for the student.
export async function quizOffer(token, user) {
  if (!isToken(token)) return { error: 'This offer link isn\'t valid.' }
  const { data: lead, error } = await db().from('quiz_leads')
    .select('id, email, offer_expires_at, offer_used_at').eq('offer_token', token).maybeSingle()
  if (error || !lead) return { error: 'This offer link isn\'t valid.' }
  if (lead.offer_used_at) return { error: 'This offer has already been used.' }
  if (lead.offer_expires_at && new Date(lead.offer_expires_at) <= new Date()) return { error: 'This offer has expired.' }
  if (String(lead.email || '').trim().toLowerCase() !== String(user.email || '').trim().toLowerCase())
    return { error: 'This offer is for the email address that took the quiz. Please sign in with that address.' }
  return { lead }
}

// Before sign-in (opening the link): can this offer still be used? No email check here, only used/expired.
export async function quizOfferStatus(token) {
  if (!isToken(token)) return { ok: false, reason: 'invalid' }
  const { data: lead, error } = await db().from('quiz_leads').select('offer_expires_at, offer_used_at').eq('offer_token', token).maybeSingle()
  if (error || !lead) return { ok: false, reason: 'invalid' }
  if (lead.offer_used_at) return { ok: false, reason: 'used' }
  if (lead.offer_expires_at && new Date(lead.offer_expires_at) <= new Date()) return { ok: false, reason: 'expired' }
  return { ok: true, expiresAt: lead.offer_expires_at || null }
}

export const offerCents = (cents) => Math.round(cents * (100 - QUIZ_OFFER_PERCENT) / 100)

// After payment (Stripe webhook): the offer can't be used again.
export async function useQuizOffer(leadId, userId) {
  if (!isToken(leadId)) return
  const { error } = await db().from('quiz_leads').update({ offer_used_at: new Date().toISOString(), offer_user_id: userId || null })
    .eq('id', leadId).is('offer_used_at', null)
  if (error) console.error('Quiz offer not marked as used', leadId, error.message)
}
