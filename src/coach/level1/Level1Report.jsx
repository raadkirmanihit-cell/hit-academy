// Report pieces and the "What you're graded on" card for the new Level 1 (Arena design rulebook, Raad 29 December 2026).
import { useState } from 'react'
import { SKILLS, PASS_MIN_SKILL, fmtScore } from '../scoring.js'
import { L1_SKILL_NAMES } from './marking.js'

const list = (x) => (Array.isArray(x) ? x : [])
const LEVEL_LABEL = { best: 'Best deal', middle: 'A good deal, not the best', weak: 'A weak deal', poor: 'No real deal', none: 'No agreement', outside: 'Outside the agreed limits' }
const euro = (n) => `€${Math.round(n).toLocaleString('en-GB')}`

// Shown before every new Level 1 role-play (decided: the learner sees what they are graded on). Open the first
// time, folded after that. Wording as proposed in the rulebook ("stands unless Raad objects").
export function GradedCard() {
  const [open] = useState(() => { try { const seen = localStorage.getItem('hit.l1.graded') === '1'; localStorage.setItem('hit.l1.graded', '1'); return !seen } catch { return true } })
  return (
    <details className="card graded-card" open={open} style={{ padding: '1rem 1.2rem' }}>
      <summary><strong>What you're graded on</strong></summary>
      <p className="small">Your report gives you a mark from 1 to 5 for each of these five skills, with quotes of your own words. Together they make your score out of 100.</p>
      <ul className="small">
        <li><strong>Emotional control and empathy.</strong> Stay calm, even when the other person isn't. Show them you understand how they feel: say what you think they feel, in your own words, and offer help that fits.</li>
        <li><strong>Questions and listening.</strong> Ask open questions, let them finish, and follow up on what they tell you. Small details can matter.</li>
        <li><strong>Interests and options.</strong> Find out what the other person really needs, and suggest options that work for both of you.</li>
        <li><strong>Leverage and handling tactics.</strong> Back your position with true facts from your brief, and don't give away more than you need to. Stay steady when they put you under pressure, and don't give in just to end it. Made-up facts don't help you.</li>
        <li><strong>Closing.</strong> Before you finish, sum up the deal in your own words: what you've agreed, who does what, by when, and check they agree (for example, "Does that work for you?"). The other person won't sum it up for you.</li>
      </ul>
    </details>
  )
}

// The five marks, each explained in three parts (decided): what you said, why it earned this mark, how to get a 5.
export function L1Skills({ r }) {
  const skills = new Map(list(r.skills).map((s) => [s?.id, s]))
  return (
    <div className="skill-bars l1-skills">
      {SKILLS.map((k) => {
        const s = skills.get(k.id) || {}
        return (
          <div key={k.id} className="skill-bar">
            <div className="row" style={{ justifyContent: 'space-between', gap: '.5rem' }}>
              <strong>{L1_SKILL_NAMES[k.id]}</strong>
              <span className="tnum small">{s.score ? `${fmtScore(s.score)} / 5` : 'Not shown'}</span>
            </div>
            <div className="bar" aria-hidden="true"><span style={{ width: `${(s.score || 0) * 20}%` }} className={s.score && s.score < PASS_MIN_SKILL ? 'low' : ''} /></div>
            {s.evidence && <p className="small"><span className="muted">What you said:</span> {s.evidence}</p>}
            {s.reason && <p className="small"><span className="muted">Why it earned a {fmtScore(s.score)}:</span> {s.reason}</p>}
            {s.next && <p className="small"><span className="muted">{s.nextLabel || 'How to get a 5 next time'}:</span> {s.next}</p>}
          </div>
        )
      })}
      {r.markings > 1 && <p className="small muted">Marked independently {r.markings} times; each skill takes the middle mark, so one reading can't decide your score. Every quote above was checked against what you really said.</p>}
    </div>
  )
}

// What came out of the talk: interests uncovered, the deal, how the other side moved, and the best deal here.
export function L1Debrief({ r, sc }) {
  const name = sc?.counterpart?.name || 'The other side'
  const found = list(r.found)
  const deal = r.deal || {}
  // From the report (the browser no longer has the role-play's hidden parts); older reports fall back to sc.
  const best = r.debrief ? (r.debrief.best ? { text: r.debrief.best } : null) : list(sc?.deals).find((d) => d.id === 'best')
  return (
    <div className="stack l1-debrief" style={{ gap: '.6rem' }}>
      <h5>What you uncovered</h5>
      {found.length ? (
        <ul className="small">{found.map((f) => {
          const i = r.debrief?.interests?.[f.id] ? { short: r.debrief.interests[f.id] } : list(sc?.interests).find((x) => x.id === f.id)
          return <li key={f.id}><strong>{i ? i.short.replace(/ \(the hidden key\)$/, '') : `Interest ${f.id.replace(/\D/g, '')}`}{f.id === 'i3' ? ' (the hidden key)' : ''}.</strong> You said "{f.learnerQuote}", and {name} said "{f.revealQuote}"</li>
        })}</ul>
      ) : <p className="small">None of {name}'s three hidden interests came out in this talk.</p>}
      <p className="small muted">{found.length} of 3 found. Each one you find opens a better deal for both of you.</p>
      <h5>Your deal</h5>
      <p className="small"><strong>{LEVEL_LABEL[deal.level] || 'No agreement'}.</strong> {deal.agreed}</p>
      {deal.rent && <p className="small">Average rent over the whole lease: <strong>{euro(deal.rent.average)}</strong> a month ({deal.rent.months} months, {euro(deal.rent.total)} in total), worked out from the terms you agreed.</p>}
      {list(r.movement).length > 0 && <>
        <h5>How {name} moved</h5>
        <ul className="small">{list(r.movement).map((m, i) => <li key={i}>{m.move} <span className="muted">After you said "{m.quote}"</span></li>)}</ul>
      </>}
      {best && deal.level !== 'best' && <>
        <h5>The best deal in this role-play</h5>
        <p className="small">{best.text}</p>
      </>}
      {list(r.missedIdeas).length > 0 && <>
        <h5>Ideas you could have tried</h5>
        <ul className="small">{list(r.missedIdeas).map((x, i) => <li key={i}>{x}</li>)}</ul>
      </>}
    </div>
  )
}
