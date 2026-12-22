import { useEffect, useState } from 'react'
import { useApp } from '../App.jsx'
import { backend, isLive } from '../platform/backend.js'
import { course } from '../content/course.js'
import { Icon } from './icons.jsx'
import { GuaranteeBadge } from './Guarantee.jsx'
import { CertificateSample } from './Certificate.jsx'
import { ReviewCarousel } from './ReviewCarousel.jsx'
import { GOOGLE_REVIEWS, TrainerCard, SEMINAR_RANGE } from './Landing.jsx'
import { ArenaDetail } from './ArenaDetail.jsx'
import { useReveal } from './useReveal.js'
import { HitLetter } from './HitMethod.jsx'
import { TermsLink } from './Terms.jsx'
import { METHOD, MODULE_LETTERS } from '../content/hit-method.js'
import { pitch } from '../content/module-pitch.js'
import { teamPrice, TEAM_SEAT_PRICE, TEAM_TIERS, TEAM_MIN_SEATS, TEAM_MAX_ONLINE, TEAM_CHECKOUT_ON, TEAM_PRICES_PLUS_VAT, VAT_RATE, withVat, euro,
  uniPrice, UNI_SEAT_PRICE, UNI_TIERS, UNI_MIN_SEATS, UNI_MAX_ONLINE, UNI_CHECKOUT_ON, UNI_PRICES_PLUS_VAT,
  OFFER_DAYS, BOOKING_URL } from '../content/pricing.js'

// Company teams (the company edition). Server side: api/_team.js.
//   TeamPage   #/team        the manager's page (seats, invites, progress) and a member's team card
//   JoinTeam   #/join/CODE   the invite link: sign in or sign up, then take a seat
//   TeamsSales #/teams       the sales page for companies (also at …/teams)
// University teams (kind 'university', database update 18) use the same pages with student wording and the
// standard course. Their sales page is Universities.jsx (#/universities).

const JOIN_KEY = 'hit.joinCode'
const ss = {
  get(k) { try { return window.sessionStorage.getItem(k) } catch { return null } },
  set(k, v) { try { window.sessionStorage.setItem(k, v) } catch { /* private mode */ } },
  del(k) { try { window.sessionStorage.removeItem(k) } catch { /* private mode */ } },
}
// The invite code kept while someone signs up or signs in from an invite link, once ('CODE' or 'CODE/uni').
export function takeJoinCode() { const c = ss.get(JOIN_KEY); ss.del(JOIN_KEY); return c }

// Business trial (Raad 2026-12-09): "Try it free" on the Business page. Kept while they sign up or
// sign in, then switched on for their account (see App.jsx).
const TRIAL_KEY = 'hit.bizTrial'
export function markBusinessTrial() { ss.set(TRIAL_KEY, '1') }
export function takeBusinessTrial() { const t = ss.get(TRIAL_KEY); ss.del(TRIAL_KEY); return !!t }

// One email, one edition (Raad 2026-12-12): Business sign-in and sign-up, and the message for an
// individual HIT Academy login that tries the Business side.
export const BIZ = { side: 'business' }
export const BUSINESS_LOGIN = 'You are signed in with a HIT Academy for Business login. University seats are bought from a HIT Academy login for individuals: sign out, then sign up with a different email address (for example your university email).'
export const INDIVIDUAL_LOGIN = 'You are signed in with a HIT Academy account for individuals. HIT Academy for Business needs its own login: sign out, then sign up on this page with a different email address (for example your work email).'

// The sample team shown on the manager page during a Business trial. Made-up people, nothing is sent.
const ago = (days) => new Date(Date.now() - days * 864e5).toISOString()
const SAMPLE_TEAM = {
  id: 'sample', name: 'Example company', seats: 10, used: 6, free: 4, inviteCode: 'SAMPLE',
  members: [
    { id: 1, name: 'Alex Morgan', email: 'alex@example.com', status: 'joined', seated: true, joinedAt: ago(40), modulesCompleted: 7, quizzesPassed: 7, certificate: ago(3) },
    { id: 2, name: 'Priya Shah', email: 'priya@example.com', status: 'joined', seated: true, joinedAt: ago(38), modulesCompleted: 5, quizzesPassed: 5 },
    { id: 3, name: 'Sam Keller', email: 'sam@example.com', status: 'joined', seated: true, joinedAt: ago(30), modulesCompleted: 3, quizzesPassed: 2 },
    { id: 4, name: 'Jonas Weber', email: 'jonas@example.com', status: 'joined', seated: true, joinedAt: ago(12), modulesCompleted: 1, quizzesPassed: 1 },
    { id: 5, name: '', email: 'maria@example.com', status: 'invited', seated: true, invitedAt: ago(2) },
    { id: 6, name: '', email: 'leo@example.com', status: 'invited', seated: true, invitedAt: ago(1) },
  ],
}

const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const MODULES = course.modules.length
const CONTACT = 'info@humaninteractionstranslated.com'

// University invite links end in /uni, so the join page can use student wording and the individual sign-up.
export function inviteLink(code, kind) {
  return `${window.location.origin}${window.location.pathname.replace(/\/(teams|universities)\/?$/, '/')}#/join/${code}${kind === 'university' ? '/uni' : ''}`
}

// The words that differ between a company team and a university team.
export function teamWords(kind) {
  return kind === 'university' ? {
    eyebrow: 'Your university group', people: 'students', person: 'student', invite: 'Invite students by email',
    inviteHelp: 'Type or paste their university email addresses, one per line or separated by commas. Each student gets an email with a link, and the course unlocks as soon as they sign up with that address.',
    placeholder: 'alex.morgan@student.example.edu\nsam.keller@student.example.edu',
    linkHelp: 'Anyone with this link can take a free seat, so share it only with your students, for example on your learning platform or in a course chat.',
    edition: `The standard edition of ${course.title}, the same course individuals buy, with the Arena included.`,
    progress: 'Your students\' progress', nobody: 'Nobody yet. Invite your first students above.', role: 'Lecturer or careers office',
  } : {
    eyebrow: 'Your company team', people: 'people', person: 'person', invite: 'Invite colleagues by email',
    inviteHelp: 'Type or paste their work email addresses, one per line or separated by commas. Each person gets an email with a link, and the course unlocks as soon as they sign up with that address.',
    placeholder: 'alex@yourcompany.com\nsam@yourcompany.com',
    linkHelp: 'Anyone with this link can take a free seat, so share it only inside your company, for example on your intranet or in a team chat.',
    edition: `HIT Academy for Business edition of ${course.title}: workplace examples and role-plays throughout.`,
    progress: 'Your team\'s progress', nobody: 'Nobody yet. Invite your first colleagues above.', role: 'Team manager',
  }
}

// ---- The manager's page, and a member's view of their team ------------------------------------

export function TeamPage() {
  const { user, go, notify, refreshUser } = useApp()
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  // Reloads when the user changes, for example after buying more seats.
  useEffect(() => { backend.team().then(setData, (e) => setErr(e.message)) }, [user])

  if (err) return <div className="wrap team-page"><p className="error" role="alert">{err}</p></div>
  if (!data) return <div className="wrap team-page" aria-busy="true"><span className="boot-dot" /></div>
  if (!data.ready) return <div className="wrap team-page"><div className="card team-card"><h2>Company teams are being switched on</h2><p className="muted">Please try again soon.</p></div></div>

  const apply = (r) => { setData(r); refreshUser().catch(() => {}) }
  return (
    <div className="wrap team-page stack">
      {data.team && <ManagerView team={data.team} onChange={apply} notify={notify} go={go} />}
      {data.membership && <MemberCard membership={data.membership} manages={!!data.team} onLeft={(r) => { apply(r); notify('You have left the team.') }} />}
      {!data.team && !data.membership && user.businessTrial && <TrialManager go={go} notify={notify} refreshUser={refreshUser} />}
      {!data.team && !data.membership && !user.businessTrial && (
        <div className="card team-card stack">
          <span className="eyebrow">Company team</span>
          <h2>You're not in a company team</h2>
          <p className="muted">If your company gave you a seat, open the invite link from your email, or sign in with the email address the invite was sent to ({user.email}).</p>
          <div className="row"><button className="btn" onClick={() => go('teams')}>HIT Academy for Business</button></div>
        </div>
      )}
    </div>
  )
}

// The manager page during a Business trial: a sample team, clearly marked, with a way back.
function TrialManager({ go, notify, refreshUser }) {
  return (
    <>
      <div className="notice trial-note stack" style={{ gap: '.5rem' }}>
        <strong>Business trial: this is a sample manager page</strong>
        <span>The people below are made up. With real seats you invite your colleagues here and follow their progress. You never see their HIT Mentor or Arena conversations.</span>
        <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
          <button className="btn btn-sm btn-primary" onClick={() => go('teams')}>Choose seats</button>
          <button className="btn btn-sm" onClick={() => go('dashboard')}>Back to Module 1</button>
        </div>
      </div>
      <ManagerView team={SAMPLE_TEAM} sample onChange={() => {}} notify={notify} go={go} />
    </>
  )
}

// A card for the dashboard while a Business trial is on.
export function TrialCard() {
  const { go } = useApp()
  return (
    <div className="card trial-card stack">
      <span className="eyebrow">HIT Academy for Business · free trial</span>
      <h3 style={{ margin: 0 }}>You're trying the Business edition</h3>
      <p className="muted" style={{ margin: 0 }}>Module 1 shows the workplace examples your team would see, and the manager page shows a sample team. The other modules unlock when your company buys seats. This is a Business login: HIT Academy for individuals needs a different email address.</p>
      <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
        <button className="btn btn-sm btn-primary" onClick={() => go('module', { moduleId: 'm1' })}>Open Module 1</button>
        <button className="btn btn-sm" onClick={() => go('team')}>See the manager page</button>
        <button className="btn btn-sm btn-ghost" onClick={() => go('teams')}>Choose seats</button>
      </div>
    </div>
  )
}

function ManagerView({ team, onChange, notify, go, sample = false }) {
  const [emails, setEmails] = useState('')
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(team.name)
  const [confirmLink, setConfirmLink] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(null)
  const uni = team.kind === 'university'
  const w = teamWords(team.kind)
  const link = inviteLink(team.inviteCode, team.kind)
  const act = async (key, action, payload, done) => {
    if (sample) { notify('This is a sample team, so nothing is changed or sent. Buy seats to set up your own.'); setConfirmRemove(null); setConfirmLink(false); setRenaming(false); return }
    setBusy(key); setErr('')
    try { const r = await backend.teamAction(action, payload); onChange(r); done?.(r) } catch (e) { setErr(e.message) } finally { setBusy('') }
  }
  const joined = team.members.filter((m) => m.status === 'joined').length
  // Seats move to new people only at renewal (Raad 2026-12-22).
  const swapOpen = !sample && !!(team.licence?.canRenew || team.licence?.ended)
  const finished = team.members.filter((m) => m.certificate || m.modulesCompleted >= MODULES).length

  return (
    <>
      <div className="team-head">
        <div className="stack" style={{ gap: '.4rem' }}>
          <span className="eyebrow">{w.eyebrow}</span>
          {renaming ? (
            <form className="row" onSubmit={(e) => { e.preventDefault(); act('rename', 'rename', { name }, () => setRenaming(false)) }}>
              <input className="team-name-input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} aria-label="Team name" autoFocus />
              <button className="btn btn-sm btn-primary" disabled={busy === 'rename'}>Save</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setRenaming(false); setName(team.name) }}>Cancel</button>
            </form>
          ) : (
            <h1>{team.name} <button className="btn btn-sm btn-ghost" onClick={() => setRenaming(true)}>Rename</button></h1>
          )}
          <p className="muted">{w.edition}</p>
        </div>
        <div className="team-stats">
          <div><strong className="tnum">{team.licence?.ended ? team.used : `${team.used}/${team.seats}`}</strong><span className="small muted">seats used</span></div>
          <div><strong className="tnum">{joined}</strong><span className="small muted">joined</span></div>
          <div><strong className="tnum">{finished}</strong><span className="small muted">finished</span></div>
          {team.licence?.endsAt && <div><strong className="tnum">{day(team.licence.endsAt)}</strong><span className="small muted">access until</span></div>}
        </div>
      </div>

      {err && <p className="error" role="alert">{err}</p>}

      {!sample && <LicenceCard team={team} notify={notify} />}

      <div className="cards-2 team-tools">
        <form className="card team-card stack" onSubmit={(e) => { e.preventDefault(); act('invite', 'invite', { emails }, (r) => { setEmails(''); notify(r.invited ? `Invite sent to ${r.invited} ${r.invited === 1 ? 'person' : 'people'}.` : 'Everyone on the list already has a seat.') }) }}>
          <h3>{w.invite}</h3>
          <p className="small muted">{w.inviteHelp} {team.free} {team.free === 1 ? 'seat is' : 'seats are'} free.</p>
          <div className="field"><label htmlFor="team-emails">Email addresses</label>
            <textarea id="team-emails" rows={4} value={emails} onChange={(e) => setEmails(e.target.value)} placeholder={w.placeholder} /></div>
          <div><button className="btn btn-primary" disabled={!emails.trim() || busy === 'invite' || team.free < 1}>{busy === 'invite' ? 'Sending…' : 'Send invites'}</button></div>
        </form>
        <div className="card team-card stack">
          <h3>Or share an invite link</h3>
          <p className="small muted">{w.linkHelp}</p>
          <div className="team-link"><code>{link}</code></div>
          <div className="row">
            <button className="btn btn-sm" onClick={() => sample ? notify('This is a sample link. Your own team gets a real one.') : navigator.clipboard?.writeText(link).then(() => notify('Invite link copied.'), () => notify('Copy the link from the box above.'))}>Copy link</button>
            {confirmLink
              ? <><span className="small">The old link will stop working.</span><button className="btn btn-sm btn-dark" disabled={busy === 'link'} onClick={() => act('link', 'newLink', {}, () => { setConfirmLink(false); notify('New invite link ready.') })}>Make a new link</button><button className="btn btn-sm btn-ghost" onClick={() => setConfirmLink(false)}>Cancel</button></>
              : <button className="btn btn-sm btn-ghost" onClick={() => setConfirmLink(true)}>Make a new link</button>}
          </div>
        </div>
      </div>


      <div className="card team-card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h3>{w.progress}</h3>
          <span className="small muted">Progress only. HIT Mentor and Arena conversations, reflections and answers stay private to each person.</span>
        </div>
        {team.members.length === 0 ? <p className="muted">{w.nobody}</p> : (
          <div className="tablewrap">
            <table className="data team-table">
              <thead><tr><th>Person</th><th>Status</th><th>Modules finished</th><th>Quizzes passed</th><th>Certificate</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {team.members.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.name || m.email}</strong>{m.name && <div className="small muted">{m.email}</div>}{m.isManager && <div className="small muted">{w.role}</div>}</td>
                    <td>{m.status === 'left' ? <span className="pill">No access · seat used</span> : m.seatEnds && new Date(m.seatEnds) > new Date() ? <span className="pill">Seat ends {day(m.seatEnds)}</span> : !m.seated ? <span className="pill">No seat</span> : m.status === 'joined' ? <span className="pill good">Joined {day(m.joinedAt)}</span> : <span className="pill orange">Invited {day(m.invitedAt)}</span>}</td>
                    <td className="tnum">{m.status !== 'invited' ? <><span className="team-bar"><span style={{ width: `${Math.round(((m.modulesCompleted || 0) / MODULES) * 100)}%` }} /></span> {m.modulesCompleted || 0} of {MODULES}</> : '–'}</td>
                    <td className="tnum">{m.status !== 'invited' ? `${m.quizzesPassed || 0} of ${MODULES}` : '–'}</td>
                    <td>{m.certificate ? <span className="pill good">{day(m.certificate)}</span> : '–'}</td>
                    <td className="team-actions">
                      {swapOpen && m.status === 'joined' && (m.seatEnds
                        ? <button className="btn btn-sm btn-ghost" disabled={busy === 'keep' + m.id} onClick={() => act('keep' + m.id, 'keep', { memberId: m.id }, () => notify(`${m.name || m.email} keeps the seat in the new year.`))}>Keep next year</button>
                        : <button className="btn btn-sm btn-ghost" disabled={busy === 'rel' + m.id} onClick={() => act('rel' + m.id, 'release', { memberId: m.id }, () => notify(`${m.name || m.email} keeps access until the year ends. Then the seat is free for someone new.`))}>Free seat next year</button>)}
                      {m.status === 'invited' && <button className="btn btn-sm btn-ghost" disabled={busy === 'resend' + m.id} onClick={() => act('resend' + m.id, 'resend', { memberId: m.id }, () => notify(`Invite sent again to ${m.email}.`))}>Resend</button>}
                      {m.status === 'left' ? null : confirmRemove === m.id
                        ? <>{m.status === 'joined' && <span className="small muted">The seat stays used. </span>}<button className="btn btn-sm btn-dark" disabled={busy === 'rm' + m.id} onClick={() => act('rm' + m.id, 'remove', { memberId: m.id }, () => { setConfirmRemove(null); notify(m.status === 'invited' ? 'Invite withdrawn. The seat is free again.' : 'Access removed. The seat stays used.') })}>{m.status === 'invited' ? 'Withdraw invite' : 'Remove access'}</button><button className="btn btn-sm btn-ghost" onClick={() => setConfirmRemove(null)}>Keep</button></>
                        : <button className="btn btn-sm btn-ghost" onClick={() => setConfirmRemove(m.id)}>{m.status === 'invited' ? 'Withdraw invite' : 'Remove access'}</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="small muted">During the licence year, a seat is used once someone joins. You can withdraw an invite that nobody has accepted yet and use that seat for someone else. Removing someone who has joined ends their access through your {uni ? 'group' : 'company'}, but their seat stays used until the year ends. At renewal, each seat either carries on with the same person and their progress, or you free it for someone new: from 60 days before the end, choose "Free seat next year". Accounts, progress and certificates always stay with the person.</p>
      </div>
    </>
  )
}

// The one-year licence (Raad 2026-12-22): end date, renewal from 60 days before, and asking for more seats.
// Companies usually need a purchase order first, so both are a price request: we email the manager a
// private price link (card payment, or reply with the PO number for an invoice).
function LicenceCard({ team, notify }) {
  const lic = team.licence || {}
  const uni = team.kind === 'university'
  const renewOpen = lic.ended || (lic.canRenew && !lic.renewal)
  const [mode, setMode] = useState(renewOpen ? 'renew' : 'add')
  const [n, setN] = useState(renewOpen ? Math.max(team.renewSeats || 0, 1) : 1)
  const [po, setPo] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [sent, setSent] = useState(false)
  const pick = (m) => { setMode(m); setN(m === 'renew' ? Math.max(team.renewSeats || 0, 1) : 1); setSent(false); setErr('') }
  const group = uni ? 'group' : 'team'
  return (
    <div className={`card team-card stack licence-card${lic.ended ? ' ended' : lic.canRenew && !lic.renewal ? ' soon' : ''}`}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h3 style={{ margin: 0 }}>Your licence</h3>
        {lic.ended ? <span className="pill">Ended {day(lic.endedAt)}</span>
          : lic.renewal ? <span className="pill good">Renewed until {day(lic.renewal.until)}</span>
          : lic.endsAt ? <span className={`pill${lic.canRenew ? ' orange' : ''}`}>{lic.daysLeft <= 60 ? `${lic.daysLeft} ${lic.daysLeft === 1 ? 'day' : 'days'} left` : `Until ${day(lic.endsAt)}`}</span> : null}
      </div>
      <p className="small muted" style={{ margin: 0 }}>{lic.ended
        ? `The licence ended on ${day(lic.endedAt)}, so the course is locked for your ${uni ? 'students' : 'team'}. Their progress and certificates are kept, and everything unlocks again when you renew.`
        : lic.renewal
          ? `Access runs until ${day(lic.endsAt)}. Your renewal for ${lic.renewal.seats} ${lic.renewal.seats === 1 ? 'seat' : 'seats'} starts on ${day(lic.renewal.from)} and runs until ${day(lic.renewal.until)}.`
          : `Seats give access for one year. Your licence runs from ${day(lic.startedAt)} until ${day(lic.endsAt)}. ${lic.canRenew ? 'You can renew it now for another 12 months, starting the day it ends.' : `You can renew it for another year from 60 days before it ends.`}`}</p>
      {sent ? (
        <p className="notice" role="status">Thank you. We have emailed you a private link with your price{mode === 'renew' ? ' for the renewal' : ''}. Pay by card there, or reply to the email with your purchase order number and we send you an invoice.</p>
      ) : (
        <form className="stack" style={{ gap: '.7rem' }} onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setErr('')
          try { await backend.moreSeats({ seats: n, renew: mode === 'renew', po }); setSent(true); notify('Price link sent to your email.') } catch (x) { setErr(x.message) } finally { setBusy(false) }
        }}>
          {!lic.ended && (
            <div className="licence-modes" role="radiogroup" aria-label="What do you need?">
              <label><input type="radio" name="lic-mode" checked={mode === 'add'} onChange={() => pick('add')} /> More seats this year</label>
              <label className={!(lic.canRenew || lic.renewal) ? 'muted' : ''}><input type="radio" name="lic-mode" disabled={!(lic.canRenew || lic.renewal)} checked={mode === 'renew'} onChange={() => pick('renew')} /> {lic.renewal ? 'More seats for the renewal' : 'Renew for another year'}</label>
            </div>
          )}
          <div className="row" style={{ gap: '.8rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="lic-n">{mode === 'renew' ? `Seats for the new year` : 'Seats to add'}</label>
              <input id="lic-n" type="number" min="1" max="1000" style={{ width: '7rem' }} value={n} onChange={(e) => setN(Math.max(1, Math.floor(Number(e.target.value)) || 1))} />
            </div>
            <div className="field" style={{ margin: 0 }}>
              <label htmlFor="lic-po">Purchase order number <span className="muted">(optional)</span></label>
              <input id="lic-po" value={po} maxLength={80} onChange={(e) => setPo(e.target.value)} placeholder="If your company needs one" />
            </div>
            <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Email me the price'}</button>
          </div>
          <p className="small muted" style={{ margin: 0 }}>{mode === 'renew'
            ? `Everyone with a seat now carries on with their progress (${team.renewSeats || 0} people), unless you choose "Free seat next year" for them in the list below. Freed seats go to new people once the new year starts on ${day(lic.renewal?.from || lic.endsAt) || 'the day you pay'}.`
            : lic.daysLeft > 183 ? `Added seats end with your licence on ${day(lic.endsAt)}. With more than half the year left, they cost the full price.` : `Added seats end with your licence on ${day(lic.endsAt)}. With half the year or less left, they cost half price.`}</p>
          {err && <p className="error" role="alert">{err}</p>}
        </form>
      )}
    </div>
  )
}

function MemberCard({ membership, manages, onLeft }) {
  const uni = membership.kind === 'university'
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  return (
    <div className="card team-card stack">
      <span className="eyebrow">{manages ? 'Your own seat' : uni ? 'Your university group' : 'Your company team'}</span>
      <h3>You're learning with {membership.teamName}</h3>
      <p className="muted">{membership.seated
        ? (uni
          ? 'Your seat gives you the complete course, with the Arena included. Your lecturer or careers office sees which modules you have finished and your quiz passes, never your HIT Mentor or Arena conversations or anything you write.'
          : 'Your seat gives you the complete course in the company edition, with the Arena included. Your team manager sees which modules you have finished and your quiz passes, never your HIT Mentor or Arena conversations or anything you write.')
        : membership.ended
          ? `The ${uni ? 'group\'s' : 'team\'s'} one-year licence ended on ${day(membership.endedAt)}, so the course is locked for now. Your progress and certificate are kept. Please ask your ${uni ? 'lecturer or careers office' : 'team manager'} to renew it.`
          : `Your ${uni ? 'group' : 'team'} has more people than seats at the moment, so the course is locked for you. Please ask your ${uni ? 'lecturer or careers office' : 'team manager'} to add a seat.`}{membership.seated && membership.endsAt ? ` Your access runs until ${day(membership.endsAt)}.` : ''}</p>
      {err && <p className="error" role="alert">{err}</p>}
      <div className="row">
        {sure
          ? <><span className="small">{manages ? `You lose your own course access and your seat stays used. You stay the ${uni ? 'manager of the group' : 'team manager'}.` : 'You lose the course access that comes with your seat.'}</span>
            <button className="btn btn-sm btn-dark" disabled={busy} onClick={async () => { setBusy(true); setErr(''); try { onLeft(await backend.teamAction('leave')) } catch (e) { setErr(e.message) } finally { setBusy(false); setSure(false) } }}>{uni ? 'Leave the group' : 'Leave the team'}</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setSure(false)}>Stay</button></>
          : <button className="btn btn-sm btn-ghost" onClick={() => setSure(true)}>{manages ? 'Give up my own seat' : uni ? 'Leave the group' : 'Leave the team'}</button>}
      </div>
    </div>
  )
}

// ---- Buying seats: pick a number, the price follows -----------------------------------------

// The price bands, for the table under the picker.
export const TEAM_BANDS = [
  { label: `1 to 25 people`, perSeat: TEAM_SEAT_PRICE },
  ...[...TEAM_TIERS].reverse().map((t, i, all) => ({ label: all[i + 1] ? `${t.above + 1} to ${all[i + 1].above} people` : `More than ${t.above} people`, perSeat: TEAM_SEAT_PRICE - t.off })),
]
// University groups (Raad 2026-12-22): €220 / €200 / €180 per student excluding taxes (see pricing.js).
export const UNI_BANDS = [
  { label: `${UNI_MIN_SEATS} to ${UNI_TIERS.length ? Math.min(...UNI_TIERS.map((t) => t.above)) : '…'} students`, perSeat: UNI_SEAT_PRICE },
  ...[...UNI_TIERS].reverse().map((t, i, all) => ({ label: all[i + 1] ? `${t.above + 1} to ${all[i + 1].above} students` : `More than ${t.above} students`, perSeat: UNI_SEAT_PRICE - t.off })),
]

// The seat picker for company teams, or for university groups (kind 'university').
export const PICKER = {
  business: {
    price: teamPrice, base: TEAM_SEAT_PRICE, min: TEAM_MIN_SEATS, max: TEAM_MAX_ONLINE, on: TEAM_CHECKOUT_ON, plusVat: TEAM_PRICES_PLUS_VAT, bands: TEAM_BANDS,
    start: 10, count: 'Number of people', per: 'Per person', size: 'Team size', group: 'team', nameLabel: 'Company or team name', namePlaceholder: 'e.g. Acme GmbH, Sales team',
    vatNote: (r) => `Prices are plus VAT, added at checkout (${r}% for companies in Germany). Companies in other EU countries can enter their VAT number and pay no German VAT (reverse charge).`,
    quoteNote: `For more than ${TEAM_MAX_ONLINE} people, ask us for a quote.`,
    managerNote: 'You become the team manager: you invite your colleagues and see their progress. You can take one of the seats yourself.',
    access: 'I agree that access to the course starts as soon as each person joins, before any withdrawal period ends, and I understand that the right of withdrawal ends once access begins.',
  },
  university: {
    price: uniPrice, base: UNI_SEAT_PRICE, min: UNI_MIN_SEATS, max: UNI_MAX_ONLINE, on: UNI_CHECKOUT_ON, plusVat: UNI_PRICES_PLUS_VAT, bands: UNI_BANDS,
    start: 30, count: 'Number of students', per: 'Per student', size: 'Group size', group: 'group', nameLabel: 'University and group name', namePlaceholder: 'e.g. Goethe University, MBA class 2027',
    vatNote: (r) => `Prices exclude taxes, which are added at checkout (${r}% VAT in Germany). Institutions in other EU countries can enter their VAT number and pay no German VAT (reverse charge).`, taxWord: 'excluding taxes',
    quoteNote: `To pay by purchase order or bank transfer, or for more than ${UNI_MAX_ONLINE} students, ask us for a quote.`,
    managerNote: 'You become the manager of the group: you invite your students and see their progress. You can take one of the seats yourself.',
    access: 'I agree that access to the course starts as soon as each student joins, before any withdrawal period ends, and I understand that the right of withdrawal ends once access begins.',
  },
}

export function SeatPicker({ existing = 0, onDone, kind }) {
  const { user, go, purchase, isLive } = useApp()
  const uni = kind === 'university'
  const k = PICKER[uni ? 'university' : 'business']
  const min = existing ? 1 : k.min
  const [seats, setSeats] = useState(existing ? 5 : k.start)
  const [name, setName] = useState('')
  const [waiver, setWaiver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const n = Math.max(min, Math.min(k.max - existing, Math.floor(Number(seats)) || min))
  const p = k.price(n, existing)
  const full = k.price(n, 0).perSeat === k.base ? null : k.base
  const plus = k.plusVat ? `, ${k.taxWord || 'plus VAT'}` : ''
  // One email, one edition: company seats need a Business login, university seats an individual one.
  const side = uni ? {} : BIZ
  const wrongSide = uni ? user?.account === 'business' : user?.account === 'individual'
  return (
    <div className="seat-picker stack">
      <div className="seat-row">
        <label htmlFor="seat-n" className="seat-label">{existing ? 'Seats to add' : k.count}</label>
        <div className="seat-input">
          <button type="button" className="btn btn-sm" aria-label="One fewer" onClick={() => setSeats(Math.max(min, n - 1))}>−</button>
          <input id="seat-n" type="number" min={min} max={k.max - existing} value={seats} onChange={(e) => setSeats(e.target.value)} onBlur={() => setSeats(n)} />
          <button type="button" className="btn btn-sm" aria-label="One more" onClick={() => setSeats(n + 1)}>+</button>
        </div>
        <input type="range" className="seat-range" min={min} max={300} value={Math.min(n, 300)} onChange={(e) => setSeats(+e.target.value)} aria-label={k.count} />
      </div>
      <div className="seat-price">
        <div><span className="small muted">{k.per}{plus}</span><strong className="tnum">{euro(p.perSeat)}</strong>{full && full !== p.perSeat && <span className="small muted"><s>{euro(full)}</s></span>}</div>
        <div><span className="small muted">Total for {n} {n === 1 ? 'seat' : 'seats'}{plus}</span><strong className="tnum">{euro(p.total)}</strong>{k.plusVat && <span className="small muted">{euro(withVat(p.total))} with {VAT_RATE}% German VAT</span>}</div>
      </div>
      {existing > 0 && <p className="small muted">Your {k.group} will have {p.teamSize} seats, so the new seats are priced at the {p.perSeat < k.base ? 'lower' : 'standard'} rate for a {k.group} of that size.</p>}
      <table className="data seat-bands">
        <thead><tr><th>{k.size}</th><th>{k.per}{plus}</th></tr></thead>
        <tbody>{k.bands.map((b) => <tr key={b.label} className={b.perSeat === p.perSeat ? 'on' : ''}><td>{b.label}</td><td className="tnum">{euro(b.perSeat)}</td></tr>)}</tbody>
      </table>
      <p className="small muted">{k.plusVat ? k.vatNote(VAT_RATE) : 'Prices include VAT.'} The invoice is sent by email. 14-day money-back guarantee. {k.quoteNote}</p>
      {!k.on ? null : !user ? (
        <div className="row"><button className="btn btn-primary" onClick={() => go('signup', side)}>Create a free account to buy</button><button className="btn" onClick={() => go('signin', side)}>Sign in</button></div>
      ) : wrongSide ? (
        <p className="notice" role="note">{uni ? BUSINESS_LOGIN : INDIVIDUAL_LOGIN}</p>
      ) : (
        <form className="stack" style={{ gap: '.8rem' }} onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setErr('')
          try { await purchase('team', { waiver, seats: n, teamName: name, kind: uni ? 'university' : undefined }); onDone?.() } catch (x) { setErr(x.message); setBusy(false) }
        }}>
          {!existing && <div className="field"><label htmlFor="seat-team">{k.nameLabel}</label><input id="seat-team" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder={k.namePlaceholder} required /></div>}
          {!isLive && <div className="notice">Preview checkout: no payment is taken. In the live course this button opens a secure payment page.</div>}
          <label className="waiver">
            <input type="checkbox" checked={waiver} onChange={(e) => setWaiver(e.target.checked)} />
            <span>{k.access}</span>
          </label>
          {err && <p className="error" role="alert">{err}</p>}
          <div><button className="btn btn-primary" disabled={busy || !waiver || (!existing && name.trim().length < 2)}>{busy ? 'Opening payment…' : `Pay ${euro(p.total)}${k.plusVat ? (uni ? ' plus taxes' : ' plus VAT') : ''}`}</button></div>
          <p className="small muted">{k.managerNote}</p>
        </form>
      )}
    </div>
  )
}

export function JoinTeam({ code, kind }) {
  const { user, go, refreshUser } = useApp()
  const uni = kind === 'uni' || kind === 'university'
  const side = uni ? {} : BIZ
  const [state, setState] = useState(user ? 'joining' : 'signin')
  const [msg, setMsg] = useState('')
  useEffect(() => {
    if (!user) { ss.set(JOIN_KEY, (code || '') + (uni ? '/uni' : '')); return }
    let on = true
    backend.teamAction('join', { code }).then(async (r) => {
      await refreshUser().catch(() => {})
      if (on) { setMsg(r.membership?.teamName || r.joined || ''); setState('joined') }
    }, (e) => { if (on) { setMsg(e.message); setState('error') } })
    return () => { on = false }
  }, [user?.id, code]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="wrap auth-shell">
      <div className="card auth-card fade-in stack" style={{ gap: '1rem' }}>
        <span className="eyebrow">{uni ? 'University invite' : 'Company team invite'}</span>
        {state === 'signin' && <>
          <h2>Your seat is waiting</h2>
          <p>{uni ? 'Your university' : 'Your company'} has given you a seat on <b>{course.title}</b>: seven self-paced modules, the Arena for AI role-plays, and a certificate of completion.</p>
          <p className="muted">{uni
            ? 'Create your free account or sign in, and you\'ll join your group straight away. Use your university email if you were invited by email.'
            : 'Create your free account or sign in, and you\'ll join the team straight away. Use your work email if your manager invited you by email.'}</p>
          <div className="row">
            <button className="btn btn-primary" onClick={() => go('signup', side)}>Create my account</button>
            <button className="btn" onClick={() => go('signin', side)}>Sign in</button>
          </div>
        </>}
        {state === 'joining' && <><h2>Taking your seat…</h2><span className="boot-dot" /></>}
        {state === 'joined' && <>
          <h2>You're in{msg ? `: ${msg}` : ''}</h2>
          <p>{uni
            ? 'The complete course is unlocked for you, with the Arena included. Your progress is private: your lecturer or careers office sees only which modules you have finished.'
            : 'The complete course is unlocked for you, with workplace examples throughout. Your progress is private: your team manager sees only which modules you have finished.'}</p>
          <div className="row"><button className="btn btn-primary" onClick={() => go('dashboard')}>Start learning</button></div>
        </>}
        {state === 'error' && <>
          <h2>We couldn't add you to the {uni ? 'group' : 'team'}</h2>
          <p className="error" role="alert">{msg}</p>
          <div className="row"><button className="btn" onClick={() => go('dashboard')}>Go to my dashboard</button></div>
        </>}
      </div>
    </div>
  )
}

// ---- The seat request form (Raad 2026-12-12, 2026-12-22): number of seats only, no prices and no discounts ----
// The public pages never show what a seat costs or that bigger groups pay less, so individuals see no enterprise
// prices to compare with. The price, any volume rate included, is only on the emailed private offer page.
// Ready-made course: we email a private link to the price page (#/offer/TOKEN, Offer.jsx) with the euro
// breakdown, taxes and card payment. Custom course: a short brief, then a 15-minute call (BOOKING_URL).
// The server side is api/message.js (action 'seats'). No sign-in needed.

const optional = <span className="muted" style={{ fontWeight: 400 }}>(optional)</span>
// Buttons elsewhere on the page ("Ask about a custom course") switch the form to custom.
export const CUSTOM_EVENT = 'hit:custom-course'
export const PRICE_EVENT = 'hit:request-price'
// "Request your price" buttons: the form on the ready-made course.
export function askPrice() {
  window.dispatchEvent(new Event(PRICE_EVENT))
  document.getElementById('request')?.scrollIntoView({ behavior: 'smooth' })
}
export function askCustom() {
  window.dispatchEvent(new Event(CUSTOM_EVENT))
  document.getElementById('request')?.scrollIntoView({ behavior: 'smooth' })
}

// Google Calendar booking pages show inline with ?gv=true (Google's own embed code); other tools as they are.
export function bookingEmbed(url) {
  if (!/calendar\.google\.com|calendar\.app\.google/.test(url)) return url
  return url + (url.includes('?') ? '&' : '?') + 'gv=true'
}

// The booking calendar with a "loading" note behind it until Google's page has arrived.
function BookingFrame({ url }) {
  const [ready, setReady] = useState(false)
  return (
    <div className={'booking-frame' + (ready ? ' ready' : '')}>
      {!ready && <div className="booking-loading" aria-hidden="true"><span className="boot-dot" /> Loading the calendar…</div>}
      <iframe src={bookingEmbed(url)} title="Book a 15-minute call" onLoad={() => setReady(true)} />
    </div>
  )
}

export function SeatRequest({ kind }) {
  const { user, go } = useApp()
  const uni = kind === 'university'
  const k = PICKER[uni ? 'university' : 'business']
  const people = uni ? 'students' : 'people'
  const [type, setType] = useState('standard')
  const [seats, setSeats] = useState(k.start)
  const [form, setForm] = useState(() => ({ name: user?.name || '', email: user?.email || '', org: '', role: '', country: '', brief: '', website: '' }))
  const [opened] = useState(() => Date.now())
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState(null)
  useEffect(() => {
    const on = () => { setType('custom'); setErr('') }
    const std = () => { setType('standard'); setErr('') }
    window.addEventListener(CUSTOM_EVENT, on)
    window.addEventListener(PRICE_EVENT, std)
    return () => { window.removeEventListener(CUSTOM_EVENT, on); window.removeEventListener(PRICE_EVENT, std) }
  }, [])
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  const custom = type === 'custom'
  const min = custom ? 1 : k.min
  const max = custom ? 100000 : k.max
  const n = Math.max(min, Math.min(max, Math.floor(Number(seats)) || min))
  const runsTeam = user?.managesTeam && (user.teamKind === 'university') === uni

  async function submit(e) {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      const r = await backend.requestSeats({ ...form, kind: uni ? 'university' : 'business', type, seats: n, elapsed: Date.now() - opened })
      setDone({ ...r, type, seats: n, email: form.email, org: form.org })
    } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }

  if (done) {
    return (
      <div className="card teams-buy seat-request stack" id="request" role="status">
        <span className="eyebrow">{done.type === 'custom' ? 'Custom course' : 'Your price is on its way'}</span>
        {done.type === 'custom' ? <>
          <h2>Thank you. Let's find a time to talk</h2>
          <p className="muted" style={{ margin: 0 }}>{done.booking
            ? 'The next step is a 15-minute call about your goals and expectations. After the call we send you a formal offer. We have also emailed you this link.'
            : `We will email you at ${done.email} within two working days to find a time for a 15-minute call about your goals and expectations. After the call we send you a formal offer.`}</p>
          {done.booking && <BookingFrame url={done.booking} />}
          {done.booking && <p className="small muted" style={{ margin: 0 }}>Calendar not showing? <a href={done.booking} target="_blank" rel="noopener noreferrer">Open the booking page in a new tab</a>.</p>}
        </> : <>
          <h2>Check your inbox</h2>
          <p className="muted" style={{ margin: 0 }}>We have emailed {done.email} a private link with the full price for {done.seats} {uni ? 'student seats' : 'seats'} at {done.org}, with the taxes shown. The link takes you straight to secure payment and works for {OFFER_DAYS} days. If it isn't there in a few minutes, please check your spam folder.</p>
          {done.previewLink && <div className="notice stack" style={{ gap: '.5rem' }}><span>Preview: no email is sent here. This is the link the email would contain.</span><div><button className="btn btn-sm btn-primary" onClick={() => go('offer', { token: done.previewLink })}>Open the price page</button></div></div>}
        </>}
        <div><button className="btn btn-sm btn-ghost" onClick={() => setDone(null)}>Send another request</button></div>
      </div>
    )
  }

  const typePicker = (id = 'r-type') => (
    <div className="field seat-type">
      <label htmlFor={id}>What are you looking for?</label>
      <select id={id} value={type} onChange={(e) => { setType(e.target.value); setErr('') }}>
        <option value="standard">The ready-made course (off the shelf)</option>
        <option value="custom">{uni ? 'A course made for your university (custom)' : 'A course made for your organisation (custom)'}</option>
      </select>
    </div>
  )

  // Custom course (Raad 2026-12-12): the booking calendar opens right here as soon as "custom" is chosen,
  // no extra form or page first. The booking form on Google asks for the organisation and what they have in mind.
  // The calendar is loaded in the background with the page (hidden), so it is ready the moment "custom" is
  // picked instead of showing a blank box. Without a BOOKING_URL yet, the short form below sends us the brief.
  const inline = custom && !!BOOKING_URL
  const booking = BOOKING_URL ? (
    <div className="card teams-buy seat-request stack" hidden={!inline}>
      <span className="eyebrow">{uni ? 'University pricing' : 'HIT Academy for Business pricing'}</span>
      <h2>Book a 15-minute call with us</h2>
      {typePicker('r-type-b')}
      <p className="muted" style={{ margin: 0 }}>Role-plays, examples and content built around your own situations. Pick a time below. If you like, tell us briefly what you have in mind when you book. On the call we talk through your goals and expectations, and afterwards we send you a formal offer.</p>
      <BookingFrame url={BOOKING_URL} />
      <p className="small muted" style={{ margin: 0 }}>Calendar not showing? <a href={BOOKING_URL} target="_blank" rel="noopener noreferrer">Open the booking page in a new tab</a>, or email {CONTACT}.</p>
    </div>
  ) : null

  return (
    <div id="request">
    {booking}
    <form className="card teams-buy seat-request stack" onSubmit={submit} hidden={inline}>
      <span className="eyebrow">{uni ? 'University pricing' : 'HIT Academy for Business pricing'}</span>
      <h2>{custom ? 'Tell us what you have in mind' : uni ? 'Pick your group size and request your price' : 'Pick your team size and request your price'}</h2>
      {typePicker()}
      <p className="muted" style={{ margin: 0 }}>{custom
        ? 'Role-plays, examples and content built around your own situations. Tell us briefly what you need if you like, then book a 15-minute call with us to talk it through. After the call we send you a formal offer.'
        : `One seat per ${uni ? 'student' : 'person'}. Choose the number of seats and send the short form. We email you a private link with your price, the taxes shown separately, and secure card payment.`}</p>
      {runsTeam && !custom && <p className="notice" role="note">You already run a {uni ? 'university group' : 'company team'}. Add seats from your <button type="button" className="linklike" onClick={() => go('team')}>{uni ? 'group page' : 'team page'}</button>.</p>}

      <div className="seat-row">
        <label htmlFor="seat-n" className="seat-label">{custom ? `About how many ${people}?` : k.count}</label>
        <div className="seat-input">
          <button type="button" className="btn btn-sm" aria-label="One fewer" onClick={() => setSeats(Math.max(min, n - 1))}>−</button>
          <input id="seat-n" type="number" min={min} max={max} value={seats} onChange={(e) => setSeats(e.target.value)} onBlur={() => setSeats(n)} />
          <button type="button" className="btn btn-sm" aria-label="One more" onClick={() => setSeats(n + 1)}>+</button>
        </div>
        {!custom && <input type="range" className="seat-range" min={min} max={300} value={Math.min(n, 300)} onChange={(e) => setSeats(+e.target.value)} aria-label={k.count} />}
      </div>


      {custom && <div className="field"><label htmlFor="r-brief">What do you have in mind? {optional}</label>
        <textarea id="r-brief" rows={4} value={form.brief} maxLength={3000} onChange={set('brief')} placeholder={uni ? 'For example: role-plays for a careers module, examples from your field, a live session to start' : 'For example: role-plays with your own clients and suppliers, your sales process, a live workshop to start'} /></div>}

      <div className="quote-grid">
        <div className="field"><label htmlFor="r-name">Your name</label><input id="r-name" value={form.name} maxLength={120} onChange={set('name')} autoComplete="name" required /></div>
        <div className="field"><label htmlFor="r-email">{uni ? 'University email' : 'Work email'}</label><input id="r-email" type="email" value={form.email} maxLength={200} onChange={set('email')} autoComplete="email" required />{!custom && <span className="small muted">We send your price link here.</span>}</div>
        <div className="field"><label htmlFor="r-org">{uni ? 'University or college' : 'Company or organisation'}</label><input id="r-org" value={form.org} maxLength={120} onChange={set('org')} autoComplete="organization" required placeholder={uni ? 'e.g. Goethe University Frankfurt' : 'e.g. Acme GmbH'} /><span className="small muted">The name the invoice goes to.</span></div>
        <div className="field"><label htmlFor="r-role">Your role {optional}</label><input id="r-role" value={form.role} maxLength={120} onChange={set('role')} placeholder={uni ? 'For example lecturer or careers service' : 'For example HR, L&D or team lead'} autoComplete="organization-title" /></div>
        <div className="field"><label htmlFor="r-country">Country {optional}</label><input id="r-country" value={form.country} maxLength={80} onChange={set('country')} autoComplete="country-name" /></div>
      </div>
      <div className="quote-hp" aria-hidden="true"><label htmlFor="r-web">Website</label><input id="r-web" tabIndex={-1} autoComplete="off" value={form.website} onChange={set('website')} /></div>
      {err && <p className="error" role="alert" style={{ margin: 0 }}>{err}</p>}
      <div className="row" style={{ gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : custom ? 'Continue to book a call' : 'Email me my price'} {!busy && <Icon.arrowR />}</button>
        <span className="small muted">We only use these details for your request. <TermsLink page="privacy">Privacy policy</TermsLink></span>
      </div>
      {!custom && <p className="small muted" style={{ margin: 0 }}>{uni ? 'Prices exclude taxes. Institutions in other EU countries with a VAT number pay no German VAT (reverse charge).' : 'Prices are plus VAT. Companies in other EU countries with a VAT number pay no German VAT (reverse charge).'} Access for 12 months, renewable. Card payment, bank transfer or purchase order, invoice by email. 14-day money-back guarantee.</p>}
    </form>
    </div>
  )
}

// ---- The sales page for companies -------------------------------------------------------------

export function TeamsSales() {
  const { user, go, notify, refreshUser } = useApp()
  const [demoBusy, setDemoBusy] = useState(false)
  const [trialBusy, setTrialBusy] = useState(false)
  // "Try it free": one login with Module 1 in the business edition and a sample manager page.
  const startTrial = async () => {
    if (!user) { ss.set(TRIAL_KEY, '1'); go('signup', BIZ); return }
    if (user.membership || user.managesTeam) { go('team'); return }
    if (user.account === 'individual') { notify(INDIVIDUAL_LOGIN); return }
    setTrialBusy(true)
    try { await backend.setBusinessTrial(true); await refreshUser(); go('dashboard') } catch (e) { notify(e.message) } finally { setTrialBusy(false) }
  }
  useReveal()
  return (
    <div className="teams-sales home-premium">
      <section className="corp-hero biz-hero">
        <div className="biz-backdrop" aria-hidden="true"><SkylineArt /></div>
        <div className="wrap corp-hero-grid">
          <div className="stack" style={{ gap: '1.3rem' }}>
            <span className="eyebrow uni-eyebrow"><Icon.briefcase width="16" height="16" /> HIT Academy · by Human Interactions Translated · For Business</span>
            <a className="hero-proof corp-proof" href={GOOGLE_REVIEWS} target="_blank" rel="noopener noreferrer"><span className="stars" aria-hidden="true">★★★★★</span> 5.0 · 25 Google reviews</a>
            <h1>Negotiation and conflict resolution skills <span className="corp-mark">for your whole organisation</span></h1>
            <p className="lede">Give your people a proven way to handle the conversations that cost money when they go wrong: moved deadlines, budget reviews, supplier renewals, client price talks and difficult colleagues. A company edition built around the work they actually do.</p>
            <div className="row" style={{ gap: '.8rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={askPrice}>Request your price <Icon.arrowR /></button>
              <button className="btn btn-dark" onClick={askCustom}>Ask about a custom course</button>
              {user && <button className="btn btn-outline" onClick={() => go('contact')}>Message us</button>}
            </div>
            <GuaranteeBadge text="Not happy? Within 14 days of buying seats, choose &quot;Request a refund&quot; in your account menu and get your money back, no questions asked." />
            <ul className="corp-chips">
              <li><Icon.shield width="16" height="16" /> Private by design</li>
              <li><Icon.doc width="16" height="16" /> Company invoice{TEAM_PRICES_PLUS_VAT ? ', prices plus VAT' : ''}</li>
            </ul>
          </div>
          <div className="corp-visual">
            <ArenaMock />
            <ManagerMock />
          </div>
        </div>
      </section>

      <section className="corp-band">
        <div className="wrap corp-figures">
          <div><strong>7</strong><span>modules, from behaviour to objections</span></div>
          <div><strong>~15 h</strong><span>per person, at their own pace</span></div>
          <div><strong>5</strong><span>skills scored in live AI role-plays</span></div>
          <div><strong>14 days</strong><span>money-back guarantee on every seat</span></div>
        </div>
      </section>

      <section className="section">
        <div className="wrap stack" style={{ gap: '1.5rem' }}>
          <div className="stack" style={{ gap: '.5rem', maxWidth: '62ch' }}>
            <span className="eyebrow">Why organisations choose it</span>
            <h2>Training that sticks, without taking people out of work</h2>
            <p className="muted" style={{ margin: 0 }}>The same method we teach in live workshops, in a company edition your people can fit around their calendar.</p>
          </div>
          <div className="corp-features">
            {TEAM_FEATURES.map((f) => { const I = Icon[f.icon]; return (
              <div className="corp-feature" key={f.title}><span className="corp-icon" aria-hidden="true"><I /></span><div><h4>{f.title}</h4><p className="muted small">{f.text}</p></div></div>
            ) })}
          </div>
        </div>
      </section>

      <section className="section corp-steps-section">
        <div className="wrap stack" style={{ gap: '1.5rem' }}>
          <div className="stack" style={{ gap: '.5rem' }}>
            <span className="eyebrow">How it works</span>
            <h2>Simple to set up, simple to run</h2>
          </div>
          <ol className="corp-steps">
            {TEAM_STEPS.map((st, k) => (
              <li key={st.title}><span className="corp-step-num">{k + 1}</span><h4>{st.title}</h4><p className="muted small">{st.text}</p></li>
            ))}
          </ol>
          <div><button className="btn btn-primary" onClick={askPrice}>Request your price <Icon.arrowR /></button></div>
        </div>
      </section>

      <section className="section">
        <div className="wrap corp-video">
          <div className="stack" style={{ gap: '.8rem', alignContent: 'center' }}>
            <span className="eyebrow">See the course</span>
            <h2>One minute inside the course</h2>
            <p className="muted" style={{ margin: 0 }}>Short lessons, branching role-plays, graded quizzes and the Arena, where each person negotiates live with an AI counterpart who answers back.</p>
          </div>
          <video className="promo-video" src="video/promo.mp4" poster="video/promo-poster.jpg" muted loop playsInline controls preload="metadata" aria-label="Course overview video, about one and a half minutes" />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap stack" style={{ gap: '1.5rem' }}>
          <span className="eyebrow">What our clients have to say</span>
          <ReviewCarousel />
          <a className="google-link" href={GOOGLE_REVIEWS} target="_blank" rel="noopener noreferrer">
            <span className="stars" aria-hidden="true">★★★★★</span> Read our reviews on Google <Icon.arrowR />
          </a>
          <p className="small muted review-note">Shortened excerpts from Google reviews.</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap stack" style={{ gap: '1.5rem' }}>
          <div className="stack" style={{ gap: '.5rem', maxWidth: '62ch' }}>
            <span className="eyebrow">What your people learn</span>
            <h2>Seven modules, one complete method</h2>
            <p className="muted" style={{ margin: 0 }}>{METHOD.name}: Hold. Inquire. Translate. Every module trains one part of it, with workplace examples in place of salary talks.</p>
          </div>
          <div className="corp-modules">
            {course.modules.map((m) => (
              <div className="corp-module" key={m.id}>
                <span className="corp-module-num">{String(m.number).padStart(2, '0')}</span>
                <h4>{m.title}{MODULE_LETTERS[m.id] && <span className="hit-skill-letters">{MODULE_LETTERS[m.id].lead.map((l) => <HitLetter key={l} l={l} size="s" />)}</span>}</h4>
                {pitch[m.id]?.about && <p className="muted small">{pitch[m.id].about.hook}</p>}
              </div>
            ))}
            <div className="corp-module corp-module-arena">
              <span className="corp-module-num"><Icon.chat width="18" height="18" /></span>
              <h4>The Arena: live AI role-plays</h4>
              <p className="small">Workplace scenarios such as a contract renewal with a tough procurement manager, scored on five skills.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap stack" style={{ gap: '1.5rem' }}>
          <div className="stack" style={{ gap: '.5rem', maxWidth: '62ch' }}>
            <span className="eyebrow">The Arena</span>
            <h2>Live AI role-plays, <em>scored like a coach would</em></h2>
          </div>
          <div className="card arena-card arena-detail">
            <ArenaDetail intro={'Each person steps into a real workplace negotiation, such as a contract renewal with a tough procurement manager, with an AI counterpart who has a character, hidden facts and goals of their own.'} />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="corp-cert">
            <div className="stack" style={{ gap: '.8rem', alignContent: 'center' }}>
              <span className="eyebrow">Certificate of completion</span>
              <h2>A certificate for everyone who finishes</h2>
              <p className="muted" style={{ margin: 0 }}>Each person earns it by finishing all seven modules, passing each module quiz and passing one Arena role-play at each of the three levels. It carries their name and a unique ID, and you see on your manager page who has earned it.</p>
              <ul className="corp-cert-points">
                <li><Icon.check width="18" height="18" /> 7 modules and 7 quizzes passed</li>
                <li><Icon.check width="18" height="18" /> Arena role-plays passed at Beginner, Intermediate and Advanced</li>
                <li><Icon.check width="18" height="18" /> Name and unique certificate ID</li>
              </ul>
            </div>
            <CertificateSample course={course} />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }} id="try-free">
        <div className="wrap">
          <div className="card trial-offer">
            <div className="stack" style={{ gap: '.4rem' }}>
              <span className="eyebrow">Not ready to buy?</span>
              <h2 style={{ margin: 0 }}>Try it free with one login</h2>
              <p className="muted" style={{ margin: 0 }}>See how the course works before you decide: Module 1 in full with the workplace examples your team would get, and a sample manager page with a made-up team. No card needed.</p>
            </div>
            <div><button className="btn btn-primary" disabled={trialBusy} onClick={startTrial}>{user?.businessTrial ? 'Continue my trial' : user?.membership || user?.managesTeam ? 'Open my team' : 'Try it free'} <Icon.arrowR /></button></div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap stack" style={{ gap: '.8rem' }}>
          <SeatRequest />
          <p className="small muted seminar-anchor">For comparison: a two-day open negotiation seminar at a business academy typically costs {SEMINAR_RANGE} plus VAT per person, before travel and time away from work. Questions first? Email {CONTACT}.</p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap stack" style={{ gap: '1rem' }}>
          <span className="eyebrow">Frequently Asked Questions</span>
          <div className="teams-faq">
            {TEAM_FAQ.map((q) => <details key={q.q} className="card"><summary>{q.q}</summary><p className="muted">{q.a}</p></details>)}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <TrainerCard intro="I train teams to handle high-stakes conversations in live workshops and one-to-one coaching. The company edition brings the same method to your whole team, with practice built around the conversations they have at work." />
      </section>

      {!isLive && user && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap"><div className="card teams-buy stack">
            <span className="eyebrow">Preview only</span>
            <p className="muted">Try the manager page in this preview: it sets up a 5-seat demo team with you as manager. Nothing is sent or charged.</p>
            <div><button className="btn" disabled={demoBusy} onClick={async () => {
              setDemoBusy(true)
              try { await backend.teamAction('demo', { name: 'Demo company' }); await refreshUser(); go('team') } catch (e) { notify(e.message) } finally { setDemoBusy(false) }
            }}>Try the manager page</button></div>
          </div></div>
        </section>
      )}

    </div>
  )
}

const TEAM_FEATURES = [
  { icon: 'briefcase', title: 'Workplace examples throughout', text: 'No salary talks. Your team practises moved deadlines, budget reviews, supplier renewals, client price talks and difficult colleagues.' },
  { icon: 'chat', title: 'Practice, not just theory', text: 'Branching role-plays in every module, plus the Arena: live AI role-plays with a scored report on five skills.' },
  { icon: 'shield', title: 'Private by design', text: 'People practise honestly because nobody reads their conversations. Managers see progress only.' },
  { icon: 'chart', title: 'Progress at a glance', text: 'See who has joined, modules finished, quizzes passed and certificates earned, all on one page.' },
  { icon: 'clock', title: 'About 15 hours, at their own pace', text: 'Roughly 100 minutes per module. Progress saves automatically, on a laptop at work or a phone on the train.' },
  { icon: 'users', title: 'Add seats as you grow', text: 'Start with the people who need it most and add seats any time from your manager page.' },
]

const TEAM_STEPS = [
  { title: 'Request your price', text: 'Pick the number of people and send a short form. We email you a private link with the full price and secure payment.' },
  { title: 'Invite your team', text: 'Type in work email addresses, or share one invite link on your intranet or team chat.' },
  { title: 'They learn at their own pace', text: 'Each person signs up with their work email and the company edition unlocks straight away.' },
  { title: 'Follow progress, not conversations', text: 'See modules finished, quizzes passed and certificates, and add seats as your team grows.' },
]

const TEAM_FAQ = [
  { q: 'Is there a money-back guarantee?', a: 'Yes. If you are not happy, choose "Request a refund" in your account menu within 14 days of buying seats and we refund the full price, without asking for a reason. The seats from that purchase then end.' },
  { q: 'What does the manager see?', a: 'Who has joined, how many modules and quizzes each person has finished, and who has earned a certificate. Never their HIT Mentor or Arena conversations, reflections or answers.' },
  { q: 'What happens when someone leaves?', a: 'You can remove their access on your manager page. Each seat is for one person, so once someone has joined, their seat stays used. Invites nobody has accepted yet can be withdrawn and given to someone else.' },
  { q: 'How long do seats last?', a: 'Each seat gives one person the complete course for 12 months. Before the year ends we remind you, and you can renew for another year: the new year starts the day the old one ends. Seats added during the year end on the same date. If you do not renew, the course locks, and everyone keeps their progress and certificates. Companies that need a purchase order simply send us the PO number and we invoice them.' },
  { q: 'How does the price work?', a: `You pay per seat. Choose the number of people, send the short form with your company name and we email you a private link with your price and the taxes.${TEAM_PRICES_PLUS_VAT ? ' Prices are plus VAT. Companies in other EU countries can enter their VAT number and pay no German VAT.' : ''}` },
  { q: 'Can we pay by invoice or bank transfer?', a: `Yes. Request your price, then reply to the email and we send you an invoice for bank transfer or a purchase order. For more than ${TEAM_MAX_ONLINE} people, choose a custom course and we make you an offer.` },
  { q: 'Can you make a course just for us?', a: 'Yes. Choose "A course made for your organisation" in the form, describe briefly what you need and book a 15-minute call with us. After the call we send you a formal offer.' },
  { q: 'Can I take a seat myself?', a: 'Yes. As the buyer you become the team manager, and you can use one of the seats to take the course alongside your team.' },
]

// A picture of an Arena report (example scores, same 1 to 5 scale, bands and evidence rule as the real report).
function ArenaMock() {
  const rows = [['Emotional control and empathy', 4], ['Questions and listening', 4], ['Interests and options', 3], ['Alternatives and leverage', 4], ['Handling tactics and closing', 5]]
  const score = 75
  return (
    <figure className="arena-mock" aria-label="Example of an Arena report">
      <div className="am-top">
        <div className="am-ring" style={{ '--p': score }} aria-label={`Score ${score} out of 100`}><b>{score}</b><span>/100</span></div>
        <div className="stack" style={{ gap: '.3rem' }}>
          <span className="am-kicker">Arena report · Intermediate</span>
          <strong className="am-title">Contract renewal with procurement</strong>
          <div className="am-tags"><span className="pill good">Passed</span><span className="pill orange">Good</span></div>
        </div>
      </div>
      <div className="am-skills">
        {rows.map(([n, v]) => (
          <div className="am-skill" key={n}>
            <span className="am-name">{n}</span>
            <span className="am-bar"><span style={{ width: `${v * 20}%` }} /></span>
            <span className="am-val">{v}/5</span>
          </div>
        ))}
      </div>
      <blockquote className="am-quote"><span className="am-kicker">Evidence · Questions and listening</span>"So the 12% is about this year's budget, not about our service. What would need to be true for the full contract to fit?"</blockquote>
      <p className="am-next"><Icon.target width="16" height="16" /> <span><strong>Next focus:</strong> offer a second option before you talk price.</span></p>
      <figcaption className="small muted">Example of an Arena report. Each person sees their own.</figcaption>
    </figure>
  )
}

// A picture of the manager page with made-up example people, so buyers can see what they get.
// The hero backdrop (Raad 2026-12-12: "do something similar for business" as the university campus, then "get
// creative", one recognisable picture): a single company headquarters, a glass tower with two lower wings and an
// entrance canopy, with speech bubbles flying out of it like the caps over the campus: the conversations the
// course is about. Same faint style as the campus. Drawn here, no stock images.
const BUBBLES = [[-70, 120, .75, true], [-46, 330, .6, false], [624, 100, .72, true], [612, 330, .6, false]]
const LIT_PANES = new Set(['1-3', '4-1', '6-4', '9-2', '11-0', '13-3', '15-1'])
export function SkylineArt() {
  const floors = 17, cols = 5, tx = 216, tw = 128, ttop = 96, tbase = 372
  const fh = (tbase - ttop) / floors, cw = tw / cols
  return (
    <svg className="skyline-art" viewBox="0 0 560 440" preserveAspectRatio="xMidYMax meet" focusable="false">
      <defs>
        <g id="biz-bubble">
          <path d="M-30-18h60a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10H-6l-12 12v-12h-12a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z" className="bubble-shape" />
          <circle cx="-12" cy="2" r="2.6" className="bubble-dot" /><circle cx="0" cy="2" r="2.6" className="bubble-dot" /><circle cx="12" cy="2" r="2.6" className="bubble-dot" />
        </g>
        <g id="biz-bubble-alt">
          <path d="M-30-18h60a10 10 0 0 1 10 10v20a10 10 0 0 1-10 10h-12v12l-12-12h-36a10 10 0 0 1-10-10v-20a10 10 0 0 1 10-10Z" className="bubble-shape alt" />
          <path d="M-20-3h40M-20 7h26" className="bubble-line" />
        </g>
      </defs>
      <g className="hq-building">
        <path d="M20 420H540" />
        {/* plaza steps */}
        <rect x="150" y="406" width="260" height="14" /><rect x="170" y="394" width="220" height="12" />
        {/* the tower: glass curtain wall with floors and mullions */}
        <rect x={tx} y={ttop} width={tw} height={tbase - ttop + 22} />
        {Array.from({ length: floors }, (_, f) => Array.from({ length: cols }, (_, c) => LIT_PANES.has(`${f}-${c}`)
          ? <rect key={`${f}-${c}`} className="hq-lit" x={tx + c * cw + 2} y={ttop + f * fh + 2} width={cw - 4} height={fh - 4} />
          : null))}
        {Array.from({ length: floors - 1 }, (_, f) => <path key={`f${f}`} className="hq-thin" d={`M${tx} ${ttop + (f + 1) * fh}h${tw}`} />)}
        {Array.from({ length: cols - 1 }, (_, c) => <path key={`c${c}`} className="hq-thin" d={`M${tx + (c + 1) * cw} ${ttop}V${tbase}`} />)}
        {/* crown and mast */}
        <path d={`M${tx - 6} ${ttop}h${tw + 12}M${tx + 14} ${ttop}v-16h${tw - 28}v16M${tx + tw / 2} ${ttop - 16}v-44`} />
        <circle cx={tx + tw / 2} cy={ttop - 62} r="3" className="hq-light" />
        {/* the two lower wings */}
        <rect x="120" y="250" width="96" height="144" /><rect x="344" y="250" width="96" height="144" />
        {[0, 1, 2, 3, 4].map((r) => <g key={r}>{[0, 1, 2].map((c) => <rect key={c} className="hq-win" x={132 + c * 28} y={266 + r * 24} width="16" height="12" />)}{[0, 1, 2].map((c) => <rect key={`r${c}`} className="hq-win" x={356 + c * 28} y={266 + r * 24} width="16" height="12" />)}</g>)}
        {/* entrance canopy and revolving door */}
        <path d={`M${tx - 14} 360h${tw + 28}l-8 12H${tx - 6}Z`} />
        <path d="M264 394v-18a16 16 0 0 1 32 0v18M280 376v18" />
        {/* a blank company sign over the door */}
        <rect x="250" y="342" width="60" height="10" rx="2" className="hq-sign" />
      </g>
      {BUBBLES.map(([x, y, k, alt], i) => (
        <g key={i} className="skyline-bubble">
          <use href={alt ? '#biz-bubble-alt' : '#biz-bubble'} transform={`translate(${x} ${y}) scale(${k})`} style={{ animationDelay: `${i * -1.3}s` }} />
        </g>
      ))}
    </svg>
  )
}

export function ManagerMock({ title = 'Your team', caption = 'Example of the manager page. Progress only: conversations stay private.' }) {
  const rows = [['Alex', 7, true], ['Priya', 5, false], ['Sam', 3, false], ['Jordan', 1, false]]
  return (
    <figure className="manager-mock" aria-label="Example of the manager page">
      <div className="mm-head"><strong>{title}</strong><span className="mm-stats"><span><b>4/10</b> seats used</span><span><b>1</b> finished</span></span></div>
      {rows.map(([n, done, cert]) => (
        <div className="mm-row" key={n}>
          <span className="mm-avatar" aria-hidden="true">{n[0]}</span>
          <span className="mm-name">{n}</span>
          <span className="mm-bar"><span style={{ width: `${(done / 7) * 100}%` }} /></span>
          <span className="mm-num">{done} of 7</span>
          {cert ? <span className="pill good">Certificate</span> : <span className="mm-gap" />}
        </div>
      ))}
      <figcaption className="small">{caption}</figcaption>
    </figure>
  )
}
