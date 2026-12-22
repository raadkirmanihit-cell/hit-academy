import { useState } from 'react'
import { useApp } from '../App.jsx'
import { inviteLink } from './Team.jsx'

const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

// Admin board: company teams (database update 16), and a switch to look at either course edition.
export default function TeamsAdmin({ teams, act }) {
  const { editionView, setEditionView, user } = useApp()
  const [form, setForm] = useState({ name: '', managerEmail: '', extraSeats: 5, note: '', managerSeat: true, kind: 'business' })
  const [busy, setBusy] = useState(false)
  const edition = editionView || user?.edition || 'standard'
  return (
    <div className="stack" style={{ gap: '1.2rem' }}>
      <div className="card team-card stack">
        <h3>Look at the course as</h3>
        <p className="small muted">Company team members see the company edition: workplace examples instead of salary ones. Switch here or on your dashboard to check either edition. Each edition keeps its own progress. Only you see this switch.</p>
        <div className="row">
          {[['standard', 'Standard edition'], ['company', 'Company edition']].map(([id, label]) => (
            <button key={id} className={'btn btn-sm' + (edition === id ? ' btn-dark' : '')} aria-pressed={edition === id} onClick={() => setEditionView(id)}>{label}</button>
          ))}
        </div>
      </div>

      {teams === null ? (
        <div className="card team-card"><h3>Company teams are not switched on yet</h3><p className="muted">Run <code>supabase/update-16-teams.sql</code> in Supabase (SQL Editor, New query, paste, Run), then refresh this page.</p></div>
      ) : <>
        <form className="card team-card stack" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true)
          await act('team-create', form, `Team ${form.name} created.`)
          setBusy(false); setForm({ name: '', managerEmail: '', extraSeats: 5, note: '', managerSeat: true, kind: 'business' })
        }}>
          <h3>Set up a team by hand</h3>
          <p className="small muted">For a company or university that pays by invoice. The manager needs an account first (free sign-up). They then invite their colleagues or students from their own Team page.</p>
          <div className="row" role="radiogroup" aria-label="Type of team">
            {[['business', 'Company (Business login, workplace examples)'], ['university', 'University (individual login, standard course)']].map(([id, label]) => (
              <label key={id} className="row small"><input type="radio" name="t-kind" checked={form.kind === id} onChange={() => setForm({ ...form, kind: id })} /> {label}</label>
            ))}
          </div>
          {form.kind === 'university' && <p className="small muted">University teams need database update 18 (<code>supabase/update-18-university-teams.sql</code>). The lecturer or careers office needs a HIT Academy login for individuals, ideally with their university email.</p>}
          <div className="cards-2">
            <div className="field"><label htmlFor="t-name">{form.kind === 'university' ? 'University and group name' : 'Company or team name'}</label><input id="t-name" value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div className="field"><label htmlFor="t-mgr">Manager's account email</label><input id="t-mgr" type="email" value={form.managerEmail} onChange={(e) => setForm({ ...form, managerEmail: e.target.value })} required /></div>
            <div className="field"><label htmlFor="t-seats">Seats</label><input id="t-seats" type="number" min="0" max="10000" value={form.extraSeats} onChange={(e) => setForm({ ...form, extraSeats: e.target.value })} /></div>
            <div className="field"><label htmlFor="t-note">Note (only you see it)</label><input id="t-note" value={form.note} maxLength={500} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Invoice 2027-001, paid 5 Jan" /></div>
          </div>
          <label className="row small"><input type="checkbox" checked={form.managerSeat} onChange={(e) => setForm({ ...form, managerSeat: e.target.checked })} /> The manager takes one of the seats too</label>
          <div><button className="btn btn-primary" disabled={busy}>Create team</button></div>
        </form>

        {teams.length === 0 && <p className="muted">No company teams yet.</p>}
        {teams.map((t) => <TeamRow key={t.id} t={t} act={act} />)}
      </>}
    </div>
  )
}

function TeamRow({ t, act }) {
  const [seats, setSeats] = useState(t.extraSeats)
  const [from, setFrom] = useState(String(t.extraFrom || '').slice(0, 10))
  const [until, setUntil] = useState(String(t.extraUntil || '').slice(0, 10))
  const [mgr, setMgr] = useState('')
  const [note, setNote] = useState(t.note)
  const [sure, setSure] = useState(false)
  const [open, setOpen] = useState(false)
  const lic = t.licence || {}
  return (
    <div className="card team-card stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="stack" style={{ gap: '.2rem' }}>
          <h3>{t.name} {t.kind === 'university' && <span className="pill">University</span>}</h3>
          <span className="small muted">Manager: {t.manager ? `${t.manager.name || ''} <${t.manager.email}>` : 'none'} · created {day(t.createdAt)}</span>
        </div>
        <div className="team-stats">
          <div><strong className="tnum">{t.used}/{t.seats}</strong><span className="small muted">seats used</span></div>
          <div><strong className="tnum">{t.members.filter((m) => m.status === 'joined').length}</strong><span className="small muted">joined</span></div>
        </div>
      </div>
      <p className="small muted">{t.seats} seats in force{lic.endsAt ? `, licence ends ${day(lic.endsAt)}` : lic.endedAt ? `, licence ENDED ${day(lic.endedAt)}` : ''}{lic.renewal ? `, renewed: ${lic.renewal.seats} seats ${day(lic.renewal.from)} to ${day(lic.renewal.until)}` : ''}. {t.purchases?.filter((p) => p.status === 'paid').length || 0} online payments, {t.extraSeats} seats added by hand. Invite link: <code>{inviteLink(t.inviteCode, t.kind)}</code></p>
      <div className="row">
        <label className="small" htmlFor={'s' + t.id}>Seats added by hand (invoice or PO)</label>
        <input id={'s' + t.id} type="number" min="0" style={{ width: '6rem' }} value={seats} onChange={(e) => setSeats(e.target.value)} />
        <label className="small" htmlFor={'f' + t.id}>from</label>
        <input id={'f' + t.id} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <label className="small" htmlFor={'u' + t.id}>until</label>
        <input id={'u' + t.id} type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
        <button className="btn btn-sm" onClick={() => act('team-seats', { teamId: t.id, extraSeats: seats, extraFrom: from, extraUntil: until }, 'Seats saved.')}>Save seats</button>
      </div>
      <p className="small muted" style={{ margin: 0 }}>Access lasts one year. For more seats this year, set "until" to the licence end. For a renewal by invoice, set the new year's dates and the number of seats for that year.</p>
      <div className="row">
        <input type="email" placeholder="New manager's account email" value={mgr} onChange={(e) => setMgr(e.target.value)} aria-label="New manager email" />
        <button className="btn btn-sm" disabled={!mgr} onClick={() => act('team-manager', { teamId: t.id, managerEmail: mgr }, 'Manager changed.')}>Change manager</button>
        <input placeholder="Note" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
        <button className="btn btn-sm" onClick={() => act('team-note', { teamId: t.id, note }, 'Note saved.')}>Save note</button>
      </div>
      <div className="row">
        <button className="btn btn-sm btn-ghost" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'} members ({t.members.length})</button>
        {sure
          ? <><span className="small">Members lose their company seat. Payments stay recorded.</span><button className="btn btn-sm btn-dark" onClick={() => act('team-delete', { teamId: t.id }, 'Team deleted.')}>Delete team</button><button className="btn btn-sm btn-ghost" onClick={() => setSure(false)}>Keep</button></>
          : <button className="btn btn-sm btn-ghost" onClick={() => setSure(true)}>Delete team</button>}
      </div>
      {open && (
        <div className="tablewrap">
          <table className="data team-table">
            <thead><tr><th>Person</th><th>Status</th><th>Modules finished</th><th>Quizzes passed</th><th>Certificate</th></tr></thead>
            <tbody>{t.members.map((m) => (
              <tr key={m.id}>
                <td><strong>{m.name || m.email}</strong>{m.name && <div className="small muted">{m.email}</div>}</td>
                <td>{m.status === 'left' ? 'Left (seat used)' : !m.seated ? 'No seat' : m.status === 'joined' ? `Joined ${day(m.joinedAt)}` : `Invited ${day(m.invitedAt)}`}</td>
                <td className="tnum">{m.status === 'joined' ? m.modulesCompleted || 0 : '–'}</td>
                <td className="tnum">{m.status === 'joined' ? m.quizzesPassed || 0 : '–'}</td>
                <td>{m.certificate ? day(m.certificate) : '–'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </div>
  )
}
