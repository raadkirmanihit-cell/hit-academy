// "Suggested route" card (Raad, 31 December 2026). Before the role-play: Level 1 open the first time, Level 2 folded
// behind a hint, Level 3 not shown (reading the situation is the test there). In the report: every level.
// Text lives in routes.js; nothing here reaches the character or the marking.
import { useEffect, useState } from 'react'
import { routeFor, ROUTE_NOTE } from './routes.js'

export function RouteCard({ sc, after = false }) {
  const route = routeFor(sc?.id)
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
  const title = after ? 'The route that works here' : design === 'l1' ? 'Suggested route' : 'Want a hint? See a suggested route'
  return (
    <details className="card route-card" open={open} style={{ padding: '1rem 1.2rem' }}>
      <summary><strong>{title}</strong></summary>
      <p className="small">{route.start}</p>
      <ol className="small route-steps" style={{ paddingLeft: '1.3rem' }}>
        {route.steps.map((s) => <li key={s.t}><strong>{s.t}.</strong> {s.d}</li>)}
      </ol>
      <p className="small muted">{ROUTE_NOTE}</p>
    </details>
  )
}
