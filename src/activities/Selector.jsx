import { useState } from 'react'
import { StrategyGrid } from '../diagrams/StrategyGrid.jsx'

const info = {
  competing: { label: 'Competing', why: 'The outcome matters much more to you than the relationship. Hold firm, use your leverage, and stay assertive rather than aggressive.' },
  collaborating: { label: 'Collaborating', why: 'Both the outcome and the relationship matter, and you have time. Explore interests and build a solution where both sides gain.' },
  compromising: { label: 'Compromising', why: 'Both matter moderately, or time is short. Trade concessions to reach a fair middle ground quickly.' },
  avoiding: { label: 'Avoiding', why: 'Neither the outcome nor the relationship is a priority right now. Postpone deliberately, and set a time to revisit if needed.' },
  accommodating: { label: 'Accommodating', why: 'The relationship matters more than this outcome. Yield on purpose, and note the goodwill you\'ve built.' },
}

export function recommend({ outcome, relationship, time }) {
  // outcome/relationship 1–5, time pressure 1–5 (1 = plenty of time, 5 = must decide now)
  const rushed = time >= 4, roomy = time <= 2
  if (outcome <= 2 && relationship <= 2) return time >= 5 ? 'compromising' : 'avoiding' // a decision due now can't be parked
  if (outcome >= 4 && relationship >= 4) return rushed ? 'compromising' : 'collaborating'
  if (outcome >= 4 && relationship <= 3) return 'competing'
  if (relationship >= 4 && outcome <= 3) return 'accommodating'
  // The middle ground: with time to explore, both sides can still gain; under pressure, meet halfway.
  if (outcome >= 3 && relationship >= 3 && roomy) return 'collaborating'
  return 'compromising'
}

// What the time-pressure slider changed, in one line.
function timeNote({ outcome, relationship, time }, rec) {
  const alt = recommend({ outcome, relationship, time: time >= 4 ? 1 : 5 })
  const level = time >= 4 ? 'high' : time <= 2 ? 'low' : 'moderate'
  if (alt === rec) return `Time pressure: ${level}. It doesn't change the choice here${time >= 4 ? ', but keep the talk short and focused' : ''}.`
  return time >= 4
    ? `Time pressure: high. With more time, ${info[alt].label.toLowerCase()} would fit better.`
    : `Time pressure: ${level}. If you had to decide now, ${info[alt].label.toLowerCase()} would fit better.`
}

export default function Selector() {
  const [v, setV] = useState({ outcome: 4, relationship: 4, time: 2 })
  const rec = recommend(v)
  const s = (k, label, lo, hi) => (
    <div className="slider">
      <div className="row"><label htmlFor={'sl-' + k}><strong>{label}</strong></label><span className="tnum muted">{v[k]} / 5</span></div>
      <input id={'sl-' + k} type="range" min="1" max="5" step="1" value={v[k]} onChange={(e) => setV({ ...v, [k]: +e.target.value })} />
      <div className="row small muted"><span>{lo}</span><span>{hi}</span></div>
    </div>
  )
  return (
    <section className="activity" aria-label="Strategy selector">
      <div className="activity-head">
        <span className="activity-kind">Interactive tool</span>
        <h3>Strategy selector</h3>
      </div>
      <div className="cards-2" style={{ alignItems: 'center' }}>
        <div className="stack">
          {s('outcome', 'How important is the outcome?', 'Minor', 'Critical')}
          {s('relationship', 'How important is the relationship?', 'One-off', 'Long-term, vital')}
          {s('time', 'How much time pressure?', 'Plenty of time', 'Must decide now')}
        </div>
        <div className="diagram fit" style={{ padding: '.5rem' }}>
          <StrategyGrid highlight={rec} marker={{ x: v.relationship, y: v.outcome }} compact />
        </div>
      </div>
      <div className="feedback neutral" aria-live="polite">
        <b style={{ color: `var(--s-${rec})` }}>Start with: {info[rec].label}</b>
        <span>{info[rec].why}</span>
        <span className="small">{timeNote(v, rec)}</span>
        <span className="small muted">Also consider the counterpart's position: their needs, interests and leverage. Be ready to shift if they change approach.</span>
      </div>
    </section>
  )
}
