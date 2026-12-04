import { useEffect, useState } from 'react'
import { useApp } from '../App.jsx'
import { backend, isLive } from '../platform/backend.js'
import { course } from '../content/course.js'

// Company teams (the company edition). Server side: api/_team.js.
//   TeamPage   #/team        the manager's page (seats, invites, progress) and a member's team card
//   JoinTeam   #/join/CODE   the invite link: sign in or sign up, then take a seat
//   TeamsSales #/teams       the sales page for companies (also at …/teams)

const JOIN_KEY = 'hit.joinCode'
const ss = {
  get(k) { try { return window.sessionStorage.getItem(k) } catch { return null } },
  set(k, v) { try { window.sessionStorage.setItem(k, v) } catch { /* private mode */ } },
  del(k) { try { window.sessionStorage.removeItem(k) } catch { /* private mode */ } },
}
// The invite code kept while someone signs up or signs in from an invite link, once.
export function takeJoinCode() { const c = ss.get(JOIN_KEY); ss.del(JOIN_KEY); return c }

const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const MODULES = course.modules.length
const CONTACT = 'info@humaninteractionstranslated.com'

export function inviteLink(code) {
  return `${window.location.origin}${window.location.pathname.replace(/\/teams\/?$/, '/')}#/join/${code}`
}

// ---- The manager's page, and a member's view of their team ------------------------------------

export function TeamPage() {
  const { user, go, notify, refreshUser } = useApp()
  const [data, setData] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => { backend.team().then(setData, (e) => setErr(e.message)) }, [])

  if (err) return <div className="wrap team-page"><p className="error" role="alert">{err}</p></div>
  if (!data) return <div className="wrap team-page" aria-busy="true"><span className="boot-dot" /></div>
  if (!data.ready) return <div className="wrap team-page"><div className="card team-card"><h2>Company teams are being switched on</h2><p className="muted">Please try again soon.</p></div></div>

  const apply = (r) => { setData(r); refreshUser().catch(() => {}) }
  return (
    <div className="wrap team-page stack">
      {data.team && <ManagerView team={data.team} onChange={apply} notify={notify} go={go} />}
      {data.membership && <MemberCard membership={data.membership} manages={!!data.team} onLeft={(r) => { apply(r); notify('You have left the team.') }} />}
      {!data.team && !data.membership && (
        <div className="card team-card stack">
          <span className="eyebrow">Company team</span>
          <h2>You're not in a company team</h2>
          <p className="muted">If your company gave you a seat, open the invite link from your email, or sign in with the email address the invite was sent to ({user.email}).</p>
          <div className="row"><button className="btn" onClick={() => go('teams')}>Training for your team</button></div>
        </div>
      )}
    </div>
  )
}

function ManagerView({ team, onChange, notify, go }) {
  const [emails, setEmails] = useState('')
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState(team.name)
  const [confirmLink, setConfirmLink] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(null)
  const link = inviteLink(team.inviteCode)
  const act = async (key, action, payload, done) => {
    setBusy(key); setErr('')
    try { const r = await backend.teamAction(action, payload); onChange(r); done?.(r) } catch (e) { setErr(e.message) } finally { setBusy('') }
  }
  const joined = team.members.filter((m) => m.status === 'joined').length
  const finished = team.members.filter((m) => m.certificate || m.modulesCompleted >= MODULES).length

  return (
    <>
      <div className="team-head">
        <div className="stack" style={{ gap: '.4rem' }}>
          <span className="eyebrow">Your company team</span>
          {renaming ? (
            <form className="row" onSubmit={(e) => { e.preventDefault(); act('rename', 'rename', { name }, () => setRenaming(false)) }}>
              <input className="team-name-input" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} aria-label="Team name" autoFocus />
              <button className="btn btn-sm btn-primary" disabled={busy === 'rename'}>Save</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setRenaming(false); setName(team.name) }}>Cancel</button>
            </form>
          ) : (
            <h1>{team.name} <button className="btn btn-sm btn-ghost" onClick={() => setRenaming(true)}>Rename</button></h1>
          )}
          <p className="muted">Company edition of {course.displayName}: workplace examples and role-plays throughout.</p>
        </div>
        <div className="team-stats">
          <div><strong className="tnum">{team.used}/{team.seats}</strong><span className="small muted">seats used</span></div>
          <div><strong className="tnum">{joined}</strong><span className="small muted">joined</span></div>
          <div><strong className="tnum">{finished}</strong><span className="small muted">finished</span></div>
        </div>
      </div>

      {err && <p className="error" role="alert">{err}</p>}

      <div className="cards-2 team-tools">
        <form className="card team-card stack" onSubmit={(e) => { e.preventDefault(); act('invite', 'invite', { emails }, (r) => { setEmails(''); notify(r.invited ? `Invite sent to ${r.invited} ${r.invited === 1 ? 'person' : 'people'}.` : 'Everyone on the list already has a seat.') }) }}>
          <h3>Invite colleagues by email</h3>
          <p className="small muted">Type or paste their work email addresses, one per line or separated by commas. Each person gets an email with a link, and the course unlocks as soon as they sign up with that address. {team.free} {team.free === 1 ? 'seat is' : 'seats are'} free.</p>
          <div className="field"><label htmlFor="team-emails">Email addresses</label>
            <textarea id="team-emails" rows={4} value={emails} onChange={(e) => setEmails(e.target.value)} placeholder={'alex@yourcompany.com\nsam@yourcompany.com'} /></div>
          <div><button className="btn btn-primary" disabled={!emails.trim() || busy === 'invite' || team.free < 1}>{busy === 'invite' ? 'Sending…' : 'Send invites'}</button></div>
        </form>
        <div className="card team-card stack">
          <h3>Or share an invite link</h3>
          <p className="small muted">Anyone with this link can take a free seat, so share it only inside your company, for example on your intranet or in a team chat.</p>
          <div className="team-link"><code>{link}</code></div>
          <div className="row">
            <button className="btn btn-sm" onClick={() => navigator.clipboard?.writeText(link).then(() => notify('Invite link copied.'), () => notify('Copy the link from the box above.'))}>Copy link</button>
            {confirmLink
              ? <><span className="small">The old link will stop working.</span><button className="btn btn-sm btn-dark" disabled={busy === 'link'} onClick={() => act('link', 'newLink', {}, () => { setConfirmLink(false); notify('New invite link ready.') })}>Make a new link</button><button className="btn btn-sm btn-ghost" onClick={() => setConfirmLink(false)}>Cancel</button></>
              : <button className="btn btn-sm btn-ghost" onClick={() => setConfirmLink(true)}>Make a new link</button>}
          </div>
          <p className="small muted">Need more seats? <button type="button" className="linklike" onClick={() => go('contact')}>Message Raad</button> or email <a href={`mailto:${CONTACT}?subject=${encodeURIComponent(`More seats for ${team.name}`)}`}>{CONTACT}</a>.</p>
        </div>
      </div>

      <div className="card team-card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h3>Your team's progress</h3>
          <span className="small muted">Progress only. HIT Mentor and Arena conversations, reflections and answers stay private to each person.</span>
        </div>
        {team.members.length === 0 ? <p className="muted">Nobody yet. Invite your first colleagues above.</p> : (
          <div className="tablewrap">
            <table className="data team-table">
              <thead><tr><th>Person</th><th>Status</th><th>Modules finished</th><th>Quizzes passed</th><th>Certificate</th><th aria-label="Actions" /></tr></thead>
              <tbody>
                {team.members.map((m) => (
                  <tr key={m.id}>
                    <td><strong>{m.name || m.email}</strong>{m.name && <div className="small muted">{m.email}</div>}{m.isManager && <div className="small muted">Team manager</div>}</td>
                    <td>{!m.seated ? <span className="pill">No seat</span> : m.status === 'joined' ? <span className="pill good">Joined {day(m.joinedAt)}</span> : <span className="pill orange">Invited {day(m.invitedAt)}</span>}</td>
                    <td className="tnum">{m.status === 'joined' ? <><span className="team-bar"><span style={{ width: `${Math.round(((m.modulesCompleted || 0) / MODULES) * 100)}%` }} /></span> {m.modulesCompleted || 0} of {MODULES}</> : '–'}</td>
                    <td className="tnum">{m.status === 'joined' ? `${m.quizzesPassed || 0} of ${MODULES}` : '–'}</td>
                    <td>{m.certificate ? <span className="pill good">{day(m.certificate)}</span> : '–'}</td>
                    <td className="team-actions">
                      {m.status === 'invited' && <button className="btn btn-sm btn-ghost" disabled={busy === 'resend' + m.id} onClick={() => act('resend' + m.id, 'resend', { memberId: m.id }, () => notify(`Invite sent again to ${m.email}.`))}>Resend</button>}
                      {confirmRemove === m.id
                        ? <><button className="btn btn-sm btn-dark" disabled={busy === 'rm' + m.id} onClick={() => act('rm' + m.id, 'remove', { memberId: m.id }, () => { setConfirmRemove(null); notify('Seat freed.') })}>Free seat</button><button className="btn btn-sm btn-ghost" onClick={() => setConfirmRemove(null)}>Keep</button></>
                        : <button className="btn btn-sm btn-ghost" onClick={() => setConfirmRemove(m.id)}>Free seat</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="small muted">Freeing a seat removes that person's access to the course through your company. Their own account and progress stay theirs, and you can give the seat to someone else.</p>
      </div>
    </>
  )
}

function MemberCard({ membership, manages, onLeft }) {
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  return (
    <div className="card team-card stack">
      <span className="eyebrow">{manages ? 'Your own seat' : 'Your company team'}</span>
      <h3>You're learning with {membership.teamName}</h3>
      <p className="muted">{membership.seated
        ? 'Your seat gives you the complete course in the company edition, with the Arena included. Your team manager sees which modules you have finished and your quiz passes, never your HIT Mentor or Arena conversations or anything you write.'
        : 'Your team has more people than seats at the moment, so the course is locked for you. Please ask your team manager to add a seat.'}</p>
      {err && <p className="error" role="alert">{err}</p>}
      <div className="row">
        {sure
          ? <><span className="small">{manages ? 'This frees your own seat. You stay the team manager.' : 'You lose the course access that comes with your seat.'}</span>
            <button className="btn btn-sm btn-dark" disabled={busy} onClick={async () => { setBusy(true); setErr(''); try { onLeft(await backend.teamAction('leave')) } catch (e) { setErr(e.message) } finally { setBusy(false); setSure(false) } }}>Leave the team</button>
            <button className="btn btn-sm btn-ghost" onClick={() => setSure(false)}>Stay</button></>
          : <button className="btn btn-sm btn-ghost" onClick={() => setSure(true)}>{manages ? 'Free my own seat' : 'Leave the team'}</button>}
      </div>
    </div>
  )
}

// ---- The invite link ------------------------------------------------------------------------

export function JoinTeam({ code }) {
  const { user, go, refreshUser } = useApp()
  const [state, setState] = useState(user ? 'joining' : 'signin')
  const [msg, setMsg] = useState('')
  useEffect(() => {
    if (!user) { ss.set(JOIN_KEY, code || ''); return }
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
        <span className="eyebrow">Company team invite</span>
        {state === 'signin' && <>
          <h2>Your seat is waiting</h2>
          <p>Your company has given you a seat on <b>{course.displayName}</b>: seven self-paced modules, the Arena for AI role-plays, and a certificate of completion.</p>
          <p className="muted">Create your free account or sign in, and you'll join the team straight away. Use your work email if your manager invited you by email.</p>
          <div className="row">
            <button className="btn btn-primary" onClick={() => go('signup')}>Create my account</button>
            <button className="btn" onClick={() => go('signin')}>Sign in</button>
          </div>
        </>}
        {state === 'joining' && <><h2>Taking your seat…</h2><span className="boot-dot" /></>}
        {state === 'joined' && <>
          <h2>You're in{msg ? `: ${msg}` : ''}</h2>
          <p>The complete course is unlocked for you, with workplace examples throughout. Your progress is private: your team manager sees only which modules you have finished.</p>
          <div className="row"><button className="btn btn-primary" onClick={() => go('dashboard')}>Start learning</button></div>
        </>}
        {state === 'error' && <>
          <h2>We couldn't add you to the team</h2>
          <p className="error" role="alert">{msg}</p>
          <div className="row"><button className="btn" onClick={() => go('dashboard')}>Go to my dashboard</button></div>
        </>}
      </div>
    </div>
  )
}

// ---- The sales page for companies -------------------------------------------------------------

export function TeamsSales() {
  const { user, go, notify, refreshUser } = useApp()
  const [demoBusy, setDemoBusy] = useState(false)
  const mail = `mailto:${CONTACT}?subject=${encodeURIComponent('Team training: Negotiation & Conflict Resolution')}&body=${encodeURIComponent('Company:\nNumber of people:\nPreferred start date:\n')}`
  return (
    <div className="teams-sales">
      <section className="teams-hero">
        <div className="wrap stack">
          <span className="eyebrow">For companies</span>
          <h1>Negotiation and conflict skills for your whole team</h1>
          <p className="lede">The same self-paced course our individual learners take, in a company edition built around the conversations your people have at work: deadlines, budgets, suppliers, clients and colleagues.</p>
          <div className="row">
            <a className="btn btn-primary" href={mail}>Ask for a team quote</a>
            {user && <button className="btn btn-on-navy" onClick={() => go('contact')}>Message Raad</button>}
          </div>
        </div>
      </section>

      <div className="wrap stack teams-body">
        <div className="cards-3">
          <div className="card teams-point"><h3>Workplace examples throughout</h3><p className="muted">No salary negotiations. Your team practises moved deadlines, budget reviews, supplier renewals, client price talks and difficult colleagues.</p></div>
          <div className="card teams-point"><h3>Practice, not just theory</h3><p className="muted">Seven modules with activities and quizzes, plus the Arena: live AI role-plays with a scored report. Each person finishes with a certificate of completion.</p></div>
          <div className="card teams-point"><h3>Private by design</h3><p className="muted">As a manager you see who has joined and how far each person got. Nobody, including us, reads anyone's HIT Mentor or Arena conversations.</p></div>
        </div>

        <h2>How it works</h2>
        <ol className="teams-steps">
          <li><strong>Choose your seats.</strong> Tell us how many people and we send you an invoice. One seat per person.</li>
          <li><strong>Invite your team.</strong> You get a manager page where you type in work emails, or share one invite link.</li>
          <li><strong>They learn at their own pace.</strong> Each person signs up with their work email and the company edition unlocks straight away.</li>
          <li><strong>Follow progress, not conversations.</strong> See modules finished, quizzes passed and certificates. Free a seat when someone leaves and give it to someone new.</li>
        </ol>

        <div className="card teams-included stack">
          <h2>Every seat includes</h2>
          <ul>
            <li>All seven modules of {course.displayName}, company edition</li>
            <li>The Arena with 150 AI role-play replies (valid 12 months)</li>
            <li>Graded quizzes and a certificate of completion</li>
            <li>The members' community</li>
          </ul>
          <p className="muted">Prices depend on the number of seats. <a href={mail}>Ask for a quote</a> or email {CONTACT}.</p>
        </div>

        {!isLive && user && (
          <div className="card teams-included stack">
            <span className="eyebrow">Preview only</span>
            <p className="muted">Try the manager page in this preview: it sets up a 5-seat demo team with you as manager. Nothing is sent or charged.</p>
            <div><button className="btn" disabled={demoBusy} onClick={async () => {
              setDemoBusy(true)
              try { await backend.teamAction('demo', { name: 'Demo company' }); await refreshUser(); go('team') } catch (e) { notify(e.message) } finally { setDemoBusy(false) }
            }}>Try the manager page</button></div>
          </div>
        )}
      </div>
    </div>
  )
}
