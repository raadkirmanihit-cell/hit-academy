import { useState } from 'react'
import { useApp } from '../App.jsx'
import { backend, isLive } from '../platform/backend.js'
import { course } from '../content/course.js'
import { Icon } from './icons.jsx'
import { CertificateSample } from './Certificate.jsx'
import { GOOGLE_REVIEWS, TrainerCard } from './Landing.jsx'
import { QuoteForm, ManagerMock } from './Team.jsx'
import { UNI_SEAT_PRICE, UNI_TIERS, UNI_MIN_SEATS, UNI_LOWEST, UNI_PRICES_PLUS_VAT, BUNDLE_PRICE, VAT_RATE, euro } from '../content/pricing.js'

// University seat packs (Raad, 12 December 2026): #/universities (also at …/universities).
// A university, business school or careers service buys seats for its students. Students get the standard
// course (the same as HIT Academy for individuals, salary talks included), and a lecturer or the careers
// office gets the manager page with progress only. Sold by quote and invoice: Raad sets each group up on the
// admin board (Company teams, type University). Needs database update 18.

const PLUS = UNI_PRICES_PLUS_VAT ? ', plus VAT' : ''

// The price bands, smallest group first.
const UNI_BANDS = [...UNI_TIERS].sort((a, b) => a.above - b.above).reduce((bands, t, i, all) => {
  const from = i === 0 ? UNI_MIN_SEATS : all[i - 1].above + 1
  return [...bands, { label: `${from} to ${t.above} students`, perSeat: UNI_SEAT_PRICE - (all[i - 1]?.off || 0) }]
}, []).concat(UNI_TIERS.length ? [{ label: `More than ${Math.max(...UNI_TIERS.map((t) => t.above))} students`, perSeat: UNI_LOWEST }] : [{ label: `${UNI_MIN_SEATS} students or more`, perSeat: UNI_SEAT_PRICE }])

const FEATURES = [
  { icon: 'award', title: 'The full course, not a cut-down version', text: `The same seven modules, quizzes and Arena that individuals buy for ${euro(BUNDLE_PRICE)}, including the salary and job offer talks students are about to face.` },
  { icon: 'chat', title: 'Practice, not just theory', text: 'Branching role-plays in every module, plus the Arena: live AI role-plays with a scored report on five skills.' },
  { icon: 'chart', title: 'Progress for the lecturer or careers office', text: 'See who has joined, modules finished, quizzes passed and certificates earned, all on one page.' },
  { icon: 'shield', title: 'Private by design', text: 'Students practise honestly because nobody reads their conversations. You see progress only.' },
  { icon: 'clock', title: 'About 15 hours, around the semester', text: 'Roughly 100 minutes per module. Progress saves automatically, on a laptop or a phone.' },
  { icon: 'doc', title: 'Quote and invoice', text: 'We send a quote you can use for a purchase order and an invoice once your group is set up.' },
]

const STEPS = [
  { title: 'Ask for a quote', text: 'Tell us how many students and when your course or programme starts.' },
  { title: 'We set up your group', text: 'Once the quote is agreed, we set up your group and send the invoice.' },
  { title: 'Invite your students', text: 'Type in their university email addresses, or share one invite link on your learning platform.' },
  { title: 'Follow progress, not conversations', text: 'See modules finished, quizzes passed and certificates on your manager page.' },
]

const FAQ = [
  { q: 'What do students get?', a: `The complete ${course.displayName} course: seven modules, quizzes, branching role-plays, the Arena with its tokens, and a certificate of completion. It is the standard edition, the same course individuals buy, so the examples include salary and job offer talks.` },
  { q: 'What does the lecturer or careers office see?', a: 'Who has joined, how many modules and quizzes each student has finished, and who has earned a certificate. Never their HIT Mentor or Arena conversations, reflections or answers.' },
  { q: 'How does the price work?', a: `${euro(UNI_SEAT_PRICE)} per student for groups of ${UNI_MIN_SEATS} or more${UNI_TIERS.length ? `, ${euro(UNI_LOWEST)} per student above ${Math.max(...UNI_TIERS.map((t) => t.above))}` : ''}.${UNI_PRICES_PLUS_VAT ? ` Prices are plus VAT (${VAT_RATE}% in Germany). Institutions in other EU countries can give their VAT number and pay no German VAT.` : ' Prices include taxes.'} Each student would otherwise pay ${euro(BUNDLE_PRICE)}.` },
  { q: 'Does the course give ECTS credits?', a: 'No. Students earn a certificate of completion, not ECTS credits. Your university decides whether to recognise the course in a module or programme.' },
  { q: 'What happens when a student leaves?', a: 'You can remove their access on your manager page. Each seat is for one student, so once a student has joined, their seat stays used. Invites nobody has accepted yet can be withdrawn and given to someone else.' },
  { q: 'Do students need a separate login?', a: 'Students sign up for HIT Academy with the email address you invited, ideally their university email. It is a normal HIT Academy login, not a HIT Academy for Business one.' },
]

export function Universities() {
  const { user, go, notify, refreshUser } = useApp()
  const [demoBusy, setDemoBusy] = useState(false)
  const toQuote = () => document.getElementById('quote')?.scrollIntoView({ behavior: 'smooth' })
  const toPrice = () => document.getElementById('uni-price')?.scrollIntoView({ behavior: 'smooth' })
  return (
    <div className="teams-sales uni-sales">
      <section className="corp-hero">
        <div className="wrap corp-hero-grid">
          <div className="stack" style={{ gap: '1.3rem' }}>
            <span className="eyebrow">HIT Academy · by Human Interactions Translated · For universities</span>
            <a className="hero-proof corp-proof" href={GOOGLE_REVIEWS} target="_blank" rel="noopener noreferrer"><span className="stars" aria-hidden="true">★★★★★</span> 5.0 · 25 Google reviews</a>
            <h1>Negotiation and conflict resolution skills <span className="corp-mark">for your students</span></h1>
            <p className="lede">Prepare bachelor's and master's students for the conversations that shape their first years at work: the first salary offer, an internship that asks too much, a group project that stalls, a manager who moves the deadline. The complete course, at a price per student your budget can carry.</p>
            <div className="row" style={{ gap: '.8rem', flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={toQuote}>Ask for a quote <Icon.arrowR /></button>
              <button className="btn btn-dark" onClick={toPrice}>See the price</button>
              {user && <button className="btn btn-outline" onClick={() => go('contact')}>Message us</button>}
            </div>
            <ul className="corp-chips">
              <li><Icon.shield width="16" height="16" /> Private by design</li>
              <li><Icon.doc width="16" height="16" /> Quote and invoice{UNI_PRICES_PLUS_VAT ? ', prices plus VAT' : ''}</li>
            </ul>
          </div>
          <div className="corp-visual">
            <ManagerMock title="Your students" caption="Example of the page a lecturer or careers office sees. Progress only: conversations stay private." />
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
            <h2>One seat per student</h2>
            <p className="muted" style={{ margin: 0 }}>Each student would otherwise pay {euro(BUNDLE_PRICE)} for the same course. Groups start at {UNI_MIN_SEATS} students.</p>
            <table className="data seat-bands">
              <thead><tr><th>Group size</th><th>Per student{PLUS}</th></tr></thead>
              <tbody>{UNI_BANDS.map((b) => <tr key={b.label}><td>{b.label}</td><td className="tnum">{euro(b.perSeat)}</td></tr>)}</tbody>
            </table>
            <p className="small muted">{UNI_PRICES_PLUS_VAT ? `Prices are plus VAT (${VAT_RATE}% in Germany). Institutions in other EU countries can give their VAT number and pay no German VAT (reverse charge).` : 'Prices include taxes.'} Payment by invoice. Students can also try Module 1 free first with their own account.</p>
            <div><button className="btn btn-primary" onClick={toQuote}>Ask for a quote <Icon.arrowR /></button></div>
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
