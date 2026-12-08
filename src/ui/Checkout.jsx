import { firstName } from '../platform/names.js'
import { useState } from 'react'
import { useApp } from '../App.jsx'
import { Icon } from './icons.jsx'
import { TermsLink } from './Terms.jsx'
import { LEGAL } from '../content/terms.js'
import { offers, MODULE_PRICE, CURRENCY, BUNDLE_PRACTICE_MESSAGES, euro, money, amount, netLine, INDIVIDUAL_PRICES_NET } from '../content/pricing.js'
import { visitorTax, gross } from '../content/tax.js'


// Buy the complete course (€290 net, less €58 for each module already bought) or a single module (€58 net). Shown with the visitor's tax.
// Module 1 is free for everyone.
// `choice`: the module the student tried to open, or 'bundle'.
export default function Checkout({ choice }) {
  const { course, user, purchase, isLive, go, launch } = useApp()
  const o = offers(user.purchases, { launch: launch.launch })
  const paid = o.bought > 0
  const firstLeft = o.remaining[0]
  const [pick, setPick] = useState(() => (choice && choice !== 'bundle' && o.remaining.includes(choice) ? choice : o.bundle ? 'bundle' : firstLeft))
  const [mod, setMod] = useState(() => (choice && o.remaining.includes(choice) ? choice : firstLeft))
  const [busy, setBusy] = useState(false)
  const [waiver, setWaiver] = useState(false)
  const [err, setErr] = useState('')
  const title = (id) => { const m = course.modules.find((x) => x.id === id); return m ? `Module ${m.number}: ${m.title}` : '' }

  if (!o.remaining.length) {
    return (
      <div className="wrap auth-shell"><div className="card fade-in" style={{ padding: '2rem', display: 'grid', gap: '1rem', maxWidth: 520 }}>
        <h2>You have the complete course</h2>
        <button className="btn btn-primary" onClick={() => go('dashboard')}>Go to my dashboard</button>
      </div></div>
    )
  }

  const bundle = pick === 'bundle'
  const item = bundle ? 'bundle' : mod
  const total = bundle ? o.bundle.price : MODULE_PRICE // net; the visitor sees it with their tax
  const tax = visitorTax()
  const tryingModule = choice && choice !== 'bundle' && o.remaining.includes(choice)

  return (
    <div className="wrap auth-shell">
      <div className="checkout-grid fade-in">
        <div className="card" style={{ padding: '2rem', display: 'grid', gap: '1.2rem', alignContent: 'start' }}>
          <span className="eyebrow">Unlock more of the course</span>
          <h2>{tryingModule ? `${title(choice).split(':')[0]} is locked` : `Keep going, ${firstName(user)}`}</h2>
          <p className="muted small">Module 1 is free. Unlock the other six one at a time, or all at once.</p>
          <div className="buy-options" role="radiogroup" aria-label="What would you like to unlock?">
            {o.bundle && (
              <label className={'buy-option' + (bundle ? ' on' : '')}>
                <input type="radio" name="buy" checked={bundle} onChange={() => setPick('bundle')} />
                <span className="buy-main">
                  <strong>Complete course: all 7 modules</strong>
                  <span className="small muted">
                    {o.bundle.credit ? `You pay only the difference: ${amount(o.bundle.full)} less ${amount(o.bundle.credit)} for what you already bought. ` : ''}
                    Save {amount(o.bundle.saving)} compared with buying the remaining modules one by one ({amount(o.bundle.separately)}). Includes the Arena, our live AI role-play practice ({BUNDLE_PRACTICE_MESSAGES} tokens, valid for a year), and the certificate of completion once you finish all 7 modules and pass the Arena.
                  </span>
                  {o.bundle.launch && <span className="small" style={{ color: 'var(--orange-ink)', fontWeight: 600 }}>Launch price: {amount(o.bundle.full)} instead of {amount(o.bundle.regular)}{launch.left ? ` for the first 100 students (${launch.left} places left)` : ''}{launch.until ? `, until ${new Date(launch.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}` : ''}.</span>}
                </span>
                <span className="buy-price tnum">{o.bundle.credit || o.bundle.launch ? <><s className="muted">{amount(o.bundle.credit ? o.bundle.full : o.bundle.regular)}</s> </> : null}{money(o.bundle.price)}{!o.bundle.credit && <span className="pill good">Best value</span>}</span>
              </label>
            )}
            <label className={'buy-option' + (!bundle ? ' on' : '')}>
              <input type="radio" name="buy" checked={!bundle} onChange={() => setPick(mod)} />
              <span className="buy-main">
                <strong>A single module</strong>
                <select value={mod} onChange={(e) => { setMod(e.target.value); setPick(e.target.value) }} aria-label="Which module" onClick={() => setPick(mod)}>
                  {o.remaining.map((id) => <option key={id} value={id}>{title(id)}</option>)}
                </select>
              </span>
              <span className="buy-price tnum">{money(MODULE_PRICE)}</span>
            </label>
          </div>
          <ul className="prose" style={{ listStyle: 'none', padding: 0, gap: '.6rem' }}>
            {['Interactive role-plays, activities and a graded quiz in every module', 'Downloadable worksheet for every module', 'Lifetime access, at your own pace', 'A certificate of completion once you finish all seven modules and pass the Arena, our live AI role-play practice', '14-day money-back guarantee'].map((t) => (
              <li key={t} className="row" style={{ gap: '.6rem', flexWrap: 'nowrap', alignItems: 'start' }}><span style={{ color: 'var(--good)', marginTop: 3 }}><Icon.check /></span>{t}</li>
            ))}
          </ul>
        </div>
        <div className="card" style={{ padding: '2rem', display: 'grid', gap: '1rem', alignContent: 'start' }}>
          <h3>Order summary</h3>
          <div>
            <div className="order-line"><span>{bundle ? course.title : title(mod)}<br /><span className="small muted">{bundle ? (o.bundle.credit ? 'Complete course, upgrade' : 'Complete course, all 7 modules') : course.title}</span></span><span className="tnum">{euro(total)}</span></div>
            {INDIVIDUAL_PRICES_NET && tax.inclusive && <div className="order-line"><span>{tax.label} {tax.rate}% ({tax.name})</span><span className="tnum">{euro(gross(total) - total)}</span></div>}
            <div className="order-line" style={{ borderBottom: 0, fontWeight: 700 }}><span>Total</span><span className="tnum">{INDIVIDUAL_PRICES_NET ? money(total) : euro(total)}</span></div>
            {LEGAL.smallBusiness ? <p className="small muted">No VAT is charged: small business under § 19 UStG.</p>
              : !INDIVIDUAL_PRICES_NET ? <p className="small muted">The total includes taxes.</p>
              : tax.inclusive ? <p className="small muted">The total includes {tax.rate}% {tax.label} for {tax.name}. Stripe charges the tax of your billing address, so the total can change a little if you live in another country.</p>
              : <p className="small muted">{netLine(total)}. Stripe shows any tax for your billing address on the payment page before you pay.</p>}
          </div>
          {isLive
            ? <p className="small muted">You'll pay securely on Stripe's payment page. Your receipt and invoice are sent by email.</p>
            : <div className="notice">Preview checkout: no card details are collected and no payment is taken. In the live course this button opens a secure payment page from the payment provider.</div>}
          <label className="waiver">
            <input type="checkbox" checked={waiver} onChange={(e) => setWaiver(e.target.checked)} />
            <span>I expressly agree that you give me access {bundle ? 'to the course' : 'to this module'} immediately, before the 14-day withdrawal period ends. I understand that I lose my legal right of withdrawal once access begins.</span>
          </label>
          <p className="small muted"><strong>14-day money-back guarantee:</strong> not happy? Email us within 14 days of your purchase and we refund it in full, no questions asked. Subject to our <TermsLink />, section 5.</p>
          {err && <p className="error" role="alert">{err}</p>}
          <button className="btn btn-primary" disabled={busy || !waiver} onClick={async () => {
            setBusy(true); setErr('')
            try { await purchase(item, { waiver }) } catch (x) { setErr(x.message); setBusy(false) }
          }}>
            {busy ? (isLive ? 'Opening secure payment…' : 'Unlocking…') : <>{isLive ? `Continue to payment · ${money(total)}` : `Unlock · ${money(total)}`} <Icon.lock /></>}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => go('dashboard')}>Back to my dashboard</button>
        </div>
      </div>
    </div>
  )
}
