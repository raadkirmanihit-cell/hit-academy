// PREVIEW backend: accounts, purchases and progress live in the learner's browser.
// Nothing is sent anywhere and no payment is taken. Used when the Supabase settings are absent
// (the claude.ai preview and local development).
import { quote, teamQuote, uniQuote, LAUNCH_ON, CURRENCY, BUNDLE_ID, BOOKING_URL, OFFER_DAYS } from '../content/pricing.js'
import { readJSON, writeJSON, remove } from './storage.js'
import { TERMS_VERSION } from '../content/terms.js'
import { previewForum } from './forum.preview.js'
import { checkReview, shortName, summary } from '../content/reviews.js'

const K = { session: 'hit.session', users: 'hit.users', progress: (id) => `hit.progress.${id}` }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const newId = () => 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

function stored() {
  const s = readJSON(K.session)
  if (!s) return null
  return readJSON(K.users, {})[s.email] ?? null
}
// The user with their company seat added (teams are kept in this browser, see previewTeams).
function current() {
  const u = stored()
  if (!u) return null
  previewTeams.claim(u)
  const t = previewTeams.membership(u)
  const own = (u.purchases || []).filter((p) => !p.team)
  const m = previewTeams.managed(u)
  // University teams (kind 'university') get the standard course, like individuals.
  return { ...u, purchases: t?.seated ? [...own, { productId: BUNDLE_ID, status: 'paid', team: true }] : own, membership: t, managesTeam: !!m, teamKind: m?.kind || t?.kind || null, businessTrial: !t && !m && !!u.businessTrial, edition: (t && t.kind !== 'university') || (!t && !m && u.businessTrial) ? 'company' : 'standard' }
}

// Company teams in the preview: same rules as api/_team.js, kept in this browser.
const TK = 'hit.teams'
const code = () => Array.from({ length: 10 }, () => '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(Math.random() * 31)]).join('')
// The one-year licence in the preview: a year from when the team was made (t.licenceEnds overrides it, for testing).
function previewLicence(t) {
  const start = new Date(t.createdAt)
  const end = t.licenceEnds ? new Date(t.licenceEnds) : new Date(new Date(start).setFullYear(start.getFullYear() + 1))
  const now = Date.now()
  const ended = end <= now
  const daysLeft = ended ? 0 : Math.ceil((end - now) / 864e5)
  return { startedAt: start.toISOString(), endsAt: ended ? null : end.toISOString(), daysLeft, ended, endedAt: ended ? end.toISOString() : null, renewal: null, canRenew: ended || daysLeft <= 60, seats: ended ? 0 : t.seats }
}
const previewTeams = {
  all: () => readJSON(TK, []),
  put(list) { writeJSON(TK, list) },
  managed: (u) => previewTeams.all().find((t) => t.managerEmail === u.email) || null,
  membership(u) {
    for (const t of previewTeams.all()) {
      const i = t.members.findIndex((m) => m.email === u.email && m.status === 'joined')
      if (i >= 0) { const l = previewLicence(t); return { teamId: t.id, teamName: t.name, kind: t.kind || 'business', seated: i < l.seats, joinedAt: t.members[i].joinedAt, endsAt: l.endsAt, ended: l.ended, endedAt: l.endedAt } }
    }
    return null
  },
  claim(u) {
    if (previewTeams.membership(u)) return
    const list = previewTeams.all()
    const t = list.find((x) => x.members.some((m) => m.email === u.email && m.status === 'invited'))
    if (!t) return
    t.members = t.members.map((m) => (m.email === u.email ? { ...m, status: 'joined', joinedAt: new Date().toISOString(), name: u.name } : m))
    previewTeams.put(list)
  },
  view(t) {
    const users = readJSON(K.users, {})
    const { seats, ...licence } = previewLicence(t)
    return {
      id: t.id, name: t.name, kind: t.kind || 'business', seats, used: t.members.length, free: Math.max(0, seats - t.members.length), inviteCode: t.inviteCode, createdAt: t.createdAt,
      licence, renewSeats: t.members.filter((m) => m.status !== 'left' && !m.seatEnds).length,
      members: t.members.map((m, i) => {
        const u = users[m.email]
        const prog = u ? readJSON(K.progress(u.id), null) : null
        const mods = Object.values(prog?.modules || {})
        return { ...m, name: u?.name || '', seated: i < seats, isManager: m.email === t.managerEmail, modulesCompleted: mods.filter((x) => x?.completedAt).length, quizzesPassed: mods.filter((x) => x?.quiz?.passed).length, certificate: null, lastActive: null }
      }),
    }
  },
  status(u) { const t = previewTeams.managed(u); return { ready: true, membership: previewTeams.membership(u), team: t ? previewTeams.view(t) : null } },
}
function save(user) {
  const users = readJSON(K.users, {})
  users[user.email] = user
  writeJSON(K.users, users)
  return user
}

export const previewBackend = {
  mode: 'preview',
  async init() { return current() },
  onRecovery() {},
  async signUp({ name, email, acceptTerms }) {
    await wait(250)
    email = email.trim().toLowerCase()
    if (readJSON(K.users, {})[email]) throw new Error('An account with this email already exists. Sign in instead.')
    // Preview mode never stores passwords.
    const user = save({ id: newId(), name: name.trim(), email, createdAt: new Date().toISOString(), purchases: [], ...(acceptTerms ? { termsVersion: TERMS_VERSION, termsAcceptedAt: new Date().toISOString() } : {}) })
    writeJSON(K.session, { email })
    return current()
  },
  async signIn({ email }) {
    await wait(250)
    email = email.trim().toLowerCase()
    const user = readJSON(K.users, {})[email]
    if (!user) throw new Error('No account found for this email in this browser. Create one first.')
    writeJSON(K.session, { email })
    return current()
  },
  async signOut() { remove(K.session) },
  takeAuthError() { return null },
  // The preview shows the buttons so the page can be checked, but cannot reach Google or Facebook.
  async socialProviders() { return ['google', 'facebook'] },
  async signInWithProvider(provider) {
    await wait(200)
    throw new Error(`${provider === 'google' ? 'Google' : 'Facebook'} sign-in works on the live site only. Use your email in this preview.`)
  },
  async requestPasswordReset() { await wait(400) },
  async resendConfirmation() { await wait(400) },
  async setNewPassword() { await wait(300) },
  async refreshUser() { return current() },
  // Company teams, kept in this browser. 'demo' sets up a 5-seat team with you as manager, to try the pages
  // ({ kind: 'university' } for a university team).
  async team() { await wait(120); return previewTeams.status(stored()) },
  async teamAction(action, p = {}) {
    await wait(200)
    const u = stored()
    const list = previewTeams.all()
    const fail = (m) => { throw new Error(m) }
    if (action === 'demo') {
      if (previewTeams.managed(u) || previewTeams.membership(u)) fail('You already have a team in this preview.')
      list.push({ id: 't_' + Date.now().toString(36), name: String(p.name || 'Demo company').trim(), kind: p.kind === 'university' ? 'university' : 'business', managerEmail: u.email, seats: 5, inviteCode: code(), createdAt: new Date().toISOString(), members: [{ id: Date.now(), email: u.email, status: 'joined', invitedAt: new Date().toISOString(), joinedAt: new Date().toISOString() }] })
    } else if (action === 'join') {
      const t = list.find((x) => x.inviteCode === String(p.code || '').toUpperCase()) || fail('This invite link is not valid any more. Please ask your team manager for a new one.')
      const back = t.members.find((m) => m.email === u.email && m.status === 'left')
      if (back) { back.status = 'joined' } else if (!t.members.some((m) => m.email === u.email)) {
        if (t.members.length >= t.seats) fail('All seats in this team are taken. Please ask your team manager to add seats.')
        t.members.push({ id: Date.now(), email: u.email, status: 'joined', invitedAt: new Date().toISOString(), joinedAt: new Date().toISOString() })
      }
    } else if (action === 'leave') {
      for (const t of list) for (const m of t.members) if (m.email === u.email && m.status === 'joined') m.status = 'left' // the seat stays used
    } else {
      const t = list.find((x) => x.managerEmail === u.email) || fail('Only the team manager can do this.')
      if (action === 'invite') {
        const emails = [...new Set(String(p.emails || '').split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))]
        if (!emails.length) fail('Type at least one email address.')
        const bad = emails.filter((e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
        if (bad.length) fail(`Please check ${bad.length === 1 ? 'this address' : 'these addresses'}: ${bad.join(', ')}`)
        const fresh = emails.filter((e) => !t.members.some((m) => m.email === e))
        if (t.members.length + fresh.length > t.seats) fail(`You have ${t.seats - t.members.length} free seats and tried to invite ${fresh.length} new people. Withdraw a waiting invite or add more seats.`)
        fresh.forEach((email, i) => t.members.push({ id: Date.now() + i, email, status: 'invited', invitedAt: new Date().toISOString(), joinedAt: null }))
        previewTeams.put(list)
        return { ok: true, invited: fresh.length, already: emails.length - fresh.length, ...previewTeams.status(u) }
      } else if (action === 'remove') {
        const m = t.members.find((x) => x.id === p.memberId)
        if (m?.status === 'invited') t.members = t.members.filter((x) => x !== m)
        else if (m) m.status = 'left' // the seat stays used
      }
      else if (action === 'release' || action === 'keep') {
        const m = t.members.find((x) => x.id === p.memberId)
        if (m) m.seatEnds = action === 'keep' ? null : previewLicence(t).endsAt || previewLicence(t).endedAt
      }
      else if (action === 'rename') t.name = String(p.name || '').trim() || t.name
      else if (action === 'newLink') t.inviteCode = code()
    }
    previewTeams.put(list)
    return { ok: true, ...previewTeams.status(u) }
  },
  async updateName(name, callName = '') {
    name = name.trim().replace(/\s+/g, ' ')
    if (name.length < 2) throw new Error('Enter your full name.')
    save({ ...stored(), name, callName: callName.trim().replace(/\s+/g, ' ') })
    return current()
  },
  async setBusinessTrial(on) {
    save({ ...stored(), businessTrial: !!on })
    return current()
  },
  async acceptTerms(user) {
    save({ ...stored(), termsVersion: TERMS_VERSION, termsAcceptedAt: new Date().toISOString() })
    return current()
  },
  hasAccess(user, productId) {
    return !!user?.purchases?.some((p) => p.productId === productId && p.status === 'paid')
  },
  async startCheckout(user, choice, opts = {}) {
    await wait(900)
    if (choice === 'team') {
      // Company seats in the preview: no payment, the team simply gets the seats.
      const u = stored()
      const list = previewTeams.all()
      const mine = list.find((t) => t.managerEmail === u.email)
      const uni = opts.kind === 'university'
      const q = (uni ? uniQuote : teamQuote)(opts.seats, mine ? mine.seats : 0)
      if (q.error) throw new Error(q.error)
      if (mine) mine.seats += q.seats
      else list.push({ id: 't_' + Date.now().toString(36), name: String(opts.teamName || '').trim() || 'My team', kind: uni ? 'university' : 'business', managerEmail: u.email, seats: q.seats, inviteCode: code(), createdAt: new Date().toISOString(), members: previewTeams.membership(u) ? [] : [{ id: Date.now(), email: u.email, status: 'joined', invitedAt: new Date().toISOString(), joinedAt: new Date().toISOString() }] })
      previewTeams.put(list)
      return current()
    }
    const q = quote(choice, user.purchases)
    if (q.error) throw new Error(q.error)
    const purchase = {
      id: 'demo_' + Date.now().toString(36), productId: q.productId, amount: q.cents / 100,
      currency: CURRENCY, status: 'paid', paidAt: new Date().toISOString(), mode: 'preview',
    }
    save({ ...stored(), purchases: [...(stored().purchases || []), purchase] })
    return current()
  },
  async loadProgress(userId) { return readJSON(K.progress(userId), null) },
  async saveProgress(userId, data) { writeJSON(K.progress(userId), data) },
  async resetProgress(userId) { remove(K.progress(userId)) },
  async getToken() { return null },
  async isAdmin() { return false },
  async loadModules() { return {} }, // the preview carries the whole course
  async gradeQuiz() { return null }, // marked in the browser
  async certificate() { return null },
  async verifyCertificate() { return { valid: false } },
  async listStudents() { return [] },
  async adminData() { return { students: [], payments: [], messages: [], messagesReady: true } },
  async adminAction() { await wait(300); return { ok: true } },
  async sendMessage() { await wait(500); return { ok: true } },
  // "Request a refund": the preview lists this browser's own purchases from the last 14 days.
  async refundable() {
    const u = stored()
    const since = Date.now() - 14 * 864e5
    const names = { [BUNDLE_ID]: 'The complete course', 'hit-arena': 'The Arena', 'hit-practice-topup': 'Arena token pack' }
    const asked = readJSON('hit.refundAsked', [])
    return (u?.purchases || []).filter((p) => !p.team && p.status === 'paid' && new Date(p.paidAt).getTime() > since).reverse().map((p) => ({
      id: p.id, label: names[p.productId] || (/-m(\d)$/.test(p.productId) ? `Module ${p.productId.slice(-1)}` : 'Purchase'),
      covered: p.productId !== 'hit-practice-topup', amount: Math.round(p.amount * 100), currency: p.currency, paidAt: p.paidAt,
      until: new Date(new Date(p.paidAt).getTime() + 14 * 864e5).toISOString(), requested: asked.includes(p.id),
    }))
  },
  async requestRefund({ purchaseId }) { await wait(500); writeJSON('hit.refundAsked', [...readJSON('hit.refundAsked', []), purchaseId]); return { ok: true } },
  async requestQuote() { await wait(600); return { ok: true } }, // the live site emails Raad
  // Seat requests: the live site emails a signed price link. The preview hands the link back instead.
  async requestSeats(form) {
    await wait(500)
    if (form.type === 'custom') return { ok: true, booking: BOOKING_URL }
    const data = btoa(unescape(encodeURIComponent(JSON.stringify({ kind: form.kind === 'university' ? 'university' : 'business', seats: Number(form.seats), org: form.org, name: form.name, email: form.email, country: form.country || '', issuedAt: new Date().toISOString() })))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    return { ok: true, previewLink: `${data}.preview` }
  },
  async moreSeats({ seats, renew, po }) {
    await wait(400)
    const t = previewTeams.managed(stored()) || (() => { throw new Error('Only the team manager can ask for more seats.') })()
    if (!(Number(seats) >= 1)) throw new Error('Please choose at least 1 seat.')
    void renew; void po
    return { ok: true }
  },
  async seatOffer(token) {
    await wait(200)
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(String(token).split('.')[0].replace(/-/g, '+').replace(/_/g, '/')))))
      return { offer: { ...o, expiresAt: new Date(Date.parse(o.issuedAt) + OFFER_DAYS * 864e5).toISOString() } }
    } catch { throw new Error('This link is not valid.') }
  },
  // Community forum, kept in this browser (members = anyone who bought something in the preview).
  async forum(params) { await wait(150); return previewForum.read(current(), params) },
  async forumAction(action, payload) { await wait(200); return previewForum.act(current(), action, payload) },
  // Course reviews, kept in this browser. The preview user may also approve them, to try the flow.
  async reviews({ mine, admin } = {}) {
    await wait(120)
    const all = readJSON('hit.reviews', [])
    const u = current()
    if (admin) return { ready: true, reviews: all, ...summary(all) }
    if (mine) return { ready: true, canReview: !!u?.purchases?.length, mine: all.find((r) => r.userId === u?.id) || null }
    const pub = all.filter((r) => r.status === 'published')
    return { reviews: pub, ...summary(all) }
  },
  async reviewAction(action, { rating, body, id, reason, topic } = {}) {
    await wait(200)
    const all = readJSON('hit.reviews', [])
    const u = current()
    if (action === 'submit') {
      const problem = checkReview(Number(rating), body)
      if (problem) throw new Error(problem)
      const rest = all.filter((r) => r.userId !== u.id)
      writeJSON('hit.reviews', [{ id: 'r_' + Date.now().toString(36), userId: u.id, name: shortName(u.name), rating: Number(rating), topic: topic || 'course', body: String(body || '').trim(), status: String(body || '').trim() ? 'pending' : 'published', at: new Date().toISOString(), email: u.email }, ...rest])
    } else if (action === 'publish' || action === 'reject') {
      writeJSON('hit.reviews', all.map((r) => (r.id === id ? { ...r, status: action === 'publish' ? 'published' : 'rejected', rejectReason: reason || null } : r)))
    }
    return { ok: true }
  },
  // The preview has no payments: the coach is simply open.
  async launchStatus() { return LAUNCH_ON ? { launch: true, left: 100, until: null } : { launch: false } },
  async coachPlan() { return { paid: true, subscribed: true, preview: true, left: Infinity } },
  async subscribeCoach() { await wait(300); return { alreadySubscribed: true } },
  async coachPortal() { await wait(300) },
  // The preview has no server: keep the ratings in this browser so the flow can be tried.
  async coachFeedback({ rating, reason, version }) { const k = 'hit.coach.feedback'; try { const l = JSON.parse(localStorage.getItem(k) || '[]'); l.push({ rating, reason, version, at: new Date().toISOString() }); localStorage.setItem(k, JSON.stringify(l)) } catch { /* storage blocked */ } },
}
