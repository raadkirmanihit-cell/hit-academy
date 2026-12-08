// Prices by the visitor's country (Raad, 8 December 2026).
//
// Prices for individuals (complete course, modules, the Arena, token packs, HIT Mentor) are NET prices in
// pricing.js. Stripe adds the buyer's tax on top at checkout (tax_behavior 'exclusive' in api/checkout.js and
// api/coach-plan.js), worked out from the billing address by Stripe Tax.
//
// The law on showing prices: in the EU (Price Indication Directive 98/6/EC; in Germany the PAngV), a price
// shown to a consumer must be the FINAL price including VAT. So EU visitors see the price with their own
// country's VAT as the big number, and the net price only as small print underneath. Where showing prices
// before tax is normal (the US, Canada and the rest of the world), visitors see the net price "plus any local
// taxes", and Stripe adds whatever tax applies.
//
// The visitor's country comes from Vercel (the x-vercel-ip-country header, returned by GET /api/checkout).
// It is only a guess from the internet connection: Stripe always charges the tax of the billing address.
//
// Keep this table in step with Stripe Tax: the price shown must be the total Stripe charges.

// EU standard VAT rates for digital services sold to consumers (checked 8 December 2026).
export const EU_VAT = {
  AT: 20, BE: 21, BG: 20, HR: 25, CY: 19, CZ: 21, DK: 25, EE: 24, FI: 25.5, FR: 20, DE: 19, GR: 24, HU: 27, IE: 23,
  IT: 22, LV: 21, LT: 21, LU: 17, MT: 18, NL: 21, PL: 23, PT: 23, RO: 21, SK: 23, SI: 22, ES: 21, SE: 25,
}
// true: EU buyers pay their own country's VAT (needs the EU One Stop Shop, OSS, registration added in Stripe Tax).
// false: every EU buyer pays German VAT (allowed while sales to other EU countries stay under €10,000 a year,
// and Stripe Tax then charges German VAT too). This must match the registrations in Stripe Tax.
export const EU_OSS = true
// Countries outside the EU where we are registered for tax and Stripe Tax collects it, with the rate.
// Add a country here ONLY together with its registration in Stripe Tax, for example { GB: 20, CH: 8.1, NO: 25, AU: 10 }.
// Those countries also require the final price to be shown to consumers, so they then get the EU treatment.
export const OTHER_TAX = {}
export const HOME = 'DE'
const NAMES = {
  AT: 'Austria', BE: 'Belgium', BG: 'Bulgaria', HR: 'Croatia', CY: 'Cyprus', CZ: 'Czechia', DK: 'Denmark', EE: 'Estonia',
  FI: 'Finland', FR: 'France', DE: 'Germany', GR: 'Greece', HU: 'Hungary', IE: 'Ireland', IT: 'Italy', LV: 'Latvia',
  LT: 'Lithuania', LU: 'Luxembourg', MT: 'Malta', NL: 'the Netherlands', PL: 'Poland', PT: 'Portugal', RO: 'Romania',
  SK: 'Slovakia', SI: 'Slovenia', ES: 'Spain', SE: 'Sweden', GB: 'the UK', CH: 'Switzerland', NO: 'Norway', AU: 'Australia',
}
const ALIAS = { EL: 'GR', UK: 'GB' }

// The tax shown for a country code (two letters, any case). Unknown country: Germany.
export function taxFor(code) {
  let cc = String(code || '').toUpperCase().slice(0, 2)
  cc = ALIAS[cc] || cc
  if (!/^[A-Z]{2}$/.test(cc)) cc = HOME
  if (EU_VAT[cc] != null) {
    const at = EU_OSS ? cc : HOME
    return { country: cc, rate: EU_VAT[at], inclusive: true, name: NAMES[at], label: 'VAT' }
  }
  if (OTHER_TAX[cc] != null) return { country: cc, rate: OTHER_TAX[cc], inclusive: true, name: NAMES[cc] || cc, label: cc === 'AU' ? 'GST' : 'VAT' }
  return { country: cc, rate: 0, inclusive: false, name: NAMES[cc] || cc, label: 'tax' }
}

// The visitor's country for this page view: set once by the app from GET /api/checkout.
let visitor = taxFor(HOME)
export function setVisitorCountry(code) { visitor = taxFor(code); return visitor }
export const visitorTax = () => visitor

// Net euros -> what the visitor sees as the main price (euros, cents rounded like Stripe: tax on the line, rounded half up).
export function gross(net, t = visitor) {
  const cents = Math.round(net * 100)
  return t.inclusive ? (cents + Math.round(cents * t.rate / 100)) / 100 : cents / 100
}
