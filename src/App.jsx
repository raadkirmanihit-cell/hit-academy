import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { course } from './content/course.js'
import { modules as bundled } from 'virtual:course-modules'
import { overlays } from 'virtual:company-overlays'
import { applyOverlay } from './content/company/apply.js'
import { backend, isLive } from './platform/backend.js'
import { emptyProgress, update } from './platform/progress.js'
import { readJSON, writeJSON } from './platform/storage.js'
import { cachedLessons, keepLessons, forgetLessons } from './platform/lessonCache.js'
import { translateModule } from './content/de/translate.js'
import { GERMAN, savedLang, saveLang, cleanLang } from './content/de/lang.js'
import Topbar from './ui/Topbar.jsx'
import Landing from './ui/Landing.jsx'
import AuthScreen from './ui/Auth.jsx'
import AccountName from './ui/AccountName.jsx'
import Checkout from './ui/Checkout.jsx'
import Dashboard from './ui/Dashboard.jsx'
import Player from './ui/Player.jsx'
import CertificatePage, { VerifyCertificate } from './ui/Certificate.jsx'
import ProgressPage from './ui/Progress.jsx'
import SelfEvalPage, { needsBeforeGate } from './ui/SelfEval.jsx'
import { CoachLauncher, PracticeStudio } from './coach/Coach.jsx'
import { refreshCoachPlan } from './coach/plan.jsx'
import { forgetLastChat } from './coach/store.js'
import { TeamPage, JoinTeam, TeamsSales, takeJoinCode, takeBusinessTrial } from './ui/Team.jsx'
import { OfferPage, takeOffer } from './ui/Offer.jsx'
import { ChallengePage, readScholarship } from './ui/Challenge.jsx'
import ContactPage from './ui/Contact.jsx'
import RefundRequestPage from './ui/RefundRequest.jsx'
import ReviewsPage from './ui/Reviews.jsx'
import TermsPage, { AcceptTerms, LegalLinks, LEGAL_PAGES } from './ui/Terms.jsx'
import { TERMS_VERSION } from './content/terms.js'
import { ownedModules, hasArena } from './content/pricing.js'
import { practiceHistory } from './coach/practiceApi.js'
import { Universities } from './ui/Universities.jsx'
import Community from './ui/Community.jsx'
import { fromHash, writeHash } from './platform/route.js'
import { ThemeChoice } from './ui/ThemeSwitch.jsx'

// The admin board loads on first use: students never download it.
const AdminPage = lazy(() => import('./ui/Admin.jsx'))

// Modules the student may open, and whether they bought anything at all.
const ownedOf = (u) => ownedModules(u?.purchases)
const hasAny = (u) => ownedOf(u).size > 0
// After a Stripe payment: is the thing they just bought unlocked yet?
const unlocked = (u, item) => (item === 'team' ? !!u?.managesTeam : item === 'arena' ? hasArena(u?.purchases) : item && item !== 'bundle' ? ownedOf(u).has(item) : ownedOf(u).size === 7)

// The edition the admin last looked at, kept on this device.
const ADMIN_EDITION_KEY = 'hit.admin-edition'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

export default function App() {
  const [booted, setBooted] = useState(false)
  const [user, setUser] = useState(null)
  const [progress, setProgress] = useState(emptyProgress)
  const owned = useMemo(() => ownedOf(user), [user])
  // Course content. On the live site the website carries Module 1 and an outline of the others; the
  // lessons of each module the student owns are loaded from the server (api/content.js).
  const [loadedAll, setLoadedAll] = useState({}) // { [edition]: { [moduleId]: module } }
  // The company edition (workplace examples instead of salary ones) for members of a company team.
  // Raad (admin, account 'both') switches between the two editions on his dashboard (Raad 2026-12-13).
  // Each edition keeps its own progress: see slots below.
  const [editionView, setEditionViewState] = useState(null)
  const edition = editionView || user?.edition || 'standard'
  const loadedModules = useMemo(() => loadedAll[edition] || {}, [loadedAll, edition])
  const [admin, setAdmin] = useState(false)
  // German trial (Raad, 31 December 2026): an admin can switch the course to German. Students always get English.
  const [langPick, setLangPick] = useState(savedLang)
  const courseLang = admin ? langPick : 'en'
  const setCourseLang = useCallback((l) => { setLangPick(cleanLang(l)); saveLang(l) }, [])
  const [germanDicts, setGermanDicts] = useState(null) // { [moduleId]: { english: german } }, loaded on first use
  useEffect(() => {
    if (courseLang !== 'de' || germanDicts) return
    let live = true
    Promise.all(Object.entries(GERMAN).map(([id, load]) => load().then((d) => [id, d.default || d])))
      .then((pairs) => { if (live) setGermanDicts(Object.fromEntries(pairs)) }, () => {})
    return () => { live = false }
  }, [courseLang, germanDicts])
  const german = courseLang === 'de' ? germanDicts : null
  const modules = useMemo(() => {
    const base = edition === 'company'
      ? Object.fromEntries(Object.entries(bundled).map(([id, m]) => [id, m.outline ? m : applyOverlay(m, overlays[id])]))
      : bundled
    const all = { ...base, ...loadedModules }
    // German trial (admins only): modules with a German version are shown in German.
    if (!german) return all
    return Object.fromEntries(Object.entries(all).map(([id, m]) => [id, german[id] && !m.outline ? translateModule(m, german[id]) : m]))
  }, [loadedModules, edition, german])
  const [contentError, setContentError] = useState(false)
  const paid = owned.size > 0
  const [view, setView] = useState({ name: 'landing' })
  const [toast, setToast] = useState(null)
  const [launch, setLaunch] = useState({ launch: false }) // launch price for the complete course
  const [authorMode, setAuthorMode] = useState(false)
  // The Arena scores. Live site: the server's record (loaded on sign-in). Preview: kept with progress.
  const [practiceLive, setPracticeLive] = useState([])
  const toastTimer = useRef()
  const loaded = useRef(false) // progress is only saved after it has been loaded
  const lastSaved = useRef('') // skip saving when nothing changed
  // Admin only: the progress of the edition not on screen. The saved row keeps the individual
  // progress as before (so the certificate check is unchanged) and the Business progress under 'business'.
  const otherSlot = useRef(null)
  const progressRef = useRef(progress)
  progressRef.current = progress
  const viewRef = useRef('standard')
  viewRef.current = edition
  const bothSides = user?.account === 'both'
  const bothRef = useRef(false)
  bothRef.current = bothSides
  // What goes into the database: the progress on screen, plus the other edition's for the admin.
  const toStore = (p) => {
    if (!bothRef.current) return p
    const { business, ...shown } = p // eslint-disable-line no-unused-vars
    const other = otherSlot.current || emptyProgress()
    return viewRef.current === 'company' ? { ...other, business: shown } : { ...shown, business: other }
  }

  const notify = useCallback((msg, ms = 2800) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), ms)
  }, [])

  // Changes screen and records it in the browser history. { replace: true } swaps the current entry instead.
  const go = useCallback((name, extra = {}, { replace = false } = {}) => {
    const next = { name, ...extra }
    setView(next)
    writeHash(next, replace)
  }, [])

  // Back and Forward buttons: show the screen the address now points to.
  const userRef = useRef(null)
  userRef.current = user
  useEffect(() => {
    const onPop = () => {
      const next = fromHash(window.location.hash)
      if (!next) return
      // Signed-in students who step back onto the sign-in forms go to their dashboard instead.
      if (userRef.current && ['signup', 'signin', 'reset'].includes(next.name)) { go('dashboard', {}, { replace: true }); return }
      setView(next)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [go])

  // Signs a user in on this device: loads their saved progress and picks the right screen.
  const enter = useCallback(async (u, { welcome = false } = {}) => {
    loaded.current = false
    setUser(u)
    if (!u) { forgetLessons(); forgetLastChat(); otherSlot.current = null; setEditionViewState(null); setProgress(emptyProgress()); setPracticeLive([]); return }
    const saved = await backend.loadProgress(u.id).catch(() => null)
    let start = saved || emptyProgress()
    otherSlot.current = null
    if (u.account === 'both') {
      // The admin's two editions, each with its own progress. Picks up the edition he last looked at.
      const { business, ...individual } = start
      const ed = readJSON(ADMIN_EDITION_KEY) === 'company' ? 'company' : 'standard'
      const indiv = Object.keys(individual).length ? individual : emptyProgress()
      const biz = business && typeof business === 'object' && Object.keys(business).length ? business : emptyProgress()
      start = ed === 'company' ? biz : indiv
      otherSlot.current = ed === 'company' ? indiv : biz
      viewRef.current = ed; bothRef.current = true
      setEditionViewState(ed)
    } else setEditionViewState(null)
    lastSaved.current = JSON.stringify(toStore(start))
    setProgress(start)
    loaded.current = true
    const joinCode = takeJoinCode() // they came from a team invite link and had to sign in first
    const bizTrial = !joinCode && takeBusinessTrial() // they pressed "Try it free" on the Business page
    const offerToken = !joinCode && !bizTrial && takeOffer() // they came from their emailed price page and had to sign in first
    if (bizTrial && !u.membership && !u.managesTeam && u.account !== 'individual') {
      const t = await backend.setBusinessTrial(true).catch(() => null)
      if (t) setUser(t)
    }
    if (joinCode) { const [code, kind] = joinCode.split('/'); go('join', { code, kind }, { replace: true }) }
    else if (bizTrial) go('dashboard', {}, { replace: true })
    else if (offerToken) go('offer', { token: offerToken }, { replace: true })
    else if (readScholarship() && !hasAny(u)) go('checkout', { choice: 'bundle' }, { replace: true }) // came from the scholarship challenge
    else go(hasAny(u) ? 'dashboard' : 'checkout', welcome ? { welcome: true } : {}, { replace: true })
    if (isLive) backend.isAdmin().then(setAdmin, () => setAdmin(false))
    if (isLive) practiceHistory().then((d) => setPracticeLive(d.attempts || []), () => setPracticeLive([]))
  }, [go])

  // Start-up: restore the session, and handle returns from Stripe and from email links.
  useEffect(() => {
    let off = () => {}
    ;(async () => {
      const params = new URLSearchParams(window.location.search)
      // The screen the address points to (after a refresh or from a shared link), read before sign-in touches the URL.
      // academy…/teams (the company sales page) is served by the same app.
      const page = window.location.pathname.match(/^\/(teams|universities)\/?$/)?.[1] // academy…/universities too
      const startView = page && !window.location.hash.startsWith('#/') ? { name: page } : fromHash(window.location.hash)
      const checkout = params.get('checkout')
      const item = params.get('item') // what they just paid for: 'bundle' or a module id
      const coach = params.get('coach') // back from the HIT Mentor subscription checkout or Stripe's subscription page
      // Sign in first: links from confirmation and reset emails carry the login in the URL.
      backend.launchStatus().then(setLaunch, () => {})
      let u = await backend.init().catch(() => null)
      if (!u) forgetLastChat() // signed out (or the session ended): HIT Mentor opens a new chat at the next sign-in
      const authError = backend.takeAuthError?.()
      if (checkout || coach || params.get('code') || params.get('error') || /access_token|error_description/.test(window.location.hash)) window.history.replaceState({}, '', window.location.pathname)
      if (authError) notify(authError, 7000)
      // Back from buying Arena tokens: wait until the server has counted the new pack.
      if (u && checkout === 'success' && item === 'practice') {
        const had = Number(params.get('had') || 0)
        let plan = null
        for (let i = 0; i < 10 && !(plan?.topups > had); i++) {
          plan = await backend.coachPlan().catch(() => null)
          if (!(plan?.topups > had)) await new Promise((r) => setTimeout(r, 1500))
        }
        await enter(u)
        await refreshCoachPlan()
        let back = ''
        try { back = sessionStorage.getItem('hit-after-topup') || ''; sessionStorage.removeItem('hit-after-topup') } catch {}
        const backView = back ? fromHash(back) : null
        if (backView && backView.name !== 'landing') { const { name, ...rest } = backView; go(name, rest, { replace: true }) }
        else go('practice', {}, { replace: true })
        notify(plan?.topups > had ? 'Payment received. Your new tokens are ready.' : 'Payment received. Your tokens appear in a minute: please reload this page shortly.', 6000)
        off = backend.onRecovery(() => go('newpass')) || (() => {})
        setBooted(true)
        return
      }
      if (u && checkout === 'success' && !unlocked(u, item)) {
        // Stripe confirms the payment to our server a few seconds after the redirect.
        for (let i = 0; i < 10 && !unlocked(u, item); i++) {
          await new Promise((r) => setTimeout(r, 1500))
          u = await backend.refreshUser().catch(() => u)
        }
      }
      if (u) await enter(u, { welcome: checkout === 'success' && unlocked(u, item) })
      if (u && checkout === 'success' && item === 'arena' && unlocked(u, item)) { await refreshCoachPlan(); go('practice', {}, { replace: true }) }
      else if (u && checkout === 'success' && item === 'team' && unlocked(u, item)) { go('team', {}, { replace: true }); notify('Payment received. Your seats are ready: invite your team.', 6000) }
      else if (u && checkout === 'success' && item && item !== 'bundle' && unlocked(u, item)) go('module', { moduleId: item }, { replace: true })
      if (LEGAL_PAGES[params.get('page')]) go('legal', { page: params.get('page') }, { replace: true })
      else if (startView && startView.name !== 'landing' && !checkout && !coach) {
        // Reopen the screen they were on. Sign-in forms make no sense once signed in.
        if (!(u && ['signup', 'signin', 'reset'].includes(startView.name))) {
          const { name, ...extra } = startView
          go(name, extra, { replace: true })
        }
      }
      if (authError && !u) go('signin', {}, { replace: true })
      if (checkout === 'cancel' || coach === 'cancel') notify('Payment cancelled. You have not been charged.')
      if (u && coach === 'success') {
        // Stripe confirms the subscription to our server a few seconds after the redirect.
        let plan = null
        for (let i = 0; i < 10 && !plan?.subscribed; i++) {
          plan = await backend.coachPlan().catch(() => null)
          if (!plan?.subscribed) await new Promise((r) => setTimeout(r, 1500))
        }
        await refreshCoachPlan()
        notify(plan?.subscribed ? 'Your HIT Mentor subscription is active. Ask away!' : 'Payment received. HIT Mentor unlocks in a minute: please reload this page shortly.', 6000)
      }
      if (u && coach === 'portal') refreshCoachPlan()
      if (u && checkout === 'success' && !unlocked(u, item)) notify('Payment received. Unlocking can take a minute: please reload this page shortly.', 8000)
      off = backend.onRecovery(() => go('newpass')) || (() => {})
      setBooted(true)
    })()
    return () => off()
  }, [enter, go, notify])

  // Persist progress whenever it changes (debounced).
  const saveTimer = useRef()
  useEffect(() => {
    if (!user || !loaded.current) return
    clearTimeout(saveTimer.current)
    const data = toStore(progress)
    const json = JSON.stringify(data)
    if (json === lastSaved.current) return
    saveTimer.current = setTimeout(() => {
      backend.saveProgress(user.id, data).then(() => { lastSaved.current = json }, () => {})
    }, isLive ? 1500 : 250)
    return () => clearTimeout(saveTimer.current)
  }, [progress, user])

  useEffect(() => { window.scrollTo({ top: 0 }) }, [view.name, view.moduleId, view.threadId])

  // Load the full lessons of every owned module that the website only has in outline.
  useEffect(() => {
    if (!user) return
    const want = Object.keys(bundled).filter((id) => bundled[id].outline && !loadedModules[id] && owned.has(id))
    if (!want.length) return
    let on = true
    setContentError(false)
    const ed = edition
    const add = (got) => setLoadedAll((all) => ({ ...all, [ed]: { ...(all[ed] || {}), ...got } }))
    // Lessons already loaded in this tab (before a refresh) show at once; only the rest are fetched.
    const { found, missing } = isLive ? cachedLessons(user.id, ed, want) : { found: {}, missing: want }
    if (Object.keys(found).length) add(found)
    if (!missing.length) return
    backend.loadModules(missing, editionView || undefined).then((got) => {
      if (isLive) keepLessons(user.id, ed, got)
      if (on) add(got)
    }, () => { if (on) setContentError(true) })
    return () => { on = false }
  }, [user, owned, edition]) // eslint-disable-line react-hooks/exhaustive-deps

  // Admin only: switch the dashboard between HIT Academy for Individuals ('standard') and HIT Academy
  // for Business ('company'). Saves the progress on screen, then shows the other edition's own progress.
  const setEditionView = useCallback((next) => {
    const ed = next === 'company' ? 'company' : 'standard'
    if (!bothRef.current) { setEditionViewState(ed); return } // never reached by students: the switch is admin only
    if (ed === viewRef.current) return
    writeJSON(ADMIN_EDITION_KEY, ed)
    const shown = otherSlot.current || emptyProgress()
    otherSlot.current = progressRef.current
    progressRef.current = shown
    setProgress(shown)
    viewRef.current = ed
    setEditionViewState(ed)
  }, [])

  const practice = isLive ? practiceLive : (progress.practice || [])
  const api = useMemo(() => ({
    course, modules, user, paid, owned, launch, progress, view, go, notify, authorMode, setAuthorMode, admin, isLive, practice, courseLang, setCourseLang,
    edition, editionView, setEditionView,
    // Reloads the signed-in user (after joining or leaving a company team, the course unlocks or locks).
    async refreshUser() { const u = await backend.refreshUser(); setUser(u); return u },
    // A scored role-play: { scenario_id, level, overall, passed, skills, created_at }.
    recordPractice(a) {
      if (isLive) setPracticeLive((l) => [...l, a])
      else setProgress((p) => ({ ...p, practice: [...(p.practice || []), a] }))
    },
    async signUp(data) {
      const u = await backend.signUp(data)
      await enter(u)
    },
    async signIn(data) {
      const u = await backend.signIn(data)
      await enter(u)
    },
    socialProviders: () => backend.socialProviders(),
    // The name on the certificate (Google/Facebook names can be nicknames, and typos happen).
    async updateName(name, callName) { setUser(await backend.updateName(name, callName)) },
    signInWithProvider: (provider, opts) => backend.signInWithProvider(provider, opts),
    async acceptTerms() {
      const u = await backend.acceptTerms(user)
      await enter(u)
    },
    async signOut() { await backend.signOut(); setAdmin(false); await enter(null); go('landing') },
    requestPasswordReset: (email) => backend.requestPasswordReset(email),
    resendConfirmation: (email) => backend.resendConfirmation(email),
    async setNewPassword(pw) {
      await backend.setNewPassword(pw)
      notify('Your new password is saved.')
      const u = await backend.refreshUser().catch(() => null)
      if (u) await enter(u); else go('signin')
    },
    // choice: 'bundle' or a module id. On the live site this leaves for Stripe's payment page.
    async purchase(choice, opts) {
      const u = await backend.startCheckout(user, choice, opts)
      setUser(u)
      if (choice === 'team') go('team')
      else if (choice === 'arena') { await refreshCoachPlan(); go('practice') } else if (choice !== 'bundle') go('module', { moduleId: choice }); else go('dashboard', { welcome: true })
    },
    async resetProgress() {
      const fresh = emptyProgress()
      if (bothSides) {
        // The admin resets only the edition on screen; the other edition keeps its progress.
        if (user) await backend.saveProgress(user.id, toStore(fresh))
        lastSaved.current = JSON.stringify(toStore(fresh))
        setProgress(fresh); notify(edition === 'company' ? 'Business progress reset' : 'Individuals progress reset'); go('dashboard')
        return
      }
      if (user) await backend.resetProgress(user.id)
      lastSaved.current = JSON.stringify(fresh)
      setProgress(fresh); notify('Progress reset'); go('dashboard')
    },
    openModule(moduleId, stepId) { go('module', { moduleId, stepId }) },
    markDone(moduleId, stepId) {
      setProgress((p) => update({ ...p, last: { moduleId, stepId, at: Date.now() } }, moduleId, (ms) => { ms.done[stepId] = true }))
    },
    visit(moduleId, stepId) { setProgress((p) => ({ ...p, last: { moduleId, stepId, at: Date.now() } })) },
    saveActivity(moduleId, activityId, data) {
      setProgress((p) => update(p, moduleId, (ms) => { ms.activities[activityId] = { ...(ms.activities[activityId] || {}), ...data } }))
    },
    saveReflection(moduleId, id, text) {
      setProgress((p) => update(p, moduleId, (ms) => { ms.reflections[id] = text }))
    },
    saveQuiz(moduleId, result) {
      setProgress((p) => update(p, moduleId, (ms) => {
        const prev = ms.quiz || { attempts: 0, best: 0, passed: false }
        ms.quiz = { attempts: prev.attempts + 1, best: Math.max(prev.best, result.score), last: result, passed: prev.passed || result.passed }
        if (result.passed) ms.done.quiz = true
      }))
    },
    // Course self-evaluation (ui/SelfEval.jsx). phase: 'before' (older accounts may also hold 'after').
    saveSelfEval(phase, answers) {
      setProgress((p) => ({ ...p, selfEval: { ...(p.selfEval || {}), [phase]: { answers, at: new Date().toISOString() } } }))
    },
    // End-of-module skill check (activities/Confidence.jsx): that module's self-evaluation statements.
    saveSelfEvalCheck(moduleId, answers) {
      setProgress((p) => { const se = p.selfEval || {}; return { ...p, selfEval: { ...se, check: { ...(se.check || {}), [moduleId]: { answers, at: new Date().toISOString() } } } } })
    },
    // Arena style quiz (coach/StyleGap.jsx). Arena only: never sent to the HIT Mentor (Raad, 4 December 2026).
    saveArenaStyle(answers, positions) {
      setProgress((p) => ({ ...p, arenaStyle: { answers, positions, at: new Date().toISOString() } }))
    },
    skipSelfEval() {
      setProgress((p) => ({ ...p, selfEval: { ...(p.selfEval || {}), skippedAt: new Date().toISOString() } }))
    },
    completeModule(moduleId) {
      setProgress((p) => update(p, moduleId, (ms) => { if (!ms.completedAt) ms.completedAt = new Date().toISOString() }))
    },
    // The student has been issued a certificate: they stay finished for good (see isCertified in platform/progress.js).
    markCertified(id) {
      setProgress((p) => (p.certified?.id === id ? p : { ...p, certified: { id, at: p.certified?.at || new Date().toISOString() } }))
    },
  }), [modules, user, paid, owned, launch, progress, view, go, notify, authorMode, admin, enter, practice, edition, editionView, setEditionView, bothSides, courseLang, setCourseLang])

  if (!booted) return <div className="boot" aria-busy="true"><span className="boot-dot" /></div>

  let screen
  if (view.name === 'legal') screen = <TermsPage key={view.page} page={view.page} />
  else if (view.name === 'verify') screen = <VerifyCertificate key={view.certId} id={view.certId} />
  else if (view.name === 'newpass') screen = <AuthScreen mode="newpass" />
  else if (user && user.termsVersion !== TERMS_VERSION) screen = <AcceptTerms />
  else if (view.name === 'teams') screen = <TeamsSales />
  else if (view.name === 'join') screen = <JoinTeam key={view.code} code={view.code} kind={view.kind} />
  else if (view.name === 'universities') screen = <Universities />
  else if (view.name === 'offer') screen = <OfferPage key={view.token} token={view.token} />
  else if (view.name === 'challenge') screen = <ChallengePage key={view.token} token={view.token} />
  else if (!user && !['landing', 'signup', 'signin', 'reset'].includes(view.name)) screen = <Landing />
  else if (view.name === 'team' && user) screen = <TeamPage />
  else if (view.name === 'contact' && user) screen = <ContactPage />
  else if (view.name === 'refund' && user) screen = <RefundRequestPage />
  else if (view.name === 'community' && user) screen = <Community key={view.threadId || 'list'} threadId={view.threadId} />
  else if (user && !paid && !['checkout', 'landing'].includes(view.name)) screen = <Checkout />
  else if (view.name === 'landing') screen = <Landing />
  else if (['signup', 'signin', 'reset'].includes(view.name)) screen = <AuthScreen mode={view.name} />
  else if (view.name === 'checkout') screen = <Checkout choice={view.choice} />
  else if (view.name === 'module' && modules[view.moduleId] && !owned.has(view.moduleId)) screen = <Checkout choice={view.moduleId} />
  else if (view.name === 'module' && modules[view.moduleId]?.outline) screen = <ModuleLoading failed={contentError} />
  else if (view.name === 'module' && modules[view.moduleId] && needsBeforeGate(progress)) screen = <SelfEvalPage phase="before" gate={{ moduleId: view.moduleId, stepId: view.stepId }} />
  else if (view.name === 'module' && modules[view.moduleId]) screen = <Player key={view.moduleId} module={modules[view.moduleId]} initialStep={view.stepId} />
  else if (view.name === 'reviews') screen = <ReviewsPage />
  else if (view.name === 'selfeval') screen = <SelfEvalPage key={view.phase} phase={view.phase} />
  else if (view.name === 'certificate') screen = <CertificatePage />
  else if (view.name === 'progress' && user) screen = <ProgressPage />
  else if (view.name === 'account' && user) screen = <AccountName />
  else if (view.name === 'practice') screen = <PracticeStudio />
  else if (view.name === 'admin' && admin) screen = <AdminPage />
  else screen = <Dashboard />

  return (
    <Ctx.Provider value={api}>
      <div className={authorMode ? 'author-mode' : ''}>
        <Topbar />
        <main><Suspense fallback={<div className="boot" aria-busy="true"><span className="boot-dot" /></div>}>{screen}</Suspense></main>
        {view.name !== 'landing' && (
          <footer className="wrap site-footer small muted">
            © {new Date().getFullYear()} {course.org} · <LegalLinks />
            <ThemeChoice />
          </footer>
        )}
        <CoachLauncher />
        {toast && <div className="toast fade-in" role="status">{toast}</div>}
      </div>
    </Ctx.Provider>
  )
}

// Shown for a moment while an owned module's lessons arrive from the server.
function ModuleLoading({ failed }) {
  return (
    <div className="wrap" style={{ padding: '4rem 0', textAlign: 'center' }} aria-busy={!failed}>
      {failed
        ? <p className="muted">The module could not be loaded. Please check your internet connection and <button type="button" className="linklike" onClick={() => window.location.reload()}>reload the page</button>.</p>
        : <><span className="boot-dot" /><p className="muted">Opening the module…</p></>}
    </div>
  )
}
