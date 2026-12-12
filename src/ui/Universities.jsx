import { useState } from 'react'
import { useApp } from '../App.jsx'
import { backend, isLive } from '../platform/backend.js'
import { course } from '../content/course.js'
import { Icon } from './icons.jsx'
import { GuaranteeBadge } from './Guarantee.jsx'
import { CertificateSample } from './Certificate.jsx'
import { GOOGLE_REVIEWS, TrainerCard, SEMINAR_RANGE } from './Landing.jsx'
import { ArenaDetail } from './ArenaDetail.jsx'
import { useReveal } from './useReveal.js'
import { QuoteForm, ManagerMock, SeatPicker } from './Team.jsx'
import { UNI_SEAT_PRICE, UNI_TIERS, UNI_MIN_SEATS, UNI_LOWEST, UNI_PRICES_PLUS_VAT, BUNDLE_PRICE, VAT_RATE, euro } from '../content/pricing.js'

// University seat packs (Raad, 12 December 2026): #/universities (also at …/universities).
// A university, business school or careers service buys seats for its students. Students get the standard
// course (the same as HIT Academy for individuals, salary talks included), and a lecturer or the careers
// office gets the manager page with progress only. Bought online like company seats (seat picker, card payment,
// invoice by email), or by quote for purchase orders: Raad then sets the group up on the admin board (Teams,
// type University). Needs database update 18.

const PLUS = UNI_PRICES_PLUS_VAT ? ', plus VAT' : ''

const FEATURES = [
  { icon: 'award', title: 'The full course, not a cut-down version', text: `The same seven modules, quizzes and Arena that individuals buy for ${euro(BUNDLE_PRICE)}, including the salary and job offer talks students are about to face.` },
  { icon: 'chat', title: 'Practice, not just theory', text: 'Branching role-plays in every module, plus the Arena: live AI role-plays with a scored report on five skills.' },
  { icon: 'chart', title: 'Progress for the lecturer or careers office', text: 'See who has joined, modules finished, quizzes passed and certificates earned, all on one page.' },
  { icon: 'shield', title: 'Private by design', text: 'Students practise honestly because nobody reads their conversations. You see progress only.' },
  { icon: 'clock', title: 'About 15 hours, around the semester', text: 'Roughly 100 minutes per module. Progress saves automatically, on a laptop or a phone.' },
  { icon: 'doc', title: 'Pay online or by purchase order', text: 'Pick the number of students and pay by card, with the invoice sent by email. Or ask for a quote you can use for a purchase order.' },
]

const STEPS = [
  { title: 'Choose your seats', text: 'Pick the number of students and pay online. Your invoice arrives by email.' },
  { title: 'Get your manager page', text: 'Your group is ready straight away. Prefer a purchase order? Ask for a quote and we set it up.' },
  { title: 'Invite your students', text: 'Type in their university email addresses, or share one invite link on your learning platform.' },
  { title: 'Follow progress, not conversations', text: 'See modules finished, quizzes passed and certificates on your manager page.' },
]

const FAQ = [
  { q: 'What do students get?', a: `The complete ${course.displayName} course: seven modules, quizzes, branching role-plays, the Arena with its tokens, and a certificate of completion. It is the standard edition, the same course individuals buy, so the examples include salary and job offer talks.` },
  { q: 'What does the lecturer or careers office see?', a: 'Who has joined, how many modules and quizzes each student has finished, and who has earned a certificate. Never their HIT Mentor or Arena conversations, reflections or answers.' },
  { q: 'How does the price work?', a: `${euro(UNI_SEAT_PRICE)} per student for groups of ${UNI_MIN_SEATS} or more${UNI_TIERS.length ? `, ${euro(UNI_LOWEST)} per student above ${Math.max(...UNI_TIERS.map((t) => t.above))}` : ''}.${UNI_PRICES_PLUS_VAT ? ` Prices are plus VAT (${VAT_RATE}% in Germany). Institutions in other EU countries can give their VAT number and pay no German VAT.` : ' Prices include taxes.'} Each student would otherwise pay ${euro(BUNDLE_PRICE)}.` },
  { q: 'Does the course give ECTS credits?', a: 'No. Students earn a certificate of completion, not ECTS credits. Your university decides whether to recognise the course in a module or programme.' },
  { q: 'What happens when a student leaves?', a: 'You can remove their access on your manager page. Each seat is for one student, so once a student has joined, their seat stays used. Invites nobody has accepted yet can be withdrawn and given to someone else.' },
  { q: 'Is there a money-back guarantee?', a: 'Yes. If you are not happy, choose "Request a refund" in your account menu within 14 days of buying seats and we refund the full price, without asking for a reason. The seats from that purchase then end.' },
  { q: 'Can we pay by purchase order or bank transfer?', a: 'Yes. Ask for a quote with the form on this page and we set your group up by hand once it is agreed.' },
  { q: 'Do students need a separate login?', a: 'Students sign up for HIT Academy with the email address you invited, ideally their university email. It is a normal HIT Academy login, not a HIT Academy for Business one.' },
]

// A mortarboard (graduation cap) in the site's line-icon style.
export function Mortarboard(props) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M2 9.5 12 5l10 4.5-10 4.5L2 9.5Z" /><path d="M6 11.3v4.2c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8v-4.2" /><path d="M22 9.5v5" /><circle cx="22" cy="15.6" r=".9" fill="currentColor" />
    </svg>
  )
}

// The hero illustration (Raad 2026-12-12: "something that immediately imprints that it is for universities"):
// a line drawing of a university building with graduation caps thrown in the air. Drawn here, no stock images.
const CAPS = [[128, 96, -18, 1.25], [232, 46, 12, 1], [366, 86, -8, 1.4], [478, 138, 20, 1.05], [48, 186, 26, .85]]
function CampusArt() {
  const cols = [150, 202, 254, 306, 358, 410]
  return (
    <svg className="campus-art" viewBox="0 0 560 440" preserveAspectRatio="xMidYMax meet" focusable="false">
      <defs>
        <g id="uni-cap">
          <path d="M-16 2v10c0 6 32 6 32 0V2" className="cap-base" />
          <path d="M0-15 29-2 0 11-29-2Z" className="cap-top" />
          <path d="M0-2 19 5v13" className="cap-tassel" />
          <circle cx="19" cy="19" r="2.2" className="cap-knot" />
        </g>
      </defs>
      <g className="campus-spark">
        {[[178, 150], [300, 40], [420, 60], [520, 210], [90, 110], [250, 116]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 6}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6Z`} />)}
      </g>
      <g className="campus-building">
        <path d="M20 420H540" />
        <rect x="100" y="400" width="360" height="20" /><rect x="115" y="386" width="330" height="14" /><rect x="130" y="372" width="300" height="14" />
        <rect x="128" y="214" width="304" height="20" /><path d="M120 214 280 146 440 214Z" /><path d="M156 206 280 156 404 206Z" />
        <circle cx="280" cy="186" r="9" />
        {cols.map((x) => <g key={x}><rect x={x - 12} y="234" width="24" height="7" /><rect x={x - 8} y="241" width="16" height="125" /><rect x={x - 12} y="366" width="24" height="6" /></g>)}
        <path d="M268 372V330a12 12 0 0 1 24 0v42" />
        <path d="M280 146V104" /><path d="M280 106h26l-6 8 6 8h-26" className="campus-flag" />
      </g>
      {CAPS.map(([x, y, r, k], i) => (
        <g key={i} className="campus-cap">
          <use href="#uni-cap" transform={`translate(${x} ${y}) rotate(${r}) scale(${k})`} style={{ animationDelay: `${i * -1.3}s` }} />
        </g>
      ))}
    </svg>
  )
}

// The invitation pass (Raad 2026-12-12): what each student receives by email when the lecturer or careers
// office invites them (the university invite email uses the same design). Made-up example student; "Your
// university" stays generic (no real university names or logos).
function InvitationPass() {
  return (
    <figure className="student-pass" aria-label="Example of the invitation pass students receive by email">
      <div className="sp-head">
        <img className="sp-logo" src="img/brand/logo.webp" alt="HIT Academy" width="34" height="34" />
        <span className="sp-title"><strong>Invitation pass</strong><span>HIT Academy · from your university</span></span>
        <span className="sp-term">2026/27</span>
      </div>
      <div className="sp-body">
        <span className="sp-photo" aria-hidden="true"><Mortarboard width="30" height="30" /></span>
        <div className="sp-main">
          <p className="sp-lead">Your university has given you a place</p>
          <dl>
            <div><dt>Student</dt><dd>Amira K.</dd></div>
            <div><dt>Course</dt><dd>{course.displayName}</dd></div>
          </dl>
        </div>
      </div>
      <div className="sp-foot">
        <span className="sp-join">Join with your university email <Icon.arrowR width="14" height="14" /></span>
        <span className="sp-code" aria-hidden="true" />
      </div>
    </figure>
  )
}

export function Universities() {
  const { user, go, notify, refreshUser } = useApp()
  const [demoBusy, setDemoBusy] = useState(false)
  const toQuote = () => document.getElementById('quote')?.scrollIntoView({ behavior: 'smooth' })
  const toSeats = () => document.getElementById('uni-price')?.scrollIntoView({ behavior: 'smooth' })
  useReveal()
  return (
    <div className="teams-sales uni-sales home-premium">
      <section className="corp-hero uni-hero">
        <div className="uni-backdrop" aria-hidden="true"><CampusArt /></div>
        <div className="wrap corp-hero-grid">
          <div className="stack" style={{ gap: '1.3rem' }}>
            <span className="eyebrow uni-eyebrow"><Mortarboard width="16" height="16" /> HIT Academy · by Human Interactions Translated · For universities</span>
            <a className="hero-proof corp-proof" href={GOOGLE_REVIEWS} target="_blank" rel="noopener noreferrer"><span className="stars" aria-hidden="true">★★★★★</span> 5.0 · 25 Google reviews</a>
            <h1>Negotiation and conflict resolution skills <span className="corp-mark">for your students</span></h1>
            <p className="lede">Prepare bachelor's, master's and PhD students for the conversations that shape their first years at work: the first salary offer, an internship that asks too much, a group project that stalls, a manager who moves the deadline. The complete course, at a price per student your budget can carry.</p>
            <div className="row" style={{ gap: '.8rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={toSeats}>Choose your seats <Icon.arrowR /></button>
              <button className="btn btn-dark" onClick={toQuote}>Ask for a quote</button>
              {user && <button className="btn btn-outline" onClick={() => go('contact')}>Message us</button>}
            </div>
            <GuaranteeBadge text="Not happy? Within 14 days of buying seats, choose &quot;Request a refund&quot; in your account menu and get your money back, no questions asked." />
            <ul className="corp-chips">
              <li><Mortarboard width="16" height="16" /> For bachelor's, master's and PhD students</li>
              <li><Icon.clock width="16" height="16" /> Fits around lectures and exams</li>
              <li><Icon.shield width="16" height="16" /> Private by design</li>
              <li><Icon.doc width="16" height="16" /> Invoice by email{UNI_PRICES_PLUS_VAT ? ', prices plus VAT' : ''}</li>
            </ul>
          </div>
          <div className="corp-visual uni-visual">
            <ManagerMock title="Your students" caption="Example of the page a lecturer or careers office sees. Progress only: conversations stay private." />
            <InvitationPass />
          </div>
        </div>
      </section>

      <section className="corp-band">
        <div className="wrap corp-figures">
          <div><strong>7</strong><span>modules, from behaviour to objections</span></div>
          <div><strong>~15 h</strong><span>per student, at their own pace</span></div>
          <div><strong>5</strong><span>skills scored in live AI role-plays</span></div>
          <div><strong>{euro(UNI_LOWEST)}</strong><span>lowest price per student{PLUS}</span></div>
        </div>
      </section>

      <section className="section">
        <div className="wrap stack" style={{ gap: '1.5rem' }}>
          <div className="stack" style={{ gap: '.5rem', maxWidth: '62ch' }}>
            <span className="eyebrow">Why universities choose it</span>
            <h2>A practical skill for the step into work</h2>
            <p className="muted" style={{ margin: 0 }}>The same method Raad teaches in live workshops, in a self-paced course students can fit around lectures and exams.</p>
          </div>
          <div className="corp-features">
            {FEATURES.map((f) => { const I = Icon[f.icon]; return (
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
            {STEPS.map((st, k) => (
              <li key={st.title}><span className="corp-step-num">{k + 1}</span><h4>{st.title}</h4><p className="muted small">{st.text}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="wrap stack" style={{ gap: '1.5rem' }}>
          <div className="stack" style={{ gap: '.5rem', maxWidth: '62ch' }}>
            <span className="eyebrow">The Arena</span>
            <h2>Live AI role-plays, <em>scored like a coach would</em></h2>
          </div>
          <div className="card arena-card arena-detail">
            <ArenaDetail intro={'Each student steps into a real negotiation, such as a first salary offer or a client renewal, with an AI counterpart who has a character, hidden facts and goals of their own.'} />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="corp-cert">
            <div className="stack" style={{ gap: '.8rem', alignContent: 'center' }}>
              <span className="eyebrow">Certificate of completion</span>
              <h2>Something to show on a CV</h2>
              <p className="muted" style={{ margin: 0 }}>Each student earns it by finishing all seven modules, passing each module quiz and passing one Arena role-play at each of the three levels. It carries their name and a unique ID that anyone can check online.</p>
            </div>
            <CertificateSample course={course} />
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }} id="uni-price">
        <div className="wrap">
          <div className="card teams-buy stack">
            <span className="eyebrow">University pricing</span>
            <h2>Pick your group size and see the price</h2>
            <p className="muted" style={{ margin: 0 }}>One seat per student. Each student would otherwise pay {euro(BUNDLE_PRICE)} for the same course. Groups start at {UNI_MIN_SEATS} students.</p>
            {user?.managesTeam && user.teamKind === 'university'
              ? <p className="notice">You already run a university group. Add seats from your <button className="linklike" onClick={() => go('team')}>group page</button>.</p>
              : <SeatPicker kind="university" />}
            <p className="small muted seminar-anchor">For comparison: a two-day open negotiation seminar at a business academy typically costs {SEMINAR_RANGE} plus VAT per person, before travel and time away from study.</p>
            <p className="small muted">Prefer to pay by purchase order or bank transfer? <button className="linklike" onClick={toQuote}>Ask for a quote</button>.</p>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }} id="quote">
        <div className="wrap">
          <QuoteForm kind="university" />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="wrap stack" style={{ gap: '1rem' }}>
          <span className="eyebrow">Frequently Asked Questions</span>
          <div className="teams-faq">
            {FAQ.map((q) => <details key={q.q} className="card"><summary>{q.q}</summary><p className="muted">{q.a}</p></details>)}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <TrainerCard intro="I train professionals to handle high-stakes conversations in live workshops and one-to-one coaching. For students, the course brings the same method to the conversations that come with the first job: offers, internships, deadlines and difficult colleagues." />
      </section>

      {!isLive && user && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="wrap"><div className="card teams-buy stack">
            <span className="eyebrow">Preview only</span>
            <p className="muted">Try the lecturer's page in this preview: it sets up a 5-seat demo group with you as manager. Nothing is sent or charged.</p>
            <div><button className="btn" disabled={demoBusy} onClick={async () => {
              setDemoBusy(true)
              try { await backend.teamAction('demo', { name: 'Demo university', kind: 'university' }); await refreshUser(); go('team') } catch (e) { notify(e.message) } finally { setDemoBusy(false) }
            }}>Try the lecturer's page</button></div>
          </div></div>
        </section>
      )}
    </div>
  )
}
