// "Suggested route" card (Raad, 31 December 2026). Before the role-play: Level 1 open the first time, Level 2 folded
// behind a hint, Level 3 not shown (reading the situation is the test there). In the report: every level.
// Text lives in routes.js; nothing here reaches the character or the marking.
import { useEffect, useState } from 'react'
import { routeFor, ROUTE_NOTE } from './routes.js'
import { useArenaDe, routeForView, ROUTE_NOTE_DE } from './arenaDe.js'

export function RouteCard({ sc, after = false }) {
  const de = useArenaDe()
  const deRoute = routeForView(sc?.id, de)
  const route = deRoute || routeFor(sc?.id)
  const g = !!deRoute // German only where the whole route has German
  const design = sc?.design
  const key = `hit.route.${sc?.id}`
  const [open] = useState(() => {
    if (after || design !== 'l1') return false
    try { return localStorage.getItem(key) !== '1' } catch { return true }
  })
  // Remember the first showing after it happened (not inside the initialiser, which React may run twice).
  useEffect(() => { if (!after && design === 'l1') try { localStorage.setItem(key, '1') } catch { /* storage blocked */ } }, [after, design, key])
  if (!route) return null
  if (!after && design !== 'l1' && design !== 'l2') return null
  const title = g ? (after ? 'Der Weg, der hier funktioniert' : design === 'l1' ? 'Empfohlener Weg' : 'Ein Tipp gefällig? Sehen Sie sich einen empfohlenen Weg an')
    : after ? 'The route that works here' : design === 'l1' ? 'Suggested route' : 'Want a hint? See a suggested route'
  return (
    <details className="card route-card" open={open} style={{ padding: '1rem 1.2rem' }}>
      <summary><strong>{title}</strong></summary>
      <p className="small">{route.start}</p>
      <div className="route-flow" role="list">
        {route.steps.map((s, i) => (
          <div key={s.t} className="route-node-wrap" role="listitem">
            <div className={'route-node' + (i === route.steps.length - 1 ? ' last' : '')}>
              <span className="route-num">{i + 1}</span>
              <div><strong>{s.t}</strong><p className="small">{s.d}</p></div>
            </div>
            {i < route.steps.length - 1 && <div className="route-arrow" aria-hidden="true">↓</div>}
          </div>
        ))}
      </div>
      <p className="small muted">{g ? ROUTE_NOTE_DE : ROUTE_NOTE}</p>
    </details>
  )
}
