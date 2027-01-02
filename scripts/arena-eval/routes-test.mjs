// Free check of the "Suggested route" texts (src/coach/routes.js): one route per new-design role-play, seven steps,
// house style (no dashes), and nothing that names what is hidden. Run: node scripts/arena-eval/routes-test.mjs
import { ROUTES, ROUTE_NOTE, PHASES } from '../../src/coach/routes.js'
import { level1Scenarios } from '../../src/coach/level1/scenarios.js'
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }
for (const sc of level1Scenarios) ok(ROUTES[sc.id], `route for ${sc.id}`)
for (const [id, r] of Object.entries(ROUTES)) {
  ok(r.start && r.steps.length === 5, `${id}: start + 5 steps`)
  ok(r.steps.every((s, i) => s.t === PHASES[i]), `${id}: the same five phases in order`)
  ok(r.steps.every((s) => s.d.split(/\s+/).length <= 20), `${id}: high level (20 words a step at most)`)
  const text = [r.start, ...r.steps.flatMap((s) => [s.t, s.d])].join(' ')
  ok(!/[\u2013\u2014]/.test(text), `${id}: no dashes`)
  ok(!/hidden key|hidden interest|\bclue\b|best deal/i.test(text), `${id}: names nothing hidden`)
  ok(/close/i.test(r.steps[4].t), `${id}: ends with closing`)
}
// Nothing in a route may quote a Level 1 clue or a hidden interest.
for (const sc of level1Scenarios) {
  const text = JSON.stringify(ROUTES[sc.id]).toLowerCase()
  for (const c of sc.clues || []) ok(!text.includes(c.toLowerCase()), `${sc.id}: clue "${c}" not in route`)
}
ok(ROUTE_NOTE && !/[\u2013\u2014]/.test(ROUTE_NOTE), 'note')
console.log(`${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
