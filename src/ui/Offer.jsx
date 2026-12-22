import { useEffect, useState } from 'react'
import { useApp } from '../App.jsx'
import { backend } from '../platform/backend.js'
import { Icon } from './icons.jsx'
import { GuaranteeBadge } from './Guarantee.jsx'
import { PICKER, BIZ, BUSINESS_LOGIN, INDIVIDUAL_LOGIN } from './Team.jsx'
import { VAT_RATE, withVat, euro, percent, topUpShare } from '../content/pricing.js'

// The private price page (#/offer/TOKEN), opened from the email the seat request form sends (Raad 2026-12-12).
// It is the only place the euro price of company and university seats is shown before buying:
// seats, the volume discount, VAT and the total, then card payment (the same checkout as before, api/checkout.js).
// Paying needs a login on the right side (Business for company seats, individual for university seats),
// because the buyer becomes the manager of the team. The link is kept while they sign up or sign in.

const OFFER_KEY = 'hit.offer' // localStorage: survives the email confirmation opening a new tab
const DAY = 864e5
export function keepOffer(token) { try { window.localStorage.setItem(OFFER_KEY, JSON.stringify({ token, at: Date.now() })) } catch { /* private mode */ } }
export function takeOffer() {
  try {
    const v = JSON.parse(window.localStorage.getItem(OFFER_KEY) || 'null')
    window.localStorage.removeItem(OFFER_KEY)
    return v && Date.now() - v.at < DAY ? v.token : null
  } catch { return null }
}
const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const CONTACT = 'info@humaninteractionstranslated.com'

export function OfferPage({ token }) {
  const [state, setState] = useState({ loading: true })
  useEffect(() => {
    let on = true
    backend.seatOffer(token).then((r) => on && setState(r), (e) => on && setState({ error: e.message }))
    return () => { on = false }
  }, [token])
  if (state.loading) return <div className="wrap offer-page" aria-busy="true"><span className="boot-dot" /></div>
  if (state.error) {
    const back = state.offer?.kind === 'university' ? 'universities' : 'teams'
    return <OfferShell><div className="card offer-card stack"><span className="eyebrow">Your price</span><h2>This link doesn't work any more</h2><p className="muted" style={{ margin: 0 }}>{state.error}</p><div><a className="btn btn-primary" href={`#/${back}`}>Request my price again</a></div></div></OfferShell>
  }
  return <OfferShell><Offer token={token} offer={state.offer} /></OfferShell>
}

function OfferShell({ children }) {
  return <div className="offer-page home-premium"><section className="section"><div className="wrap offer-wrap">{children}</div></section></div>
}

function Offer({ token, offer }) {
  const { user, go, purchase, isLive } = useApp()
  const uni = offer.kind === 'university'
  const k = PICKER[uni ? 'university' : 'business']
  const [seats, setSeats] = useState(offer.seats)
  const [waiver, setWaiver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  // An existing team (Raad 2026-12-22): 'add' = seats added to this licence year, ending on offer.date and
  // priced for the months left; 'renew' = another 12 months from offer.date. The tier counts the seats
  // already in that year. The server works the price out again at checkout.
  const mode = offer.mode
  const existing = offer.existing || 0
  const min = mode && existing ? 1 : k.min
  const n = Math.max(min, Math.min(k.max, Math.floor(Number(seats)) || min))
  const p = k.price(n, existing)
  const list = n * k.base
  const off = Math.round((1 - p.perSeat / k.base) * 1000) / 10
  const share = mode === 'add' && offer.date ? topUpShare(Math.ceil((new Date(offer.date) - Date.now()) / DAY)) : 1
  const yearTotal = p.total
  const net = share < 1 ? Math.round(yearTotal * 100 * share) / 100 : yearTotal
  const vat = k.plusVat ? withVat(net) - net : 0
  const people = uni ? 'students' : 'people'
  const wrongSide = uni ? user?.account === 'business' : user?.account === 'individual'
  const runsTeam = user?.managesTeam
  const toLogin = (mode) => { keepOffer(token); go(mode, uni ? {} : BIZ) }

  return (
    <div className="offer-grid">
      <div className="stack" style={{ gap: '1rem' }}>
        <span className="eyebrow">{uni ? 'HIT Academy for universities' : 'HIT Academy for Business'} · your price</span>
        <h1 className="offer-title">{mode === 'renew' ? 'Your renewal price' : mode === 'add' ? 'Your price for more seats' : 'Your price'} for {offer.org}</h1>
        {mode && offer.date && <p className="pill orange" style={{ alignSelf: 'flex-start', margin: 0 }}>{mode === 'renew' ? `12 months from ${day(offer.date)}` : `Seats until ${day(offer.date)}, when your licence ends`}</p>}
        <p className="lede" style={{ margin: 0 }}>Prepared for {offer.name}. {uni
          ? 'Each seat gives one student the complete course, with the Arena for live AI role-plays and a certificate of completion. You get a manager page to invite students and follow their progress.'
          : 'Each seat gives one person the complete course in the company edition, with the Arena for live AI role-plays and a certificate of completion. You get a manager page to invite your colleagues and follow their progress.'}</p>
        <ul className="corp-cert-points">
          <li><Icon.check width="18" height="18" /> Seven self-paced modules, about 15 hours each {uni ? 'student' : 'person'}</li>
          <li><Icon.check width="18" height="18" /> The Arena with its tokens included in every seat</li>
          <li><Icon.check width="18" height="18" /> Progress only for you, conversations stay private</li>
          <li><Icon.check width="18" height="18" /> Access for 12 months, then renew for another year if you like</li>
          <li><Icon.check width="18" height="18" /> Invoice to {offer.org} by email{offer.po ? `, purchase order ${offer.po}` : ''}</li>
        </ul>
        <GuaranteeBadge text="Not happy? Within 14 days of buying seats, choose &quot;Request a refund&quot; in your account menu and get your money back, no questions asked." />
      </div>

      <div className="card offer-card stack">
        <div className="seat-row">
          <label htmlFor="offer-n" className="seat-label">{k.count}</label>
          <div className="seat-input">
            <button type="button" className="btn btn-sm" aria-label="One fewer" onClick={() => setSeats(Math.max(k.min, n - 1))}>−</button>
            <input id="offer-n" type="number" min={k.min} max={k.max} value={seats} onChange={(e) => setSeats(e.target.value)} onBlur={() => setSeats(n)} />
            <button type="button" className="btn btn-sm" aria-label="One more" onClick={() => setSeats(n + 1)}>+</button>
          </div>
        </div>
        <table className="offer-lines">
          <tbody>
            <tr><td>{n} {n === 1 ? 'seat' : 'seats'} × {euro(k.base)}</td><td className="tnum">{euro(list)}</td></tr>
            {off > 0 && <tr className="good"><td>Volume discount, {percent(off)} on every seat{existing ? `, counting your ${existing} seats` : ''}</td><td className="tnum">−{euro(list - p.total)}</td></tr>}
            {share < 1 && <tr className="good"><td>Half price: half a year or less left in your licence</td><td className="tnum">−{euro(yearTotal - net)}</td></tr>}
            <tr className="sub"><td>Subtotal{uni ? ', excluding taxes' : ''}{off > 0 || share < 1 ? ` (${euro(Math.round(net / n * 100) / 100)} per ${uni ? 'student' : 'person'})` : ''}</td><td className="tnum">{euro(net)}</td></tr>
            {k.plusVat && <tr><td>VAT {VAT_RATE}% (Germany)</td><td className="tnum">{euro(vat)}</td></tr>}
            <tr className="total"><td>Total</td><td className="tnum">{euro(net + vat)}</td></tr>
          </tbody>
        </table>
        {k.plusVat && <p className="small muted" style={{ margin: 0 }}>{uni ? 'Institutions' : 'Companies'} in other EU countries enter their VAT number at checkout and pay no German VAT (reverse charge): the total is then {euro(net)}. Outside the EU, Stripe works out any local tax at checkout.</p>}

        {mode && user && !runsTeam ? (
          <p className="notice" role="note">This price is for the {k.group} {offer.org}. Please sign in as its manager{offer.email ? <> (<b>{offer.email}</b>)</> : ''} to pay.</p>
        ) : mode && !user ? (
          <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}><button className="btn btn-primary" onClick={() => toLogin('signin')}>Sign in as the manager</button></div>
        ) : runsTeam && !mode ? (
          <p className="notice" role="note">You already manage a {user.teamKind === 'university' ? 'university group' : 'company team'}. Add seats from your <button className="linklike" onClick={() => go('team')}>{user.teamKind === 'university' ? 'group page' : 'team page'}</button>.</p>
        ) : !user ? (
          <div className="stack" style={{ gap: '.7rem' }}>
            <p className="small" style={{ margin: 0 }}>To pay, create your {uni ? 'HIT Academy' : 'HIT Academy for Business'} login{offer.email ? <>, ideally with <b>{offer.email}</b></> : ''}. You become the manager of the {k.group}, and this page opens again after you sign in.</p>
            <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={() => toLogin('signup')}>Create my login</button>
              <button className="btn" onClick={() => toLogin('signin')}>Sign in</button>
            </div>
          </div>
        ) : wrongSide ? (
          <p className="notice" role="note">{uni ? BUSINESS_LOGIN : INDIVIDUAL_LOGIN}</p>
        ) : (
          <form className="stack" style={{ gap: '.8rem' }} onSubmit={async (e) => {
            e.preventDefault(); setBusy(true); setErr('')
            try { await purchase('team', { waiver, seats: n, teamName: offer.org, kind: uni ? 'university' : undefined, renew: mode === 'renew' }) } catch (x) { setErr(x.message); setBusy(false) }
          }}>
            {!isLive && <div className="notice">Preview checkout: no payment is taken. In the live course this button opens a secure payment page.</div>}
            <label className="waiver">
              <input type="checkbox" checked={waiver} onChange={(e) => setWaiver(e.target.checked)} />
              <span>{k.access}</span>
            </label>
            {err && <p className="error" role="alert">{err}</p>}
            <div><button className="btn btn-primary" disabled={busy || !waiver}>{busy ? 'Opening payment…' : <>Continue to secure payment <Icon.arrowR /></>}</button></div>
          </form>
        )}
        <p className="small muted" style={{ margin: 0 }}>Prefer to pay by bank transfer or purchase order? Reply to the email with this link, or write to {CONTACT}, and we send you an invoice. This price is valid until {day(offer.expiresAt)}.</p>
      </div>
    </div>
  )
}
