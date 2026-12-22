// Company teams (the company edition). Served from /api/content?team=1 to stay within Vercel's
// 12-function limit. Needs database update 16 (supabase/update-16-teams.sql).
//
// A company buys a pack of seats (or Raad sets the team up by hand for a company paying by invoice).
// The buyer becomes the team manager. Each seat is an invited email or a colleague who has joined.
// Members get the complete course in the company edition (workplace examples instead of salary ones).
// The manager sees who joined and how far each person got: never HIT Mentor or Arena chats,
// reflections or anything else they wrote (Raad's privacy rule).
//
//   GET                         -> { ready, team, membership } the signed-in user's team (joins a waiting invite)
//   POST { action: 'invite', emails }       manager: invite colleagues by email
//   POST { action: 'remove', memberId }     manager: withdraw an invite (seat free again) or end a member's access (seat stays used)
//   POST { action: 'rename', name }         manager: change the team name
//   POST { action: 'newLink' }              manager: a new invite link (the old one stops working)
//   POST { action: 'join', code }           anyone signed in: take a seat with an invite link
//   POST { action: 'leave' }                member: leave the team (frees the seat)
import { randomInt } from 'node:crypto'
import { db, requireUser, readJson, fail, sendEmail, siteUrl, notifyOwner, isAdmin } from './_lib.js'
import { course } from '../src/content/course.js'
import { TEAM_ID, UNI_KIND } from '../src/content/pricing.js'

const bad = (msg, status = 400) => Object.assign(new Error(msg), { status })
export const teamsMissing = (e) => /relation|schema cache|does not exist|column/i.test(e?.message || '')
const NOT_READY = 'Company teams are being switched on. Please try again soon.'
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const confirmed = (user) => !!(user?.email_confirmed_at || user?.confirmed_at)
const norm = (email) => String(email || '').trim().toLowerCase()

// University teams (database update 18): same seats and manager page, but the standard course and
// individual-side logins. Teams made before update 18 (no kind column) are company teams.
export const isUniversity = (team) => team?.kind === UNI_KIND
export const teamKind = (team) => (isUniversity(team) ? UNI_KIND : 'business')
// The side a team's manager and students belong to (one email, one edition).
export const teamSide = (team) => (isUniversity(team) ? 'individual' : 'business')

// Invite codes: 10 characters without look-alikes.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
export const newInviteCode = () => Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')

// ---- One-year licence (Raad 2026-12-22) ------------------------------------------------------
// Company and university seats give access for one year. After that the organisation can renew for
// another year; otherwise the course locks for its members (their progress and certificates are kept).
// Each paid pack covers valid_from to valid_until (database update 20). Packs bought before update 20
// cover one year from their payment. Seats added during the year end with the licence; a renewal starts
// the day the current year ends. Seats added by hand (extra_seats) run to teams.extra_until, else one
// year from when the team was made (or from teams.extra_from).
export const LICENCE_MONTHS = 12
export const RENEW_WINDOW_DAYS = 60 // renewal opens this many days before the end
const DAY = 864e5
export const addYear = (d) => { const x = new Date(d); x.setUTCFullYear(x.getUTCFullYear() + 1); return x }

function licenceParts(team, buys) {
  const list = (buys || []).filter((p) => p.status === 'paid' && p.seats).map((p) => {
    const from = new Date(p.valid_from || p.created_at)
    return { seats: p.seats, from, until: p.valid_until ? new Date(p.valid_until) : addYear(from) }
  })
  if (team.extra_seats) {
    const from = new Date(team.extra_from || team.created_at)
    list.push({ seats: team.extra_seats, from, until: team.extra_until ? new Date(team.extra_until) : addYear(from), byHand: true })
  }
  return list
}
const iso = (d) => (d ? d.toISOString() : null)

// The team's licence today: seats in force, the current year's start and end, a renewal already bought.
export function licenceFrom(team, buys, now = new Date()) {
  const list = licenceParts(team, buys)
  const active = list.filter((e) => e.from <= now && now < e.until)
  const later = list.filter((e) => e.from > now)
  const past = list.filter((e) => e.until <= now)
  const endsAt = active.length ? new Date(Math.max(...active.map((e) => +e.until))) : null
  const startedAt = active.length ? new Date(Math.min(...active.map((e) => +e.from))) : null
  const daysLeft = endsAt ? Math.ceil((endsAt - now) / DAY) : 0
  const renewal = later.length ? { seats: later.reduce((t, e) => t + e.seats, 0), from: iso(new Date(Math.min(...later.map((e) => +e.from)))), until: iso(new Date(Math.max(...later.map((e) => +e.until)))) } : null
  return {
    seats: active.reduce((t, e) => t + e.seats, 0),
    startedAt: iso(startedAt),
    endsAt: iso(endsAt),
    daysLeft,
    // The licence has run out (and nothing new has started yet).
    ended: !active.length && past.length > 0,
    endedAt: !active.length && past.length ? iso(new Date(Math.max(...past.map((e) => +e.until)))) : null,
    renewal,
    // Renewing opens 60 days before the end, and stays open once it has ended.
    canRenew: !!renewal || (!active.length ? past.length > 0 : daysLeft <= RENEW_WINDOW_DAYS),
  }
}

export async function licence(team, now = new Date()) {
  const { data, error } = await db().from('purchases').select('*').eq('team_id', team.id).eq('status', 'paid')
  if (error) throw error
  return licenceFrom(team, data || [], now)
}

// The team's seats in force today: bought packs (paid, not refunded) plus seats Raad added by hand.
export async function seatCount(team) {
  return (await licence(team)).seats
}

// ---- One email, one edition (Raad 2026-12-12) ----------------------------------------------------
// An account belongs to HIT Academy (individuals) or to HIT Academy for Business, never both. Each
// account's side is kept in its app_metadata.hit_account (only the server can write it). Accounts made
// before this rule get their side the first time they load, from what they already have:
//   1. a company team (manager, member, or a member who left)          -> business
//      (a university team counts as individual: its students get the standard course)
//   2. an individual purchase (course, module, Arena, tokens) or Mentor -> individual
//   3. the free Business trial switched on                              -> business
//   4. the side they signed up on (user_metadata.hit_account)           -> that side
//   5. the side they are signing in on now, else individuals
// Raad (admin) can use both sides.
export const SIDES = ['individual', 'business']
export const WRONG_SIDE = {
  // Signing in or buying on the Business side with an individual account.
  individual: 'This email is already used for a HIT Academy account for individuals. HIT Academy for Business needs its own login, so please use a different email address (for example your work email).',
  // Signing in or buying on the individual side with a business account.
  business: 'This email is used for HIT Academy for Business. A HIT Academy account for yourself needs its own login, so please use a different email address.',
}

async function guessSide(user, side) {
  const ignore = (r) => (r.error && teamsMissing(r.error) ? [] : r.data || [])
  const [managed, seats, bought, mentor] = await Promise.all([
    db().from('teams').select('*').eq('manager_id', user.id).then(ignore),
    db().from('team_members').select('team_id').eq('user_id', user.id).then(ignore),
    db().from('purchases').select('product_id').eq('user_id', user.id).neq('product_id', TEAM_ID).limit(1).then(ignore),
    db().from('coach_subscriptions').select('user_id').eq('user_id', user.id).limit(1).then(ignore),
  ])
  const seatTeams = seats.length ? await db().from('teams').select('*').in('id', seats.map((m) => m.team_id)).then(ignore) : []
  const teams = [...managed, ...seatTeams]
  if (teams.some((t) => !isUniversity(t))) return 'business'
  if (teams.length) return 'individual'
  if (bought.length || mentor.length) return 'individual'
  if (user.user_metadata?.business_trial) return 'business'
  if (SIDES.includes(user.user_metadata?.hit_account)) return user.user_metadata.hit_account
  return SIDES.includes(side) ? side : 'individual'
}

// The account's side: 'individual', 'business', or 'both' for Raad. Records it the first time.
export async function accountSide(user, { side } = {}) {
  if (!user) return null
  if (isAdmin(user)) return 'both'
  const kept = user.app_metadata?.hit_account
  if (SIDES.includes(kept)) return kept
  const found = await guessSide(user, side)
  const { error } = await db().auth.admin.updateUserById(user.id, { app_metadata: { hit_account: found } })
  if (error) console.warn('Account side not saved', error.message)
  user.app_metadata = { ...(user.app_metadata || {}), hit_account: found }
  return found
}

// Throws the clear "use a different email" message when the account is not on the side it needs.
export async function requireSide(user, needed) {
  const have = await accountSide(user)
  if (have !== 'both' && have !== needed) throw bad(WRONG_SIDE[have], 409)
}

// Members in seat order: the first `seats` of them have access (only matters if seats were refunded).
// With a licence (Raad 2026-12-22), someone who left before the current year started no longer uses a
// seat in it (left_at, database update 20). Without left_at they still count, as before.
async function membersOf(teamId, lic = null) {
  const { data, error } = await db().from('team_members').select('*').eq('team_id', teamId)
  if (error) throw error
  const start = lic?.startedAt || lic?.renewal?.from || null
  // Seat swaps only at renewal (Raad 2026-12-22): a member whose seat the manager did not carry into the
  // new year (access_until, set with 'release') keeps access to the end of the year, then frees the seat.
  return (data || [])
    .filter((m) => !(m.status === 'left' && m.left_at && start && m.left_at < start))
    .filter((m) => !(m.access_until && start && m.access_until <= start))
    .sort((a, b) => String(a.joined_at || a.invited_at).localeCompare(String(b.joined_at || b.invited_at)))
}
// Everyone, also those who left in an earlier year (for the manager's list).
async function allMembersOf(teamId) {
  const { data, error } = await db().from('team_members').select('*').eq('team_id', teamId)
  if (error) throw error
  return data || []
}
// Ends someone's access; the seat stays used for this year. Before update 20 there is no left_at column.
async function markLeft(memberId) {
  let { error } = await db().from('team_members').update({ status: 'left', left_at: new Date().toISOString() }).eq('id', memberId)
  if (error && teamsMissing(error)) ({ error } = await db().from('team_members').update({ status: 'left' }).eq('id', memberId))
  if (error) throw error
}

// The signed-in user's company seat, or null. Used by _lib.js to unlock the course and the Arena.
// Returns { team, member, seated } where seated means the course is unlocked through the team.
export async function teamSeat(userId) {
  if (!userId) return null
  const { data: m, error } = await db().from('team_members').select('*').eq('user_id', userId).eq('status', 'joined').maybeSingle()
  if (error) { if (teamsMissing(error)) return null; throw error }
  if (!m) return null
  const { data: team, error: te } = await db().from('teams').select('*').eq('id', m.team_id).maybeSingle()
  if (te) throw te
  if (!team) return null
  const lic = await licence(team)
  const members = await membersOf(team.id, lic)
  const released = m.access_until && new Date(m.access_until) <= new Date()
  const seated = !released && members.slice(0, lic.seats).some((x) => x.id === m.id)
  return { team, member: m, seated, licence: lic }
}

// The team the user manages (managers need not hold a seat themselves).
async function managedTeam(userId) {
  const { data, error } = await db().from('teams').select('*').eq('manager_id', userId).order('created_at', { ascending: false }).limit(1)
  if (error) throw error
  return data?.[0] || null
}

async function requireManager(user) {
  const team = await managedTeam(user.id)
  if (!team) throw bad('Only the team manager can do this.', 403)
  return team
}

// Progress the manager may see: counts and dates only.
async function memberProgress(userIds) {
  if (!userIds.length) return new Map()
  const [progress, quiz, certs] = await Promise.all([
    db().from('progress').select('user_id, data, updated_at').in('user_id', userIds),
    db().from('quiz_results').select('user_id, passed').in('user_id', userIds).eq('passed', true),
    db().from('certificates').select('user_id, issued_at, revoked_at').in('user_id', userIds),
  ])
  const out = new Map(userIds.map((id) => [id, { modulesCompleted: 0, quizzesPassed: 0, certificate: null, lastActive: null }]))
  for (const p of progress.data || []) {
    const o = out.get(p.user_id)
    o.modulesCompleted = Object.values(p.data?.modules || {}).filter((m) => m?.completedAt).length
    o.lastActive = p.updated_at
  }
  for (const q of quiz.error ? [] : quiz.data || []) out.get(q.user_id).quizzesPassed++
  for (const c of certs.error ? [] : certs.data || []) if (!c.revoked_at) out.get(c.user_id).certificate = c.issued_at
  return out
}

// Everything the manager page shows.
export async function teamView(team, { forAdmin = false } = {}) {
  const lic = await licence(team)
  const seats = lic.seats
  const [members, everyone] = await Promise.all([membersOf(team.id, lic), allMembersOf(team.id)])
  // People who left in an earlier licence year: listed after the others, without a seat.
  const earlier = everyone.filter((m) => !members.some((x) => x.id === m.id))
  const ids = everyone.filter((m) => m.user_id).map((m) => m.user_id)
  const [prog, profiles, buys] = await Promise.all([
    memberProgress(ids),
    ids.length ? db().from('profiles').select('id, name').in('id', ids) : { data: [] },
    db().from('purchases').select('seats, amount, currency, created_at, status').eq('team_id', team.id),
  ])
  const names = new Map((profiles.data || []).map((p) => [p.id, p.name]))
  let manager = null
  if (team.manager_id) {
    const { data } = await db().from('profiles').select('name, email').eq('id', team.manager_id).maybeSingle()
    manager = data ? { name: data.name, email: data.email } : null
  }
  return {
    id: team.id,
    name: team.name,
    kind: teamKind(team),
    seats,
    used: members.length,
    free: Math.max(0, seats - members.length),
    inviteCode: team.invite_code,
    createdAt: team.created_at,
    // The one-year licence: { startedAt, endsAt, daysLeft, ended, endedAt, renewal, canRenew }
    licence: { startedAt: lic.startedAt, endsAt: lic.endsAt, daysLeft: lic.daysLeft, ended: lic.ended, endedAt: lic.endedAt, renewal: lic.renewal, canRenew: lic.canRenew },
    // Who would need a seat in a renewal: everyone with a seat now who has not left.
    renewSeats: members.filter((m) => m.status !== 'left' && !m.access_until).length,
    manager,
    ...(forAdmin ? { extraSeats: team.extra_seats || 0, extraFrom: team.extra_from || team.created_at, extraUntil: team.extra_until || addYear(team.created_at).toISOString(), note: team.note || '', purchases: buys.data || [] } : {}),
    members: [...members, ...earlier].map((m, i) => ({
      id: m.id,
      email: m.email,
      name: m.user_id ? names.get(m.user_id) || '' : '',
      status: m.status,
      seated: i < members.length && i < seats && !(m.access_until && new Date(m.access_until) <= new Date()),
      seatEnds: m.access_until || null, // not carried into the new licence year
      invitedAt: m.invited_at,
      joinedAt: m.joined_at,
      isManager: !!m.user_id && m.user_id === team.manager_id,
      ...(m.user_id ? prog.get(m.user_id) : {}),
    })),
  }
}

// Puts a user in a team seat. Used by invite links, waiting invites and new team purchases.
export async function seatUser(team, user, { viaInvite = null } = {}) {
  const email = norm(user.email)
  const { data: other } = await db().from('team_members').select('team_id').eq('user_id', user.id).eq('status', 'joined').maybeSingle()
  if (other && other.team_id !== team.id) throw bad('You are already in another team. Leave it first from your Team page.', 409)
  if (other) return 'already'
  const lic = await licence(team)
  const members = await membersOf(team.id, lic)
  const mine = viaInvite || members.find((m) => m.email === email)
  if (!mine && lic.ended) throw bad(`This ${isUniversity(team) ? 'group\'s' : 'team\'s'} licence has ended. Please ask ${isUniversity(team) ? 'your lecturer or careers office' : 'your team manager'} to renew it.`, 409)
  if (!mine && members.length >= lic.seats) throw bad('All seats in this team are taken. Please ask your team manager to add seats.', 409)
  const now = new Date().toISOString()
  if (mine) {
    const { error } = await db().from('team_members').update({ user_id: user.id, status: 'joined', joined_at: now, email }).eq('id', mine.id)
    if (error) throw error
  } else {
    const { error } = await db().from('team_members').insert({ team_id: team.id, email, user_id: user.id, status: 'joined', invited_at: now, joined_at: now })
    if (error) throw error
  }
  return 'joined'
}

// A waiting email invite for this user (confirmed email only, so nobody can claim someone else's seat).
// Only an invite from a team on the account's own side: a company invite never seats an individual login,
// and a university invite never seats a business login (one email, one edition).
async function claimInvite(user, account) {
  if (!confirmed(user)) return
  const { data, error } = await db().from('team_members').select('*').eq('email', norm(user.email)).eq('status', 'invited').order('invited_at')
  if (error || !data?.length) return
  for (const invite of data) {
    const { data: team } = await db().from('teams').select('*').eq('id', invite.team_id).maybeSingle()
    if (!team || (account !== 'both' && teamSide(team) !== account)) continue
    await seatUser(team, user, { viaInvite: invite }).catch(() => {})
    return
  }
}

async function status(user, { side } = {}) {
  const account = await accountSide(user, { side })
  // A waiting invite never moves an account to the other side (one email, one edition).
  await claimInvite(user, account)
  const seat = await teamSeat(user.id)
  const managed = await managedTeam(user.id)
  return {
    ready: true,
    account, // 'individual', 'business' or 'both' (Raad)
    // The company edition is on for anyone with a seat in a team.
    // kind 'university': the standard course, not the company edition.
    membership: seat ? { teamId: seat.team.id, teamName: seat.team.name, kind: teamKind(seat.team), seated: seat.seated, joinedAt: seat.member.joined_at, endsAt: seat.licence.endsAt, ended: seat.licence.ended, endedAt: seat.licence.endedAt } : null,
    team: managed ? await teamView(managed) : null,
  }
}

const escHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// The university invite as an "invitation pass" (Raad 2026-12-12), the same design students see on #/universities.
// Plain tables and inline styles so it renders in Gmail, Outlook and phone mail apps; the text version stays as the fallback.
export function invitationPassHtml({ to, team, inviter, base }) {
  const year = new Date().getMonth() >= 7 ? new Date().getFullYear() : new Date().getFullYear() - 1
  const term = `${year}/${String(year + 1).slice(2)}`
  const from = inviter ? `${escHtml(inviter)} at ${escHtml(team.name)}` : escHtml(team.name)
  const join = `${base}/#/signup`
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#eef1f8;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f8;padding:28px 12px;font-family:Arial,Helvetica,sans-serif;color:#0b1a44;">
<tr><td align="center">
  <p style="margin:0 0 14px;font-size:15px;line-height:1.5;color:#33405f;max-width:520px;">Hello, ${from} has given you a place on the <b>${escHtml(course.title)}</b> course from HIT Academy. Here is your invitation pass.</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #dfe4ef;border-radius:14px;">
    <tr><td style="background:#0b1a44;border-radius:13px 13px 0 0;border-bottom:3px solid #f7861b;padding:14px 18px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td width="44" valign="middle"><img src="${base}/img/brand/logo-email.png" width="38" height="36" alt="HIT Academy" style="display:block;border:0;background:#fff;border-radius:50%;padding:2px;"></td>
        <td valign="middle" style="padding-left:10px;"><div style="font-size:17px;font-weight:bold;color:#ffffff;">Invitation pass</div><div style="font-size:12px;color:#c3cbe0;">HIT Academy · ${escHtml(team.name)}</div></td>
        <td align="right" valign="middle"><span style="display:inline-block;border:1px solid #56648a;border-radius:99px;padding:4px 9px;font-family:'Courier New',monospace;font-size:12px;color:#dfe4ef;">${term}</span></td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:18px 18px 8px;">
      <div style="font-size:19px;font-weight:bold;color:#0b1a44;margin-bottom:12px;">Your university has given you a place</div>
      <div style="font-family:'Courier New',monospace;font-size:11px;letter-spacing:1px;color:#6b7690;">STUDENT</div>
      <div style="font-size:15px;font-weight:bold;margin-bottom:8px;">${escHtml(to)}</div>
      <div style="font-family:'Courier New',monospace;font-size:11px;letter-spacing:1px;color:#6b7690;">COURSE</div>
      <div style="font-size:15px;font-weight:bold;margin-bottom:8px;">${escHtml(course.title)}</div>
      <div style="font-size:13px;line-height:1.5;color:#33405f;">Seven self-paced modules, quizzes, AI role-plays in the Arena and a certificate of completion for your CV.</div>
    </td></tr>
    <tr><td style="padding:12px 18px 18px;border-top:1px dashed #dfe4ef;">
      <a href="${join}" style="display:inline-block;background:#f7861b;color:#1a1005;text-decoration:none;font-weight:bold;font-size:15px;padding:11px 20px;border-radius:99px;">Join with this email address &rarr;</a>
    </td></tr>
  </table>
  <p style="margin:14px 0 0;font-size:12.5px;line-height:1.5;color:#6b7690;max-width:520px;">Create your account with this email address (${escHtml(to)}), or sign in with Google using it. Your progress is private: your lecturer or careers office sees only which modules you have finished, never what you write or practise.</p>
  <p style="margin:10px 0 0;font-size:12.5px;color:#6b7690;">Human Interactions Translated</p>
</td></tr></table></body></html>`
}

function inviteEmail(to, team, inviter, base) {
  if (isUniversity(team)) {
    return sendEmail(to, `Your invitation pass: ${inviter || team.name} gave you a place on the ${course.title} course`, [
      'Hello,', '',
      `${inviter ? `${inviter} at ${team.name}` : team.name} has given you a seat on the ${course.title} course from HIT Academy by Human Interactions Translated.`, '',
      'Seven self-paced modules, quizzes, AI role-plays in the Arena and a certificate of completion.', '',
      `To start, create your account with this email address (${to}), or sign in with Google using it: ${base}/#/signup`,
      'Your seat is waiting and the course unlocks as soon as you sign in.', '',
      'Your progress is private. Your lecturer or careers office sees only which modules you have finished, never what you write or practise.', '',
      'Human Interactions Translated',
    ], { html: invitationPassHtml({ to, team, inviter, base }) })
  }
  return sendEmail(to, `${inviter || 'Your manager'} invited you to the ${course.title} course`, [
    'Hello,', '',
    `${inviter || 'Your manager'} has given you a seat on the ${course.title} course from HIT Academy for Business by Human Interactions Translated, as part of the ${team.name} team.`, '',
    'Seven self-paced modules, quizzes, AI role-plays in the Arena and a certificate of completion.', '',
    `To start, create your account with this email address (${to}), or sign in with Google using it: ${base}/#/signup/business`,
    'Your seat is waiting and the course unlocks as soon as you sign in.', '',
    'Your progress is private. Your manager sees only which modules you have finished, never what you write or practise.', '',
    'Human Interactions Translated',
  ])
}

export default async function teamHandler(req, res) {
  try {
    const user = await requireUser(req)
    res.setHeader('Cache-Control', 'private, no-store')
    if (req.method === 'GET') {
      const side = new URL(req.url || '/', 'http://x').searchParams.get('side') || req.query?.side
      try { return res.status(200).json(await status(user, { side })) } catch (e) {
        if (teamsMissing(e)) return res.status(200).json({ ready: false, membership: null, team: null })
        throw e
      }
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Use GET or POST.' })
    const body = await readJson(req)
    try { return await act(req, res, user, body) } catch (e) { if (teamsMissing(e)) throw bad(NOT_READY, 503); throw e }
  } catch (e) { fail(res, e) }
}

async function act(req, res, user, body) {
  const done = async (extra = {}) => res.status(200).json({ ok: true, ...(await status(user)), ...extra })

  if (body.action === 'join') {
    const code = String(body.code || '').trim().toUpperCase()
    const { data: team } = await db().from('teams').select('*').eq('invite_code', code).maybeSingle()
    if (!team) throw bad('This invite link is not valid any more. Please ask your team manager for a new one.', 404)
    await requireSide(user, teamSide(team))
    const r = await seatUser(team, user)
    if (r === 'joined') {
      const { data: mgr } = team.manager_id ? await db().from('profiles').select('email').eq('id', team.manager_id).maybeSingle() : { data: null }
      if (mgr?.email && mgr.email !== user.email) sendEmail(mgr.email, `${user.user_metadata?.name || user.email} joined ${team.name}`, [`${user.user_metadata?.name || ''} <${user.email}> has joined your team with the invite link.`, '', 'Human Interactions Translated']).catch(() => {})
    }
    return done({ joined: team.name })
  }

  if (body.action === 'leave') {
    const seat = await teamSeat(user.id)
    if (!seat) throw bad('You are not in a team.')
    // No reuse (Raad, 5 Dec 2026): once someone has joined, their seat stays used even after they leave.
    await markLeft(seat.member.id)
    return done()
  }

  const team = await requireManager(user)

  if (body.action === 'invite') {
    const list = [...new Set((Array.isArray(body.emails) ? body.emails : String(body.emails || '').split(/[\s,;]+/)).map(norm).filter(Boolean))]
    const wrong = list.filter((e) => !EMAIL.test(e))
    if (!list.length) throw bad('Type at least one email address.')
    if (wrong.length) throw bad(`Please check ${wrong.length === 1 ? 'this address' : 'these addresses'}: ${wrong.join(', ')}`)
    if (list.length > 200) throw bad('Please invite at most 200 people at a time.')
    const lic = await licence(team)
    if (lic.ended) throw bad('Your licence has ended. Renew it to invite people again.')
    const members = await membersOf(team.id, lic)
    const fresh = list.filter((e) => !members.some((m) => m.email === e))
    const seats = lic.seats
    if (members.length + fresh.length > seats) {
      throw bad(`You have ${Math.max(0, seats - members.length)} free ${seats - members.length === 1 ? 'seat' : 'seats'} and tried to invite ${fresh.length} new ${fresh.length === 1 ? 'person' : 'people'}. Withdraw a waiting invite or add more seats.`)
    }
    if (fresh.length) {
      const { error } = await db().from('team_members').insert(fresh.map((email) => ({ team_id: team.id, email, status: 'invited' })))
      if (error) throw error
      const base = siteUrl(req)
      const inviter = user.user_metadata?.name || ''
      await Promise.all(fresh.map((e) => inviteEmail(e, team, inviter, base)))
    }
    return done({ invited: fresh.length, already: list.length - fresh.length })
  }

  if (body.action === 'remove') {
    const { data: m } = await db().from('team_members').select('*').eq('id', Number(body.memberId)).eq('team_id', team.id).maybeSingle()
    if (!m) throw bad('That person is not in your team.', 404)
    if (m.status === 'left') throw bad('That person no longer has access.')
    // A waiting invite can be withdrawn and its seat used for someone else. Once someone has joined,
    // the seat is used for good (Raad, 5 Dec 2026): removing them ends their access, not the seat.
    if (m.status === 'invited') {
      const { error } = await db().from('team_members').delete().eq('id', m.id)
      if (error) throw error
    } else await markLeft(m.id)
    return done({ removed: m.status })
  }

  // Seat swaps (Raad 2026-12-22): only at renewal, never during the year, so one paid seat does not
  // train several people. From when renewal opens, the manager can choose not to carry someone's seat
  // into the new year: they keep access until the current year ends, then the seat is free for someone
  // new. Their account, progress and certificate stay theirs. 'keep' undoes it.
  if (body.action === 'release' || body.action === 'keep') {
    const { data: m } = await db().from('team_members').select('*').eq('id', Number(body.memberId)).eq('team_id', team.id).maybeSingle()
    if (!m || m.status === 'left') throw bad('That person is not in your team.', 404)
    const lic = await licence(team)
    if (body.action === 'release' && !lic.canRenew) throw bad('You can move seats to new people at renewal, from 60 days before your licence ends.')
    const until = body.action === 'keep' ? null : (lic.endsAt || lic.endedAt || new Date().toISOString())
    const { error } = await db().from('team_members').update({ access_until: until }).eq('id', m.id)
    if (error && teamsMissing(error)) throw bad('Seat swaps need database update 20 first. Please ask us to switch them on.', 503)
    if (error) throw error
    return done()
  }

  if (body.action === 'resend') {
    const { data: m } = await db().from('team_members').select('*').eq('id', Number(body.memberId)).eq('team_id', team.id).eq('status', 'invited').maybeSingle()
    if (!m) throw bad('That invite was not found.', 404)
    await inviteEmail(m.email, team, user.user_metadata?.name || '', siteUrl(req))
    return done()
  }

  if (body.action === 'rename') {
    const name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 80)
    if (name.length < 2) throw bad('Type the team name.')
    const { error } = await db().from('teams').update({ name }).eq('id', team.id)
    if (error) throw error
    return done()
  }

  if (body.action === 'newLink') {
    const { error } = await db().from('teams').update({ invite_code: newInviteCode() }).eq('id', team.id)
    if (error) throw error
    return done()
  }

  throw bad('Unknown action.')
}

// ---- Purchases (called from the Stripe webhook) ----------------------------------------------

// A paid team pack (company or university): creates the team on its first purchase (the buyer becomes its manager and takes
// a seat), or adds seats to the buyer's team. Records the payment with the team and the seats.
export async function teamPurchased({ userId, teamId, teamName, kind, seats, row, extra, renew = false }) {
  let team = null
  if (teamId) team = (await db().from('teams').select('*').eq('id', teamId).maybeSingle()).data
  // Stripe can send the same event twice: if this payment is already recorded, use its team.
  if (!team) {
    const { data: prev } = await db().from('purchases').select('team_id').eq('stripe_session_id', row.stripe_session_id).maybeSingle()
    if (prev?.team_id) team = (await db().from('teams').select('*').eq('id', prev.team_id).maybeSingle()).data
  }
  let created = false
  if (!team) {
    const fresh = { name: String(teamName || 'My team').slice(0, 80), manager_id: userId, invite_code: newInviteCode() }
    if (kind === UNI_KIND) fresh.kind = UNI_KIND // a university group (database update 18)
    const { data, error } = await db().from('teams').insert(fresh).select().single()
    if (error) throw error
    team = data; created = true
  }
  // The licence year this pack belongs to (Raad 2026-12-22). A first pack starts a year today. Seats added
  // during the year end with it. A renewal starts when the current year ends (today if it already has).
  const now = new Date()
  const { data: others } = await db().from('purchases').select('*').eq('team_id', team.id).eq('status', 'paid').neq('stripe_session_id', row.stripe_session_id)
  const lic = licenceFrom(team, others || [], now)
  let from = now, until
  if (renew || lic.ended) {
    if (lic.renewal) { from = new Date(lic.renewal.from); until = new Date(lic.renewal.until) }
    else { from = lic.endsAt ? new Date(lic.endsAt) : now; until = addYear(from) }
  } else until = lic.endsAt ? new Date(lic.endsAt) : addYear(now)
  const pack = { ...row, ...extra, product_id: TEAM_ID, team_id: team.id, seats }
  let { error } = await db().from('purchases').upsert({ ...pack, valid_from: from.toISOString(), valid_until: until.toISOString() }, { onConflict: 'stripe_session_id' })
  // Before database update 20: no valid_from/valid_until columns, the pack covers a year from payment.
  if (error && teamsMissing(error)) ({ error } = await db().from('purchases').upsert(pack, { onConflict: 'stripe_session_id' }))
  if (error) throw error
  if (created && userId) {
    const { data: { user } } = await db().auth.admin.getUserById(userId)
    if (user) await seatUser(team, user).catch((e) => console.warn('Manager not seated', e.message))
  }
  await notifyOwner(`New ${isUniversity(team) ? 'university' : 'team'} ${renew ? 'renewal' : 'purchase'}: ${team.name} (+${seats} seats)`, [`${team.name} bought ${seats} seats, valid ${from.toISOString().slice(0, 10)} to ${until.toISOString().slice(0, 10)}.`, `Amount: ${(row.amount / 100).toFixed(2)} ${String(row.currency).toUpperCase()}`, `Stripe session: ${row.stripe_session_id}`])
  return team
}

// ---- Licence reminders (daily Vercel cron, vercel.json) ---------------------------------------
// Emails each manager 60 and 14 days before the licence ends, and on the day it ends, unless a renewal is
// already bought. Each reminder goes on one exact day, so no record of sent reminders is needed.
// Vercel sends CRON_SECRET (set it in Vercel's environment variables) so nobody else can trigger it.
const REMIND_AT = [60, 14]
export async function licenceReminders(req, res) {
  try {
    const secret = process.env.CRON_SECRET
    if (!secret || req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'Not allowed.' })
    const { data: teams, error } = await db().from('teams').select('*')
    if (error) throw error
    const base = siteUrl(req)
    const longDay = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' })
    let sent = 0
    for (const team of teams || []) {
      const lic = await licence(team)
      if (lic.renewal || !team.manager_id) continue
      const endedToday = lic.ended && lic.endedAt && Date.now() - new Date(lic.endedAt) < DAY
      if (!endedToday && !(lic.endsAt && REMIND_AT.includes(lic.daysLeft))) continue
      const { data: mgr } = await db().from('profiles').select('name, email').eq('id', team.manager_id).maybeSingle()
      if (!mgr?.email) continue
      const uni = isUniversity(team)
      const who = uni ? 'your students' : 'your team'
      const page = `${base}/#/team`
      const lines = endedToday
        ? [`Dear ${mgr.name || 'team manager'},`, '', `The one-year licence for ${team.name} ended on ${longDay(lic.endedAt)}, so the course is now locked for ${who}. Everyone's progress and certificates are kept.`, '',
          `To unlock it again for another 12 months, ask for your renewal price on your ${uni ? 'group' : 'team'} page: ${page}`, 'Paying by purchase order? Reply to this email with your PO number.', '', 'Kind regards,', 'Human Interactions Translated']
        : [`Dear ${mgr.name || 'team manager'},`, '', `The licence for ${team.name} ends on ${longDay(lic.endsAt)}, in ${lic.daysLeft} days. After that the course locks for ${who}, and their progress and certificates are kept.`, '',
          `To keep access for another 12 months, ask for your renewal price on your ${uni ? 'group' : 'team'} page: ${page}`, 'The new year starts the day the current one ends, so no days are lost. Paying by purchase order? Reply to this email with your PO number.', '', 'Kind regards,', 'Human Interactions Translated']
      await sendEmail(mgr.email, endedToday ? `Your licence for ${team.name} has ended` : `Your licence for ${team.name} ends on ${longDay(lic.endsAt)}`, lines, { replyTo: 'info@humaninteractionstranslated.com' }).catch(() => {})
      sent++
    }
    if (sent) await notifyOwner(`Licence reminders sent: ${sent}`, [`${sent} team ${sent === 1 ? 'manager was' : 'managers were'} reminded about their licence ending today or soon.`]).catch(() => {})
    res.status(200).json({ ok: true, sent })
  } catch (e) { fail(res, e) }
}
