import { useState } from 'react'
import { Md } from '../ui/md.jsx'

// Module 3, Lesson 5: the eight culture scales as sliders. The learner places "You" and "Them" on each scale;
// the gap between the two markers is drawn, and the biggest gaps are listed at the end. Kept in this browser only.
const KEY = 'hit.cultureScales'
const STOPS = 5
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
const keep = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)) } catch { /* memory only */ } }
const WHO = { you: { label: 'You', color: 'var(--orange)' }, them: { label: 'Them', color: 'var(--navy)' } }

export default function CultureScales({ items }) {
  const [pos, setPos] = useState(load)
  const [who, setWho] = useState('you')
  const place = (n, i) => { const next = { ...pos, [n]: { ...(pos[n] || {}), [who]: i } }; setPos(next); keep(next) }
  const reset = () => { setPos({}); keep({}) }
  const gaps = items.map((it) => ({ it, g: pos[it.n]?.you != null && pos[it.n]?.them != null ? Math.abs(pos[it.n].you - pos[it.n].them) : null }))
  const placed = gaps.filter((x) => x.g != null)
  const big = placed.filter((x) => x.g >= 2).sort((a, b) => b.g - a.g)

  return (
    <section className="activity cscales">
      <div className="activity-head">
        <span className="activity-kind">Try it</span>
        <h3>Map the gap</h3>
        <p className="muted">Think of one counterpart. Choose <strong>You</strong> or <strong>Them</strong>, then tap where each of you sits on every scale. Where the markers are far apart, a yes, a no or a silence is most likely to be misread.</p>
      </div>
      <div className="cscales-pick" role="group" aria-label="Who are you placing?">
        {Object.entries(WHO).map(([k, w]) => (
          <button key={k} type="button" className={'cscales-chip' + (who === k ? ' on' : '')} style={{ '--c': w.color }} onClick={() => setWho(k)} aria-pressed={who === k}>
            <span className="dot" />Placing: {w.label}
          </button>
        ))}
        {placed.length > 0 && <button type="button" className="cscales-clear" onClick={reset}>Clear</button>}
      </div>
      <ol className="cscales-list">
        {gaps.map(({ it, g }) => {
          const p = pos[it.n] || {}
          const lo = Math.min(p.you ?? 99, p.them ?? 99), hi = Math.max(p.you ?? -1, p.them ?? -1)
          const pct = (i) => `${(i / (STOPS - 1)) * 100}%`
          return (
            <li key={it.n} className={'cscale' + (g >= 2 ? ' wide-gap' : '')}>
              <h4>{it.n}. {it.title}</h4>
              <div className="cscale-row">
                <span className="cscale-end left"><strong>{it.left[0]}</strong><span>{it.left[1]}</span></span>
                <div className="cscale-track">
                  <div className="bar" />
                  {g != null && g > 0 && <div className="span" style={{ left: pct(lo), width: `calc(${pct(hi)} - ${pct(lo)})` }} />}
                  {Array.from({ length: STOPS }, (_, i) => (
                    <button key={i} type="button" className="stop" style={{ left: pct(i), ...(p.them === i ? { background: WHO.them.color, borderColor: WHO.them.color } : p.you === i ? { background: WHO.you.color, borderColor: WHO.you.color } : {}) }} onClick={() => place(it.n, i)} aria-label={`Place ${WHO[who].label} at point ${i + 1} of ${STOPS} on ${it.title}`}>
                      {p.you === i && <span className="mk" style={{ background: WHO.you.color }}>You</span>}
                      {p.them === i && <span className={'mk' + (p.you === i ? ' below' : '')} style={{ background: WHO.them.color }}>Them</span>}
                    </button>
                  ))}
                </div>
                <span className="cscale-end right"><strong>{it.right[0]}</strong><span>{it.right[1]}</span></span>
              </div>
              <p className="cscale-watch small"><span className="eyebrow">{g >= 2 ? 'Big gap: watch for' : 'Watch for'}</span> <Md text={it.watch} /></p>
            </li>
          )
        })}
      </ol>
      {placed.length > 0 && (
        <div className="callout-plain">
          <p className="small" style={{ margin: 0 }}>
            {big.length
              ? <>Your biggest gaps: <strong>{big.map((x) => x.it.title).join(', ')}</strong>. Plan one Translate move for each before the conversation, and test your reading with a question.</>
              : <>No big gaps so far ({placed.length} of {items.length} scales placed). Small gaps still matter on the scales that shape a yes, a no and a silence: 1, 2 and 7.</>}
          </p>
        </div>
      )}
    </section>
  )
}
