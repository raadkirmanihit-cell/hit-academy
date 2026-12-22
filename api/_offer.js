// Seat offers (Raad, 12 December 2026). The public Business and university pages show only a volume discount
// in per cent. After the request form, we email the buyer a private link (#/offer/TOKEN) to a page with the
// euro prices and taxes, which leads to card payment.
// The token is the request itself (organisation, seats, contact), signed with a server secret, so no database
// table is needed and nobody can change it. Secret: OFFER_SECRET if set in Vercel, otherwise one derived from
// the Supabase service key (never sent anywhere).
import crypto from 'node:crypto'
import { OFFER_DAYS } from '../src/content/pricing.js'

const b64 = (buf) => Buffer.from(buf).toString('base64url')
function secret() {
  const base = process.env.OFFER_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!base) throw Object.assign(new Error('Server setting OFFER_SECRET is missing.'), { status: 500 })
  return crypto.createHash('sha256').update('hit-seat-offer:' + base).digest()
}
const sign = (data) => b64(crypto.createHmac('sha256', secret()).update(data).digest()).slice(0, 32)

// offer: { kind: 'business' | 'university', seats, org, name, email, country }
// For a team that already exists (Raad 2026-12-22, one-year licence): mode 'add' (seats added to this year,
// ending on date) or 'renew' (another year from date), existing = seats already in that year, po = PO number.
export function makeOfferToken(offer) {
  const extra = offer.mode ? { m: offer.mode, x: offer.existing || 0, d: offer.date || null, p: offer.po || '' } : {}
  const data = b64(JSON.stringify({ v: 1, k: offer.kind === 'university' ? 'u' : 'b', s: offer.seats, o: offer.org, n: offer.name, e: offer.email, c: offer.country || '', t: Date.now(), ...extra }))
  return `${data}.${sign(data)}`
}

// The offer in a token, or { error } when the link was changed or has run out.
export function readOfferToken(token) {
  const [data, sig] = String(token || '').split('.')
  if (!data || !sig) return { error: 'This link is not complete. Please open it straight from the email.' }
  const good = sign(data)
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return { error: 'This link is not valid. Please open it straight from the email, or request your price again.' }
  let p
  try { p = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) } catch { return { error: 'This link is not valid.' } }
  const expiresAt = p.t + OFFER_DAYS * 864e5
  const offer = { kind: p.k === 'u' ? 'university' : 'business', seats: p.s, org: p.o, name: p.n, email: p.e, country: p.c, mode: p.m || null, existing: p.x || 0, date: p.d || null, po: p.p || '', issuedAt: new Date(p.t).toISOString(), expiresAt: new Date(expiresAt).toISOString() }
  if (Date.now() > expiresAt) return { error: `This price link was valid for ${OFFER_DAYS} days and has run out. Please request your price again: it only takes a minute.`, expired: true, offer }
  return { offer }
}

// Simple HTML for the emails to buyers: a short text and one button.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export function buttonEmail(paras, label, href) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#1d2433;max-width:560px">${paras.map((t) => `<p>${esc(t)}</p>`).join('')}`
    + (href ? `<p style="margin:26px 0"><a href="${esc(href)}" style="background:#f26b21;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px;display:inline-block">${esc(label)}</a></p><p style="font-size:13px;color:#5b6475">Or copy this link: ${esc(href)}</p>` : '')
    + '<p>Kind regards,<br>Human Interactions Translated</p></div>'
}
