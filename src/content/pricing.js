// Prices and what each purchase unlocks. Used by the app and by the server (api/checkout.js),
// so the price shown is always the price charged.
//
// - Module 1 is free for every account (no payment needed).
// - Single modules 2 to 7: €56 each (€336 for all six). Raad, 22 December 2026 (was €62).
// - Complete course (all 7 modules): €340 including taxes (Raad, 8 December 2026: same number as a team seat, which is €340 plus VAT). No launch price (Raad, 4 December 2026): LAUNCH_ON is false.
//   If it is ever switched on: LAUNCH_PRICE for the first LAUNCH_BUYERS buyers (or until LAUNCH_PRICE_UNTIL). It includes a pack of Arena tokens
//   for AI role-plays (valid 12 months).
// - Arena tokens (1 token = 1 AI reply in the Arena; a feedback report uses REPORT_TOKENS) and AI coach messages are separate and never mixed.
// - The complete course price is for people who buy it before any single module (Raad, 8 December 2026):
//   once a student buys a single module, they continue module by module and buy the Arena on its own.
//   Students who bought only the Arena can still upgrade and pay the difference (€78 credit).
// All sums are done in cents, so prices never pick up rounding errors.
import { MAX_TOKENS_PER_ROLEPLAY } from '../coach/scoring.js'

export const CURRENCY = 'EUR'

// VAT (Raad, 4 December 2026): VAT is charged on everything (no longer a small business under § 19 UStG).
// Prices for individuals are final prices "including taxes" (Raad, 5 December 2026: wording chosen because
// buyers outside the EU may pay another tax, such as GST): Stripe works the tax out INSIDE the price
// (tax_behavior 'inclusive' in api/checkout.js and api/coach-plan.js), so the buyer never pays more than shown.
// Team seat prices are shown plus VAT (tax_behavior 'exclusive').
// Stripe Tax works out the rate per country (and reverse charge for EU businesses with a VAT number)
// once STRIPE_AUTOMATIC_TAX=true is set in Vercel.
export const CHARGES_VAT = true
export const VAT_RATE = 19 // German rate, used only to show a team's example total with VAT
export const TEAM_PRICES_PLUS_VAT = true
export const withVat = (amount) => Math.round(amount * (100 + VAT_RATE)) / 100
export const BUNDLE_ID = 'hit-negotiation-selfpaced'
export const BUNDLE_PRICE = 340 // Raad 2026-12-08: final price including taxes, one price in every country (team seat: €340 plus VAT; was €396)
export const LAUNCH_ON = false // Raad 2026-12-04: no launch price, everyone pays BUNDLE_PRICE
export const LAUNCH_PRICE = 204
export const LAUNCH_BUYERS = 100 // the launch price ends after this many (real) package sales
export const MODULE_PRICE = 56 // Raad 2026-12-22, including taxes (was €62). Six paid modules €336 + Arena €78 = €414 vs €340 complete course
export const MODULE_IDS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']
export const FREE_MODULES = ['m1']
export const PAID_MODULES = MODULE_IDS.filter((m) => !FREE_MODULES.includes(m))
// Arena tokens that come with the Arena (Raad, 13 December 2026: 350, was 312). Enough for ARENA_ROLEPLAYS complete
// role-plays even at the 25-reply maximum (25 replies + a 4-token report each), 4 attempts for each of the three levels.
export const ARENA_TOKENS = 350
export const ARENA_ROLEPLAYS = Math.floor(ARENA_TOKENS / MAX_TOKENS_PER_ROLEPLAY) // 12
export const BUNDLE_PRACTICE_MESSAGES = ARENA_TOKENS // Arena tokens included with the complete course (valid 12 months)
// Extra Arena tokens anyone signed in can buy, as often as they like (each pack valid 12 months).
export const TOPUP_ID = 'hit-practice-topup'
export const TOPUP_PRICE = 18 // Raad 2026-12-13, including taxes (was €14, before that €12)
export const TOPUP_MESSAGES = 120 // Raad 2026-12-13 (was 160, before that 150): at least 4 complete role-plays (29 tokens each at most)
// Packs keep the size they were sold with: a pack bought before the change still counts as 160.
// "Say it out loud" (one per module): AI feedback checks included per exercise, for everyone who can open
// the module (the free module too). Each check after that uses 1 token. HIT Mentor messages are never used.
export const SAY_FREE_CHECKS = 5 // Raad 2026-12-13
export const TOPUP_CHANGED_ON = '2026-12-14T00:00:00Z'
export const topupTokensAt = (at) => (at && at < TOPUP_CHANGED_ON ? 160 : TOPUP_MESSAGES)
// The Arena (AI role-plays with a score) is a paid product of its own: included with the complete
// course, or bought separately for ARENA_PRICE. Either way it comes with ARENA_TOKENS tokens (valid 12 months).
// Buying the modules one by one does NOT include the Arena (Raad, 8 December 2026: the Arena comes only with
// the complete course, a team seat or on its own). Extra token packs can be bought by anyone (Arena + extra "Say it out loud" checks).
export const ARENA_ID = 'hit-arena'
export const ARENA_PRICE = 78 // Raad 2026-12-08, including taxes
// Arena Practice (Raad, 22 December 2026): a monthly add-on for students who own everything, meaning the
// complete course, or all six paid modules plus the Arena bought one by one. Not for single-module buyers,
// Arena-only buyers or company seats. Each paid month adds ARENA_MONTHLY_TOKENS tokens; unused tokens carry
// over for one more month (ARENA_MONTHLY_DAYS), then end. Cancel any month. The included 350 tokens still last
// 12 months, so for most students the add-on is how they keep practising after their first year.
export const ARENA_MONTHLY_ID = 'hit-arena-monthly'
export const ARENA_MONTHLY_PRICE = 10 // € per month, including taxes (Raad 2026-12-22)
export const ARENA_MONTHLY_TOKENS = 80 // per paid month (Raad 2026-12-22)
export const ARENA_MONTHLY_DAYS = 62 // this month plus one month of carry-over
// HIT Mentor subscription, € per month (Stripe holds the real price; keep STRIPE_COACH_PRICE_ID in step).
export const COACH_MONTHLY_PRICE = 24 // Raad 2026-12-08, including taxes (was €28)
// Company teams (the company edition): the buyer picks the number of seats and pays per head.
// Each seat = the complete course in the company edition, with the Arena and its tokens.
// Per-head price (Raad, 4 December 2026): €340, less for bigger teams. The rate depends on the team's
// total size after the purchase (seats already bought + new ones) and applies to every new seat:
//   1 to 25 seats €340 · 26 to 50 €335 · 51 to 100 €330 · 101 to 200 €320 · more than 200 €300 (the most discount).
export const TEAM_ID = 'hit-team'
export const TEAM_CHECKOUT_ON = true
export const TEAM_SEAT_PRICE = 340
export const TEAM_TIERS = [ // { above: team size, off: € off per head }, biggest first
  { above: 200, off: 40 },
  { above: 100, off: 20 },
  { above: 50, off: 10 },
  { above: 25, off: 5 },
]
export const TEAM_MIN_SEATS = 2 // a first team purchase; adding seats later can be 1
export const TEAM_MAX_ONLINE = 1000 // above this, by quote
export const teamSeatPrice = (teamSize) => TEAM_SEAT_PRICE - (TEAM_TIERS.find((t) => teamSize > t.above)?.off || 0)
// The price of `seats` new seats for a team that already has `existing` seats.
export function teamPrice(seats, existing = 0) {
  const n = Math.floor(Number(seats))
  const perSeat = teamSeatPrice(existing + n)
  return { seats: n, perSeat, total: n * perSeat, teamSize: existing + n }
}
// University seat packs (Raad, 12 December 2026): same seats and manager page as company teams, but students get
// the STANDARD course (the examples individuals see), not the company edition. A lecturer or careers office is
// the manager and sees progress only. Bought online like company seats (Raad, 12 December 2026): pick the
// number of students, pay by card, invoice by email. Raad can still set a group up by hand on the admin board
// for universities that pay by purchase order. Price chosen by Raad on 12 December 2026: €59 per student
// plus VAT, at least 20 on the first purchase, €49 each once the group has more than 100.
export const UNI_KIND = 'university'
export const UNI_SEAT_PRICE = 59 // per student, plus VAT (Raad 2026-12-12)
export const UNI_TIERS = [{ above: 100, off: 10 }] // more than 100 students: €49 each
export const UNI_MIN_SEATS = 20
export const UNI_PRICES_PLUS_VAT = true
export const uniSeatPrice = (students) => UNI_SEAT_PRICE - (UNI_TIERS.find((t) => students > t.above)?.off || 0)
export const UNI_LOWEST = UNI_SEAT_PRICE - Math.max(0, ...UNI_TIERS.map((t) => t.off))
export const UNI_CHECKOUT_ON = true
export const UNI_MAX_ONLINE = 1000 // above this, by quote
// The price of `seats` new student seats for a group that already has `existing` (rate by group size after purchase).
export function uniPrice(seats, existing = 0) {
  const n = Math.floor(Number(seats))
  const perSeat = uniSeatPrice(existing + n)
  return { seats: n, perSeat, total: n * perSeat, teamSize: existing + n }
}
// The server's price for university seats (same product as company seats; the kind travels in the metadata).
export function uniQuote(seats, existing = 0) {
  if (!UNI_CHECKOUT_ON) return { error: 'University seats are sold by invoice for now. Please ask us for a quote.' }
  const n = Math.floor(Number(seats))
  const min = existing ? 1 : UNI_MIN_SEATS
  if (!Number.isFinite(n) || n < min) return { error: `Please choose at least ${min} ${min === 1 ? 'seat' : 'seats'}.` }
  if (existing + n > UNI_MAX_ONLINE) return { error: `For more than ${UNI_MAX_ONLINE} students, please ask us for a quote.` }
  const p = uniPrice(n, existing)
  return { productId: TEAM_ID, cents: Math.round(p.total * 100), seats: n, perSeat: p.perSeat, name: `${n} student ${n === 1 ? 'seat' : 'seats'} (€${p.perSeat} per student): HIT Academy for universities, Negotiation & Conflict Resolution` }
}
// Seat prices on request (Raad, 12 December 2026): so individuals never see what companies and universities pay,
// the public Business and university pages show only the number of seats and the volume discount as a percentage.
// The euro prices, with taxes, are on a private offer page (#/offer/TOKEN) that we email after a short request form.
// The discount is measured against the group's own standard seat rate (not against the individual price).
export const OFFER_DAYS = 30 // how long an emailed offer link works
// The 15-minute call for a custom course: paste the booking page link here (Calendly, Google Calendar and so on).
// Empty: the request form says we will email to find a time.
export const BOOKING_URL = 'https://calendar.app.google/hzxWXNNEmXVXkaJz6'
const pct = (off, base) => Math.round((off / base) * 1000) / 10 // one decimal: 5.9
// The volume discount in per cent for a group of this size ('university' or company).
export function seatDiscount(kind, size) {
  const uni = kind === UNI_KIND
  const base = uni ? UNI_SEAT_PRICE : TEAM_SEAT_PRICE
  const per = uni ? uniSeatPrice(size) : teamSeatPrice(size)
  return pct(base - per, base)
}
// The discount bands as [{ from, to, pct }] (to null = and above), smallest group first.
export function discountBands(kind) {
  const uni = kind === UNI_KIND
  const base = uni ? UNI_SEAT_PRICE : TEAM_SEAT_PRICE
  const tiers = [...(uni ? UNI_TIERS : TEAM_TIERS)].reverse()
  const first = uni ? UNI_MIN_SEATS : TEAM_MIN_SEATS
  return [{ from: first, to: tiers[0] ? tiers[0].above : null, pct: 0 },
    ...tiers.map((t, i) => ({ from: t.above + 1, to: tiers[i + 1] ? tiers[i + 1].above : null, pct: pct(t.off, base) }))]
}
export const maxDiscount = (kind) => Math.max(...discountBands(kind).map((b) => b.pct))
// "5.9%", "12%"
export const percent = (n) => `${String(n).replace(/\.0$/, '')}%`

export const BUNDLE_COACH_MONTHS = 3 // only for students who bought before 1 November 2026: the coach months they were given

export const moduleProductId = (moduleId) => `hit-negotiation-${moduleId}`
export const moduleFromProduct = (productId) => MODULE_IDS.find((m) => moduleProductId(m) === productId) || null
export const isCourseProduct = (productId) => productId === BUNDLE_ID || !!moduleFromProduct(productId)
export const COURSE_PRODUCT_IDS = [BUNDLE_ID, ...PAID_MODULES.map(moduleProductId)]

const paidOf = (purchases) => (purchases || []).filter((p) => p.status === 'paid')
export const hasBundle = (purchases) => paidOf(purchases).some((p) => p.productId === BUNDLE_ID)
// Whether the student may use the Arena: the complete course or the Arena on its own.
export function hasArena(purchases) {
  const ids = new Set(paidOf(purchases).map((p) => p.productId))
  return ids.has(BUNDLE_ID) || ids.has(ARENA_ID)
}
// Whether the student may take Arena Practice: they own everything (the complete course, or every paid
// module plus the Arena), bought by themselves (a company seat doesn't count: the company holds that licence).
export function ownsEverything(purchases) {
  const own = paidOf(purchases).filter((p) => !p.team)
  const ids = new Set(own.map((p) => p.productId))
  if (ids.has(BUNDLE_ID)) return true
  return ids.has(ARENA_ID) && PAID_MODULES.every((m) => ids.has(moduleProductId(m)))
}

// purchases: [{ productId, status }] -> which modules the student may open (Module 1 always).
export function ownedModules(purchases) {
  if (hasBundle(purchases)) return new Set(MODULE_IDS)
  return new Set([...FREE_MODULES, ...paidOf(purchases).map((p) => moduleFromProduct(p.productId)).filter(Boolean)])
}

// What the student can buy next, with prices in euros.
// launch: whether the launch price is still on (the server decides; see api/checkout.js).
export function offers(purchases, { launch = false } = {}) {
  const owned = ownedModules(purchases)
  const remaining = PAID_MODULES.filter((m) => !owned.has(m))
  const bought = PAID_MODULES.filter((m) => owned.has(m)).length
  const arena = hasArena(purchases)
  // The Arena bought on its own counts towards the complete course, like a module.
  const arenaCredit = !hasBundle(purchases) && paidOf(purchases).some((p) => p.productId === ARENA_ID) ? ARENA_PRICE : 0
  const c = (eur) => Math.round(eur * 100)
  const e = (cents) => cents / 100
  const full = launch ? LAUNCH_PRICE : BUNDLE_PRICE
  const credit = c(bought * MODULE_PRICE + arenaCredit)
  const price = c(full) - credit
  // What the same would cost bought separately: the remaining modules, plus the Arena if they don't have it yet.
  const separately = remaining.length * c(MODULE_PRICE) + (arena ? 0 : c(ARENA_PRICE))
  // Buying a single module ends the complete course offer (Raad, 8 December 2026).
  const bundle = !bought && remaining.length && price > 0 && price < separately
    ? { price: e(price), full, regular: BUNDLE_PRICE, launch, credit: e(credit), separately: e(separately), saving: e(separately - price), withArena: !arena }
    : null
  return { bundle, modulePrice: MODULE_PRICE, owned, remaining, bought, arena, arenaCredit }
}

// The server's price for team seats. existing: seats the buyer's team already has (0 for a new team).
export function teamQuote(seats, existing = 0) {
  if (!TEAM_CHECKOUT_ON) return { error: 'Team seats are sold by invoice for now. Please send us a message and we\'ll set your team up.' }
  const n = Math.floor(Number(seats))
  const min = existing ? 1 : TEAM_MIN_SEATS
  if (!Number.isFinite(n) || n < min) return { error: `Please choose at least ${min} seats.` }
  if (existing + n > TEAM_MAX_ONLINE) return { error: `For teams of more than ${TEAM_MAX_ONLINE} people, please ask us for a quote.` }
  const p = teamPrice(n, existing)
  return { productId: TEAM_ID, cents: Math.round(p.total * 100), seats: n, perSeat: p.perSeat, name: `${n} ${n === 1 ? 'seat' : 'seats'} (€${p.perSeat} per person): HIT Academy for Business, Negotiation & Conflict Resolution` }
}

// The server's price for a checkout request: 'bundle', a module id like 'm3', or 'practice' (message top-up).
export function quote(choice, purchases, opts) {
  const o = offers(purchases, opts)
  if (choice === 'bundle') {
    if (!o.remaining.length) return { error: 'You already have the complete course.' }
    if (!o.bundle) return { error: o.bought ? 'The complete course price is only for students who haven\'t bought single modules. Please unlock the remaining modules one by one.' : 'The complete course isn\'t available for your account. Please send us a message.' }
    return {
      productId: BUNDLE_ID,
      cents: Math.round(o.bundle.price * 100),
      name: o.bundle.credit
        ? `Negotiation & Conflict Resolution: complete course (upgrade, €${o.bundle.credit} credit for what you own)`
        : 'Negotiation & Conflict Resolution: complete course, all 7 modules',
      full: !o.bundle.credit && !o.bundle.launch,
    }
  }
  if (choice === 'arena') {
    if (o.arena) return { error: 'You already have the Arena.' }
    return { productId: ARENA_ID, cents: Math.round(ARENA_PRICE * 100), name: `The Arena: AI role-plays with ${ARENA_TOKENS} Arena tokens (valid 12 months)` }
  }
  if (choice === 'practice' && !o.arena) return { error: 'Unlock the Arena first: it comes with the complete course, or on its own.' }
  if (choice === 'practice') return { productId: TOPUP_ID, cents: Math.round(TOPUP_PRICE * 100), name: `The Arena: ${TOPUP_MESSAGES} Arena tokens (valid 12 months)` }
  if (FREE_MODULES.includes(choice)) return { error: 'This module is free: just open it.' }
  if (!PAID_MODULES.includes(choice)) return { error: 'Please choose a module or the complete course.' }
  if (o.owned.has(choice)) return { error: 'You already have this module.' }
  return { productId: moduleProductId(choice), cents: Math.round(MODULE_PRICE * 100), name: `Negotiation & Conflict Resolution: Module ${MODULE_IDS.indexOf(choice) + 1}` }
}

// "€48", "€240": cents only when there are any.
export function euro(n) {
  return new Intl.NumberFormat('en-IE', { style: 'currency', currency: CURRENCY, minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n)
}
