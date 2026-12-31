// LIVE backend: Supabase for accounts and progress, Stripe (through /api/checkout) for payment.
import { createClient } from '@supabase/supabase-js'
import { TERMS_VERSION } from '../content/terms.js'
import { BUNDLE_ID, TEAM_ID } from '../content/pricing.js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
let sb
let recovering = false // set when the student arrives from a "reset your password" email
const recoveryListeners = new Set()
// Sign-in with Google or Facebook leaves the site and comes back; these notes survive the trip.
const OAUTH_KEY = 'hit.oauth' // a social sign-in is under way
const OAUTH_TERMS_KEY = 'hit.oauthTerms' // the Terms box was ticked on the sign-up page before leaving
const OAUTH_SIDE_KEY = 'hit.oauthSide' // HIT Academy or HIT Academy for Business, chosen on the sign-in page
const SOCIAL = ['google', 'facebook']
let socialError = null // message to show after a failed or cancelled social sign-in
const ss = {
  get(k) { try { return window.sessionStorage.getItem(k) } catch { return null } },
  set(k, v) { try { window.sessionStorage.setItem(k, v) } catch { /* private mode */ } },
  del(k) { try { window.sessionStorage.removeItem(k) } catch { /* private mode */ } },
}
function client() {
  if (!sb) {
    sb = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
    sb.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') { recovering = true; recoveryListeners.forEach((cb) => cb()) }
    })
  }
  return sb
}

const friendly = (error) => {
  const m = error?.message || ''
  if (/invalid login credentials/i.test(m)) return 'That email and password don\'t match. Try again, or reset your password.'
  if (/email not confirmed/i.test(m)) return 'Please confirm your email first: open the link we sent you, then sign in.'
  if (/already registered|already exists/i.test(m)) return 'An account with this email already exists. Sign in instead.'
  if (/rate limit|too many/i.test(m)) return 'Too many attempts. Please wait a minute and try again.'
  if (/provider is not enabled|unsupported provider/i.test(m)) return 'This sign-in option is not available yet. Please use your email instead.'
  if (/email.*(external provider|missing)|getting user email/i.test(m)) return 'We could not get your email address from that account. Please allow access to your email, or sign up with your email instead.'
  if (/password/i.test(m) && /weak|short|least/i.test(m)) return 'Please choose a stronger password (at least 8 characters).'
  return m || 'Something went wrong. Please try again.'
}

// Saved progress (the 'progress' table), or null when there is none yet.
async function readProgress(userId) {
  const { data } = await client().from('progress').select('data').eq('user_id', userId).maybeSingle()
  return data?.data && Object.keys(data.data).length ? data.data : null
}
let progressAhead = null // { id, at, p }: the progress read started by init()

// The scholarship challenge page (#/challenge/<token>) talks to the role-play and voice services with its
// emailed link instead of a login, while that page is open (see api/_challenge.js).
let challengeAuth = null
async function token() {
  const { data } = await client().auth.getSession()
  return data.session?.access_token || null
}

async function api(path, body) {
  const t = await token()
  const r = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { status: r.status })
  return data
}

// The app's user object: { id, name, email, purchases: [{ productId, status }] }
// side: the side they are signing in on ('individual' or 'business'), for accounts not yet sorted.
async function loadUser(authUser, side) {
  if (!authUser) return null
  const sbc = client()
  const [{ data: profile }, { data: purchases }, team] = await Promise.all([
    sbc.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
    sbc.from('purchases').select('product_id, status, amount, currency, created_at').eq('user_id', authUser.id),
    api('/api/content?team=1' + (side ? `&side=${encodeURIComponent(side)}` : '')).catch(() => null), // company teams (database update 16)
  ])
  // One email, one edition (Raad 2026-12-12): 'individual', 'business', or 'both' for Raad.
  const account = team?.account || authUser.app_metadata?.hit_account || null
  const business = account === 'business' || (!account && !!authUser.user_metadata?.business_trial)
  const own = (purchases || []).filter((p) => p.product_id !== TEAM_ID)
    .map((p) => ({ productId: p.product_id, status: p.status, amount: p.amount, currency: p.currency, paidAt: p.created_at }))
  return {
    id: authUser.id,
    email: authUser.email,
    name: profile?.name || authUser.user_metadata?.name || '',
    callName: authUser.user_metadata?.call_name || '', // "what should we call you?" (optional)
    createdAt: profile?.created_at || authUser.created_at,
    // Terms acceptance: from the database (update 3), else from the sign-up details.
    termsVersion: profile?.terms_version || authUser.user_metadata?.terms_version || null,
    termsAcceptedAt: profile?.terms_accepted_at || authUser.user_metadata?.terms_accepted_at || null,
    // A seat in a company team unlocks the complete course, in the company edition.
    purchases: team?.membership?.seated ? [...own, { productId: BUNDLE_ID, status: 'paid', team: true }] : own,
    membership: team?.membership || null, // { teamId, teamName, kind, seated, joinedAt }
    managesTeam: !!team?.team,
    teamKind: team?.team?.kind || team?.membership?.kind || null, // 'business' or 'university' (database update 18)
    account,
    // Business trial (Raad 2026-12-09): a business login without a team shows the free module in the
    // business edition plus a sample manager page. Only changes which examples are shown, never access.
    businessTrial: !team?.membership && !team?.team && business,
    // University seats (database update 18) get the standard course, like individuals.
    edition: (team?.membership && team.membership.kind !== 'university') || (!team?.membership && !team?.team && business) ? 'company' : 'standard',
  }
}

// Signs out and refuses when the account belongs to the other side (one email, one edition).
async function checkSide(user, side) {
  if (!user || !side || !user.account || user.account === 'both' || user.account === side) return user
  await client().auth.signOut().catch(() => {})
  throw new Error(user.account === 'business'
    ? 'This email is used for HIT Academy for Business. Choose "HIT Academy for Business" above to sign in, or use a different email address for a HIT Academy account of your own.'
    : 'This email is already used for a HIT Academy account. HIT Academy for Business needs its own login: choose "HIT Academy for Individuals" above to sign in, or use a different email address (for example your work email).')
}

export const liveBackend = {
  mode: 'live',
  async init() {
    const sbc = client()
    // A cancelled or failed Google/Facebook sign-in comes back with ?error=… or #error=….
    const back = new URLSearchParams(window.location.search + '&' + window.location.hash.replace(/^#/, ''))
    const socialTrip = !!ss.get(OAUTH_KEY)
    if (socialTrip && back.get('error')) {
      socialError = back.get('error') === 'access_denied' && !/email/i.test(back.get('error_description') || '')
        ? 'Sign-in was cancelled. You can try again or use your email instead.'
        : friendly({ message: back.get('error_description') || back.get('error') })
    }
    // Wait for the client to read a login from an email link or a social sign-in (?code=… or #access_token=…).
    await sbc.auth.initialize?.()
    const { data } = await sbc.auth.getSession()
    let authUser = data.session?.user
    if (socialTrip) {
      const tickedTerms = ss.get(OAUTH_TERMS_KEY)
      const side = ss.get(OAUTH_SIDE_KEY) || 'individual'
      ss.del(OAUTH_KEY); ss.del(OAUTH_TERMS_KEY); ss.del(OAUTH_SIDE_KEY)
      if (authUser) {
        // They ticked the Terms box on the sign-up page before going to Google/Facebook: record it now.
        let profile = await loadUser(authUser, side)
        try { await checkSide(profile, side) } catch (e) { socialError = e.message; return null }
        if (tickedTerms === TERMS_VERSION && profile.termsVersion !== TERMS_VERSION) {
          await this.acceptTerms().catch(() => {})
          authUser = (await sbc.auth.getUser()).data.user || authUser
        }
        api('/api/message', { action: 'signup' }).catch(() => {}) // tells Raad about brand-new accounts only
      }
    }
    // Start reading their saved progress now, alongside their account details, instead of afterwards.
    if (authUser) progressAhead = { id: authUser.id, at: Date.now(), p: readProgress(authUser.id).catch(() => undefined) }
    return loadUser(authUser)
  },
  // The error from a social sign-in that just came back, once.
  takeAuthError() { const e = socialError; socialError = null; return e },
  // Which social sign-in buttons to show: only the providers switched on in Supabase.
  async socialProviders() {
    try {
      const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
      const s = await r.json()
      return SOCIAL.filter((p) => s?.external?.[p])
    } catch { return [] }
  },
  // Leaves for Google or Facebook; they send the student back to this site, signed in.
  async signInWithProvider(provider, { acceptTerms, side = 'individual' } = {}) {
    if (!SOCIAL.includes(provider)) throw new Error('Unknown sign-in option.')
    ss.set(OAUTH_KEY, provider)
    ss.set(OAUTH_SIDE_KEY, side)
    if (acceptTerms) ss.set(OAUTH_TERMS_KEY, TERMS_VERSION); else ss.del(OAUTH_TERMS_KEY)
    const { error } = await client().auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin, ...(provider === 'facebook' ? { scopes: 'email' } : {}) },
    })
    if (error) { ss.del(OAUTH_KEY); ss.del(OAUTH_TERMS_KEY); throw new Error(friendly(error)) }
    return new Promise(() => {}) // the page is leaving
  },
  // Calls back when a student arrives from a "reset your password" email.
  onRecovery(cb) {
    client()
    if (recovering) setTimeout(cb)
    recoveryListeners.add(cb)
    return () => recoveryListeners.delete(cb)
  },
  async signUp({ name, email, password, acceptTerms, side = 'individual' }) {
    // The database stores the acceptance with its own clock when the account is created.
    const terms = acceptTerms ? { terms_version: TERMS_VERSION, terms_accepted_at: new Date().toISOString() } : {}
    // hit_account: the side they signed up on; the server records it for good on first load.
    const { data, error } = await client().auth.signUp({
      email: email.trim().toLowerCase(), password,
      options: { data: { name: name.trim(), hit_account: side, ...terms }, emailRedirectTo: window.location.origin },
    })
    if (error) throw new Error(friendly(error))
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) throw new Error('An account with this email already exists. Sign in instead.')
    if (!data.session) throw Object.assign(new Error('confirm'), { code: 'confirm_email' })
    api('/api/message', { action: 'signup' }).catch(() => {})
    return checkSide(await loadUser(data.user, side), side)
  },
  async signIn({ email, password, side = 'individual' }) {
    const { data, error } = await client().auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
    if (error) throw Object.assign(new Error(friendly(error)), /email not confirmed/i.test(error.message || '') ? { code: 'email_not_confirmed' } : {})
    const user = await checkSide(await loadUser(data.user, side), side)
    api('/api/message', { action: 'signup' }).catch(() => {}) // first sign-in after confirming the email
    return user
  },
  async signOut() { await client().auth.signOut() },
  async requestPasswordReset(email) {
    const { error } = await client().auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: window.location.origin })
    if (error) throw new Error(friendly(error))
  },
  // Sends the "confirm your email" link again, for students who cannot find the first one.
  async resendConfirmation(email) {
    const { error } = await client().auth.resend({
      type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: window.location.origin },
    })
    if (error) throw new Error(friendly(error))
  },
  async setNewPassword(password) {
    const { error } = await client().auth.updateUser({ password })
    if (error) throw new Error(friendly(error))
  },
  // Records that a signed-in student accepted the current Terms (for accounts made before them).
  async acceptTerms() {
    const sbc = client()
    const { error } = await sbc.rpc('accept_terms', { p_version: TERMS_VERSION })
    // Before database update 3 is run, keep the record on the account itself.
    const { error: e2 } = await sbc.auth.updateUser({ data: { terms_version: TERMS_VERSION, terms_accepted_at: new Date().toISOString() } })
    if (error && e2) throw new Error(friendly(e2))
    return this.refreshUser()
  },
  // name: full name for the certificate. callName: what greetings call them (blank = first word of name).
  async updateName(name, callName = '') {
    name = name.trim().replace(/\s+/g, ' ')
    callName = callName.trim().replace(/\s+/g, ' ')
    if (name.length < 2) throw new Error('Enter your full name.')
    const sbc = client()
    const { data: { user } } = await sbc.auth.getUser()
    const { error } = await sbc.from('profiles').update({ name }).eq('id', user.id)
    const { error: e2 } = await sbc.auth.updateUser({ data: { name, call_name: callName } })
    if (error && e2) throw new Error(friendly(error))
    return this.refreshUser()
  },
  async setBusinessTrial(on) {
    const { error } = await client().auth.updateUser({ data: { business_trial: !!on } })
    if (error) throw new Error(friendly(error))
    return this.refreshUser()
  },
  async refreshUser() {
    const { data } = await client().auth.getUser()
    return loadUser(data.user)
  },
  hasAccess(user, productId) {
    return !!user?.purchases?.some((p) => p.productId === productId && p.status === 'paid')
  },
  // Sends the student to Stripe's payment page. They come back to /?checkout=success.
  // choice: 'bundle' (all 7 modules) or a module id like 'm3'.
  // choice 'team': { seats, teamName } for company seats (new team, or more seats for the manager's team).
  async startCheckout(user, choice, { waiver, seats, teamName, kind, scholarship } = {}) {
    const r = await api('/api/checkout', { waiver: !!waiver, choice, ...(choice === 'team' ? { seats, teamName, kind } : {}), ...(scholarship ? { scholarship } : {}) })
    window.location.assign(r.url)
    return new Promise(() => {}) // the page is leaving
  },
  async loadProgress(userId) {
    // The read started at start-up (init), when it is for this student and still fresh.
    const ahead = progressAhead
    progressAhead = null
    if (ahead && ahead.id === userId && Date.now() - ahead.at < 20000) {
      const got = await ahead.p
      if (got !== undefined) return got
    }
    return readProgress(userId)
  },
  async saveProgress(userId, data) {
    const { error } = await client().from('progress').upsert({ user_id: userId, data, updated_at: new Date().toISOString() })
    if (error) throw error
  },
  async resetProgress(userId) {
    await client().from('progress').upsert({ user_id: userId, data: {}, updated_at: new Date().toISOString() })
  },
  getToken: () => (challengeAuth ? Promise.resolve('ch.' + challengeAuth) : token()),
  setChallengeAuth(t) { challengeAuth = t || null },
  // AI coach chats and profile (database update 11). Errors (e.g. update not run yet) go to the caller,
  // which then keeps them in the browser instead (src/coach/store.js).
  async coachChats(userId) {
    const { data, error } = await client().from('coach_chats').select('id, title, kind, parent_id, messages, prep, created_at, updated_at').eq('user_id', userId).order('updated_at', { ascending: false }).limit(100)
    if (error) throw error
    return (data || []).map((c) => ({ id: c.id, title: c.title, kind: c.kind, parentId: c.parent_id, messages: c.messages || [], prep: c.prep || null, createdAt: c.created_at, updatedAt: c.updated_at }))
  },
  async saveCoachChat(userId, c) {
    const { error } = await client().from('coach_chats').upsert({ id: c.id, user_id: userId, title: c.title, kind: c.kind || 'coach', parent_id: c.parentId || null, messages: c.messages, prep: c.prep || null, created_at: c.createdAt, updated_at: c.updatedAt })
    if (error) throw error
  },
  async deleteCoachChat(userId, id) {
    const { error } = await client().from('coach_chats').delete().eq('user_id', userId).eq('id', id)
    if (error) throw error
  },
  async coachProfile(userId) {
    const { data, error } = await client().from('coach_profiles').select('data').eq('user_id', userId).maybeSingle()
    if (error) throw error
    return data?.data || null
  },
  async saveCoachProfile(userId, data) {
    const { error } = await client().from('coach_profiles').upsert({ user_id: userId, data, updated_at: new Date().toISOString() })
    if (error) throw error
  },
  // A thumbs up or down on a coach plan (anonymous analysis on the server, src/coach/feedback.js).
  async coachFeedback(payload) { return api('/api/coach', { action: 'feedback', ...payload }) },
  async isAdmin() { return !!(await api('/api/admin-students?check=1')).admin },
  // The full lessons of owned modules (the website itself carries only Module 1 and an outline of the others).
  // edition: 'company' or 'standard' lets Raad (admin) look at either edition; others get their own.
  async loadModules(ids, edition) { return (await api('/api/content?modules=' + ids.map(encodeURIComponent).join(',') + (edition ? `&edition=${edition}` : ''))).modules || {} },
  // Company teams: the user's team and seat, and the manager's actions (api/_team.js).
  async team() { return api('/api/content?team=1') },
  async teamAction(action, payload = {}) { return api('/api/content?team=1', { action, ...payload }) },
  // The graded quiz. The website has no answers: the server checks each pick and sends back that
  // question's result and explanations, plus the signed attempt to send with the next check.
  async checkAnswer({ module, questionId, pick, attempt }) {
    return api('/api/content', { action: 'check', moduleId: module.id, questionId, pick, attempt: attempt || undefined, edition: module.edition || undefined, lang: module.lang === 'de' ? 'de' : undefined })
  },
  // Marked and recorded by the server, from the answers checked in this attempt.
  async gradeQuiz(moduleId, attempt) { return api('/api/content', { action: 'quiz', moduleId, attempt }) },
  // The certificate, issued by the server once everything is done; and the public check by ID.
  async certificate() { return api('/api/content', { action: 'certificate' }) },
  async verifyCertificate(id) { return api('/api/content?verify=' + encodeURIComponent(id)) },
  async listStudents() { return (await api('/api/admin-students')).students },
  async adminData() { return api('/api/admin-students') },
  async adminAction(action, payload = {}) { return api('/api/admin-action', { action, ...payload }) },
  async sendMessage({ subject, body }) { return api('/api/message', { subject, body }) },
  // "Request a refund" (Raad 2026-12-12): the buyer's purchases still inside the 14 days, and the request itself.
  async refundable() { return (await api('/api/message', { action: 'refundable' })).purchases || [] },
  async requestRefund({ purchaseId, reason }) { return api('/api/message', { action: 'refund', purchaseId, reason }) },
  async requestQuote(form) { return api('/api/message', { action: 'quote', ...form }) }, // HIT Academy for Business quote form, no sign-in needed
  // Seat request form (#/teams, #/universities): emails a private price link, or the call booking for a custom course.
  async requestSeats(form) { return api('/api/message', { action: 'seats', ...form }) },
  // The private price page (#/offer/TOKEN): the request inside the emailed link.
  async seatOffer(token) { return api('/api/message', { action: 'offer', token }) },
  // Community forum: { thread } reads one conversation, { category } a list, { admin: true } the moderation view.
  async forum({ thread, category, admin } = {}) {
    const q = admin ? '?admin=1' : thread ? `?thread=${encodeURIComponent(thread)}` : category ? `?category=${encodeURIComponent(category)}` : ''
    return api('/api/forum' + q)
  },
  async forumAction(action, payload = {}) { return api('/api/forum', { action, ...payload }) },
  // Course reviews: {} the published list (public), { mine: true } the student's own, { admin: true } all for Raad.
  async reviews({ mine, admin } = {}) { return api('/api/reviews' + (admin ? '?admin=1' : mine ? '?mine=1' : '')) },
  async reviewAction(action, payload = {}) { return api('/api/reviews', { action, ...payload }) },
  // AI coach subscription: status, Stripe Checkout to subscribe, Stripe's page to cancel or change the card.
  async coachPlan() { return api('/api/coach-plan') },
  // Whether the launch price for the complete course is still on.
  async launchStatus() { return api('/api/checkout') },
  async subscribeCoach({ consent }) {
    const r = await api('/api/coach-plan', { action: 'subscribe', consent: !!consent })
    if (r.alreadySubscribed) return r
    window.location.assign(r.url)
    return new Promise(() => {}) // the page is leaving
  },
  async coachPortal() {
    const r = await api('/api/coach-plan', { action: 'portal' })
    window.location.assign(r.url)
    return new Promise(() => {})
  },
}
