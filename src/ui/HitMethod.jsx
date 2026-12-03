// The H.I.T. Method on screen: letter badges, the route illustration, the three letter cards
// and the per-module card on each module overview. Content lives in src/content/hit-method.js.
import { LETTERS, ORDER, METHOD, MODULE_LETTERS } from '../content/hit-method.js'

export function HitLetter({ l, size = 'm', title }) {
  const L = LETTERS[l]
  if (!L) return null
  return <span className={`hit-letter hit-${l} hit-letter-${size}`} title={title || L.word} aria-label={L.word}>{l}</span>
}

// The route: pressure on one side, agreement on the other. The dashed short cut over the top is the
// "yes" people give just to make the pressure stop; the course is the road through the three stops.
export function HitRoute() {
  const leads = { H: 'Leads Modules 1 and 5', I: 'Leads Modules 2 and 3', T: 'Leads Modules 4 and 6' }
  return (
    <div className="hit-route" role="img" aria-label="The H.I.T. Method as a route from pressure to agreement: Hold, then Inquire, then Translate. A dashed short cut over the top skips all three and gives in to make the pressure stop. Module 7 trains all three together.">
      <div className="hit-route-track">
        <div className="hit-route-cut" aria-hidden="true">
          <svg viewBox="0 0 1000 120" preserveAspectRatio="none"><path d="M40 118 C 260 -20, 740 -20, 960 118" /></svg>
          <span>The short cut: give in to make the pressure stop</span>
        </div>
        <ol className="hit-route-line" aria-hidden="true">
          <li className="hit-route-end"><span className="dot" /><strong>Pressure</strong></li>
          {ORDER.map((l) => (
            <li key={l} className="hit-route-stop">
              <HitLetter l={l} size="l" />
              <strong>{LETTERS[l].word}</strong>
              <span className="small muted">{LETTERS[l].short}</span>
              <span className="hit-route-mods">{leads[l]}</span>
            </li>
          ))}
          <li className="hit-route-end goal"><span className="dot" /><strong>Agreement</strong></li>
        </ol>
      </div>
      <p className="hit-route-note small muted">Module 7 trains all three together.</p>
    </div>
  )
}

// Three cards: the question each letter answers, what it covers, and what it never means.
export function HitLetterCards() {
  return (
    <div className="hit-cards">
      {ORDER.map((l) => {
        const L = LETTERS[l]
        return (
          <section key={l} className={`hit-card hit-card-${l}`}>
            <h4><HitLetter l={l} /> {L.word} <span className="small muted">· about {L.about}</span></h4>
            <p className="hit-q">"{L.question}"</p>
            <p className="small">{L.covers}</p>
            <p className="small muted">{L.not}</p>
          </section>
        )
      })}
    </div>
  )
}

// On each module overview: where this module sits on the route.
export function HitModuleCard({ module }) {
  const m = MODULE_LETTERS[module.id]
  if (!m) return null
  return (
    <aside className="hit-module" aria-label={`${METHOD.name}: where this module fits`}>
      <div className="hit-module-badges">{m.lead.map((l) => <HitLetter key={l} l={l} size="l" />)}</div>
      <div className="stack" style={{ gap: '.3rem' }}>
        <span className="eyebrow">{METHOD.name} · Hold, Inquire, Translate</span>
        <p style={{ margin: 0, fontWeight: 600 }}>{m.line}</p>
        <p className="small muted" style={{ margin: 0 }}>{m.route}</p>
      </div>
    </aside>
  )
}

// "Where each module fits": the module list with each lead letter in its own colour.
// rows: [number, title, what it trains]; the lead letters come from MODULE_LETTERS.
export function HitModuleTable({ rows }) {
  return (
    <figure className="figure">
      <div className="tablewrap hit-mods-wrap">
        <table className="data hit-mods">
          <thead><tr><th>Module</th><th>Leads with</th><th>What it trains</th></tr></thead>
          <tbody>
            {rows.map(([n, title, trains]) => {
              const lead = MODULE_LETTERS['m' + n]?.lead || []
              return (
                <tr key={n} className={'hit-mods-row lead-' + lead.join('')}>
                  <td className="hit-mods-first"><span className="hit-mods-mod"><span className="hit-mods-n">{n}</span><strong>{title}</strong></span></td>
                  <td><span className="hit-mods-leads">{lead.map((l) => (
                    <span key={l} className={`hit-pill hit-pill-${l}`}><HitLetter l={l} size="s" />{LETTERS[l].word}</span>
                  ))}</span></td>
                  <td>{trains}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </figure>
  )
}
