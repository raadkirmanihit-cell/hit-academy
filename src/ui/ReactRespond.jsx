import { useEffect, useRef, useState } from 'react'

// "React or respond" examples under the home video (Raad 2026-12-12: a carousel of the same tiles, one at a time,
// that the visitor can also control). Workplace situations only; amounts are illustrations, not statistics.
// Keep each result tied to something the course teaches (H.I.T. letter or a module skill).
export const RR_EXAMPLES = [
  {
    kicker: 'Client renewal · €40,000 a year · They say',
    them: 'That\'s way over our budget.',
    react: { line: 'OK, I can drop it by 20%.', cost: '−€8,000', result: '€8,000 gone in one sentence, and they now know your price moves when pushed.' },
    respond: { line: 'Help me understand what the budget has to cover.', tag: 'Price held', result: 'They tell you what really matters, so you trade on scope instead of price. That is the I in the H.I.T. Method: Inquire.' },
  },
  {
    kicker: 'Job offer · The hiring manager says',
    them: 'This is the top of the band for this role.',
    react: { line: 'OK, that\'s fine.', cost: 'Raise lost', result: 'You accept the first number, and every future pay rise starts from it.' },
    respond: { line: 'I appreciate that. If the base salary is fixed, could we look at a signing bonus, an annual bonus or an early salary review?', tag: 'Room found', result: 'You turn their limit into a package both sides can agree to. That is the T in the H.I.T. Method: Translate.' },
  },
  {
    kicker: 'Friday, 5 pm · Your manager says',
    them: 'Can you take on one more project? It\'s only small.',
    react: { line: 'Sure, no problem.', cost: 'Weekend gone', result: 'Your workload grows, and your manager learns your limits move whenever they ask.' },
    respond: { line: 'Happy to help. Which of my current projects should move back so this one gets done well?', tag: 'Limits held', result: 'You say yes to the goal and make the trade-off visible. That is the H in the H.I.T. Method: Hold.' },
  },
  {
    kicker: 'Team meeting · A colleague says',
    them: 'Your team always dumps the urgent work on us.',
    react: { line: 'That\'s not true, we\'re all busy.', cost: 'Heat rising', result: 'Now it is a fight about who is right, and the real problem stays on the table.' },
    respond: { line: 'It sounds like the late requests are hitting your team hardest. Which ones hurt most?', tag: 'Heat down', result: 'Naming what they feel lowers the heat, so you can fix the real problem together. That is strategic empathy, from the course.' },
  },
  {
    kicker: 'Supplier contract · Their sales rep says',
    them: 'Sign today, or the discount is gone.',
    react: { line: 'Fine, send it over.', cost: 'Terms unchecked', result: 'You sign under time pressure, before you have checked what you are agreeing to.' },
    respond: { line: 'I want this to work, so I won\'t rush it. What changes on your side if we sign on Thursday?', tag: 'Time won', result: 'Deadlines often move once you ask what is really behind them. That is the I in the H.I.T. Method: Inquire.' },
  },
]

const INTERVAL = 8000

const Cross = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
const Tick = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
const Chevron = ({ left }) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={left ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></svg>

export function ReactRespondCarousel({ examples = RR_EXAMPLES }) {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [tick, setTick] = useState(0) // restarts the timer after a manual change
  const touch = useRef(null)
  const n = examples.length
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (paused || reduced || n < 2) return
    const t = setTimeout(() => setI((v) => (v + 1) % n), INTERVAL)
    return () => clearTimeout(t)
  }, [i, paused, reduced, n, tick])

  const go = (to) => { setI(((to % n) + n) % n); setTick((t) => t + 1) }

  return (
    <figure
      className="rr-card rr-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="React or respond: workplace examples"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setPaused(false) }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        if (touch.current == null) return
        const dx = e.changedTouches[0].clientX - touch.current
        touch.current = null
        if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1))
      }}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1) }}
    >
      <div className="rr-slides">
        {examples.map((ex, k) => (
          <div key={k} className={'rr-slide' + (k === i ? ' on' : '')} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`} aria-hidden={k !== i}>
            <div className="rr-head">
              <span className="rr-avatar" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" /></svg></span>
              <div className="rr-said"><span className="rr-kicker">{ex.kicker}</span><p className="rr-quote">“{ex.them}”</p></div>
            </div>
            <div className="rr-paths">
              <div className="rr-path react">
                <div className="rr-top"><span className="rr-kicker">If you react</span><span className="rr-cost">{ex.react.cost}</span></div>
                <p className="rr-reply"><s>“{ex.react.line}”</s></p>
                <p className="rr-result"><span className="rr-mark" aria-hidden="true"><Cross /></span>{ex.react.result}</p>
              </div>
              <div className="rr-path respond">
                <div className="rr-top"><span className="rr-kicker">If you respond</span><span className="rr-cost good">{ex.respond.tag}</span></div>
                <p className="rr-reply">“{ex.respond.line}”</p>
                <p className="rr-result"><span className="rr-mark" aria-hidden="true"><Tick /></span>{ex.respond.result}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="rr-controls">
        <button type="button" className="rr-arrow" onClick={() => go(i - 1)} aria-label="Previous example"><Chevron left /></button>
        <div className="rr-dots">
          {examples.map((_, k) => (
            <button key={k} type="button" className={'rr-dot' + (k === i ? ' on' : '')} onClick={() => go(k)} aria-label={`Show example ${k + 1}`} aria-current={k === i}>
              {k === i && !paused && !reduced && <span className="rr-dot-fill" key={`${i}-${tick}`} style={{ animationDuration: `${INTERVAL}ms` }} />}
            </button>
          ))}
        </div>
        <button type="button" className="rr-arrow" onClick={() => go(i + 1)} aria-label="Next example"><Chevron /></button>
      </div>
      <figcaption>One sentence decides who sets the terms. Learn the difference in the course, then practise it in the Arena until it's automatic.</figcaption>
    </figure>
  )
}
