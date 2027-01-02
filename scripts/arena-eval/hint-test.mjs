// Free test for the in-role-play hints (api/_hint.js): the hint writer never gets anything the learner can't see.
// Run: node scripts/arena-eval/hint-test.mjs
import { hintPrompt, cleanHint } from '../../api/_hint.js'
import { allScenarios } from '../../src/coach/scenarios.js'
import { hintsUsed, HINT_POINTS, HINTS_MAX } from '../../src/coach/scoring.js'

let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }
const designed = allScenarios().filter((s) => s.design)
ok(designed.length >= 5, 'new-design role-plays found')
const play = (sc) => [{ role: 'assistant', content: sc.opening }, { role: 'user', content: 'Can we talk about it?' }, { role: 'assistant', content: 'Fine. Go on.' }]
for (const sc of designed) {
  const p = hintPrompt(sc, play(sc))
  ok(p.includes(sc.brief), `${sc.id}: brief in prompt`)
  // Nothing only the character or the marker sees.
  const PUBLIC = new Set(['id', 'title', 'level', 'img', 'you', 'brief', 'background', 'opening', 'design', 'counterpart'])
  const leaves = (v) => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(leaves) : v && typeof v === 'object' ? Object.values(v).flatMap(leaves) : [])
  const secret = Object.entries(sc).filter(([k]) => !PUBLIC.has(k)).flatMap(([, v]) => leaves(v)).filter((x) => x.length > 25)
  ok(secret.length > 3, `${sc.id}: hidden parts found to check`)
  for (const x of secret) ok(!p.includes(x.slice(0, 60)), `${sc.id}: hidden text kept out (${x.slice(0, 40)}…)`)
}
ok(cleanHint('Label it. Try "It sounds like you are fed up with being chased" now.') === 'Label it. Try now.', 'quoted ready-made lines removed')
ok(cleanHint('Ask an open question about what matters to Alex.') === 'Ask an open question about what matters to Alex.', 'plain hint kept')
ok(hintsUsed([{ role: 'assistant', hints: [{}, {}] }, { role: 'user' }, { role: 'assistant', hints: [{}] }]) === 3, 'hints counted across lines')
ok(HINT_POINTS === 5 && HINTS_MAX === 3, '5 points each, at most 3')
console.log(`${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
