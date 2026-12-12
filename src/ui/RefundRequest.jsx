import { useEffect, useState } from 'react'
import { useApp } from '../App.jsx'
import { backend } from '../platform/backend.js'
import { firstName } from '../platform/names.js'
import { TermsLink } from './Terms.jsx'

// "Request a refund" (Raad 2026-12-12): the 14-day money-back guarantee, straight from the account menu.
// Lists the buyer's purchases still inside the 14 days. Sending a request pays nothing back by itself:
// it reaches us by email and on the control board, and Raad refunds it with one click.
const euro = (cents, currency) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: String(currency || 'eur').toUpperCase() }).format(Number(cents || 0) / 100)
const day = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

export default function RefundRequestPage() {
  const { user, go, paid } = useApp()
  const [list, setList] = useState(null)
  const [pick, setPick] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(null)
  const [err, setErr] = useState('')
  const back = () => go(paid ? 'dashboard' : user.managesTeam ? 'team' : 'landing')

  useEffect(() => {
    backend.refundable().then((l) => {
      setList(l)
      const open = l.filter((p) => !p.requested && !p.started)
      if (open.length === 1) setPick(open[0].id)
    }).catch((x) => { setErr(x.message); setList([]) })
  }, [])

  if (sent) {
    return (
      <div className="wrap auth-shell">
        <div className="card auth-card fade-in stack" style={{ gap: '1rem' }}>
          <span className="eyebrow">Refund requested</span>
          <h2>Thank you, {firstName(user) || 'there'}</h2>
          <p>We have your request for <b>{sent.label}</b>. We will refund it and confirm by email to <b>{user.email}</b>. The money goes back to the card you paid with, normally within 5 to 10 days.</p>
          {sent.seats && <p className="small muted">The seats from this purchase end once it is refunded.</p>}
          <div className="row"><button className="btn btn-primary" onClick={back}>Back</button></div>
        </div>
      </div>
    )
  }

  const item = list?.find((p) => p.id === pick)
  return (
    <div className="wrap auth-shell">
      <form className="card auth-card fade-in stack" style={{ gap: '1rem' }} onSubmit={async (e) => {
        e.preventDefault()
        if (!item) return
        setBusy(true); setErr('')
        try { await backend.requestRefund({ purchaseId: item.id, reason }); setSent(item) } catch (x) { setErr(x.message) } finally { setBusy(false) }
      }}>
        <span className="eyebrow">14-day money-back guarantee</span>
        <h2>Request a refund</h2>
        <p className="muted">Not happy? Choose the purchase and send the request. You don't need to give a reason.</p>
        {list === null && <p className="muted">Loading your purchases…</p>}
        {list && list.length === 0 && !err && (
          <p>There is nothing to refund right now. The guarantee covers purchases from the last 14 days. If something has gone wrong with an older purchase, please <a href="#/contact" onClick={(e) => { e.preventDefault(); go('contact') }}>message us</a>.</p>
        )}
        {list && list.length > 0 && (
          <div className="stack refund-list" role="radiogroup" aria-label="Your purchases" style={{ gap: '.5rem' }}>
            {list.map((p) => (
              <label key={p.id} className={'refund-item' + (pick === p.id ? ' on' : '') + (p.requested || p.started ? ' done' : '')}>
                <input type="radio" name="refund" value={p.id} checked={pick === p.id} disabled={p.requested || p.started} onChange={() => setPick(p.id)} />
                <span className="stack" style={{ gap: '.15rem' }}>
                  <strong>{p.label} <span className="tnum muted" style={{ fontWeight: 400 }}>· {euro(p.amount, p.currency)}</span></strong>
                  <span className="small muted">{p.requested ? 'Refund already requested. We will confirm by email.' : p.started ? (p.mentor ? `Not refundable: you have used ${p.used} of ${p.limit} HIT Mentor messages this month (half or more).` : 'Not refundable: you have used Arena tokens since buying this pack.') : `Bought ${day(p.paidAt)}. You can ask until ${day(p.until)}.`}</span>
                  {!p.covered && !p.mentor && !p.requested && !p.started && <span className="small muted">No refund once you use even one Arena token after buying it.</span>}
                  {p.mentor && !p.requested && !p.started && <span className="small muted">Refundable while you have used less than half of this month's messages ({p.used} of {p.limit} so far). Refunding also cancels the subscription.</span>}
                  {p.seats && !p.requested && <span className="small muted">The seats from this purchase end for everyone using them.</span>}
                </span>
              </label>
            ))}
          </div>
        )}
        {list && list.some((p) => !p.requested && !p.started) && (
          <div className="field"><label htmlFor="r-reason">Anything you'd like to tell us? (optional)</label>
            <textarea id="r-reason" value={reason} maxLength={2000} onChange={(e) => setReason(e.target.value)} rows={4} placeholder="It helps us improve, but it never affects your refund." /></div>
        )}
        {err && <p className="error" role="alert">{err}</p>}
        <div className="row">
          {list && list.some((p) => !p.requested && !p.started) && <button className="btn btn-primary" disabled={busy || !item || item.requested || item.started}>{busy ? 'Sending…' : 'Request refund'}</button>}
          <button type="button" className="btn btn-outline" onClick={back}>{list?.length ? 'Cancel' : 'Back'}</button>
        </div>
        <p className="small muted">Your access to what you bought ends once it is refunded. Extra Arena token packs can be refunded only if unused. See our <TermsLink />, section 5.</p>
      </form>
    </div>
  )
}
