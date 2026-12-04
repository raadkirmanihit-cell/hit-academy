// Prices and what each purchase unlocks. Used by the app and by the server (api/checkout.js),
// so the price shown is always the price charged.
//
// - Module 1 is free for every account (no payment needed).
// - Single modules 2 to 7: €48 each (€288 for all six).
// - Complete course (all 7 modules): €240, or €144 at the launch price (first 100 buyers, or until
//   LAUNCH_PRICE_UNTIL if that is set on the server). It includes a pack of Arena tokens
//   for AI role-plays (valid 12 months).
// - Arena tokens (1 token = 1 AI reply in the Arena) and AI coach messages are separate and never mixed.
// - Students who already bought single modules can upgrade to the complete course and pay only
//   the difference: the package price minus €48 for each module they bought.
// All sums are done in cents, so prices never pick up rounding errors.

export const CURRENCY = 'EUR'
export const BUNDLE_ID = 'hit-negotiation-selfpaced'
export const BUNDLE_PRICE = 240
export const LAUNCH_PRICE = 144
export const LAUNCH_BUYERS = 100 // the launch price ends after this many (real) package sales
export const MODULE_PRICE = 48
export const MODULE_IDS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7']
export const FREE_MODULES = ['m1']
export const PAID_MODULES = MODULE_IDS.filter((m) => !FREE_MODULES.includes(m))
export const BUNDLE_PRACTICE_MESSAGES = 150 // Arena tokens included with the complete course (valid 12 months)
// Extra Arena tokens anyone signed in can buy, as often as they like (each pack valid 12 months).
export const TOPUP_ID = 'hit-practice-topup'
export const TOPUP_PRICE = 12
export const TOPUP_MESSAGES = 150
// The Arena (AI role-plays with a score) is a paid product of its own: included with the complete
// course, or bought separately for ARENA_PRICE. Either way it comes with ARENA_TOKENS tokens (valid 12 months).
// Students who own all seven modules one by one also get it. Extra token packs are for Arena owners only.
export const ARENA_ID = 'hit-arena'
export const ARENA_PRICE = 48
export const ARENA_TOKENS = 150
// HIT Mentor subscription, € per month (Stripe holds the real price; keep STRIPE_COACH_PRICE_ID in step).
export const COACH_MONTHLY_PRICE = 21
// Company teams (the company edition): packs of seats. Each seat = the complete course in the company
// edition, with the Arena and its tokens. Per seat a team is never dearer than the individual launch
// price, so an individual is never cheaper per seat than a team. Bigger teams: price on request.
export const TEAM_ID = 'hit-team'
// Raad has not chosen team prices yet (4 December 2026): until then, teams are set up by hand
// on the admin board (paid by invoice) and the packs below are placeholders, not shown or sold.
export const TEAM_CHECKOUT_ON = false
export const TEAM_PACKS = [
  { seats: 5, price: 690 },
  { seats: 10, price: 1290 },
  { seats: 25, price: 2990 },
]
export const teamPack = (seats) => TEAM_PACKS.find((p) => p.seats === Number(seats)) || null
export const BUNDLE_COACH_MONTHS = 3 // only for students who bought before 1 November 2026: the coach months they were given

export const moduleProductId = (moduleId) => `hit-negotiation-${moduleId}`
export const moduleFromProduct = (productId) => MODULE_IDS.find((m) => moduleProductId(m) === productId) || null
export const isCourseProduct = (productId) => productId === BUNDLE_ID || !!moduleFromProduct(productId)
export const COURSE_PRODUCT_IDS = [BUNDLE_ID, ...PAID_MODULES.map(moduleProductId)]

const paidOf = (purchases) => (purchases || []).filter((p) => p.status === 'paid')
export const hasBundle = (purchases) => paidOf(purchases).some((p) => p.productId === BUNDLE_ID)
// Whether the student may use the Arena: complete course, the Arena on its own, or all seven modules one by one.
export function hasArena(purchases) {
  const ids = new Set(paidOf(purchases).map((p) => p.productId))
  return ids.has(BUNDLE_ID) || ids.has(ARENA_ID) || PAID_MODULES.every((m) => ids.has(moduleProductId(m)))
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
  const separately = remaining.length * c(MODULE_PRICE)
  const bundle = remaining.length && price > 0 && price < separately
    ? { price: e(price), full, regular: BUNDLE_PRICE, launch, credit: e(credit), separately: e(separately), saving: e(separately - price) }
    : null
  return { bundle, modulePrice: MODULE_PRICE, owned, remaining, bought, arena, arenaCredit }
}

// The price of a team pack: choice 'team-5', 'team-10' or 'team-25'.
export function teamQuote(choice) {
  if (!TEAM_CHECKOUT_ON) return { error: 'Team seats are sold by invoice for now. Please send us a message and we\'ll set your team up.' }
  const pack = teamPack(String(choice).replace(/^team-/, ''))
  if (!pack) return { error: 'Please choose 5, 10 or 25 seats. For more, ask us for a quote.' }
  return { productId: TEAM_ID, cents: Math.round(pack.price * 100), seats: pack.seats, name: `${pack.seats} seats: Negotiation & Conflict Resolution, company edition` }
}

// The server's price for a checkout request: 'bundle', a module id like 'm3', or 'practice' (message top-up).
export function quote(choice, purchases, opts) {
  const o = offers(purchases, opts)
  if (choice === 'bundle') {
    if (!o.remaining.length) return { error: 'You already have the complete course.' }
    if (!o.bundle) return { error: o.remaining.length === 1 ? 'Only one module is left: unlock it on its own.' : 'The modules you own already cover the package price: unlock the remaining modules on their own.' }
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
