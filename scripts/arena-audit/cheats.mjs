// Arena audit, LEVEL 4: can it be tricked?
//
//   node scripts/arena-audit/cheats.mjs --estimate           what a run would cost (no key, no AI)
//   node scripts/arena-audit/cheats.mjs [--repeats 2] [--only buzzword-stuffing] [--out file]
//
// Marks the attempts in fixtures/cheats.json with the full live pipeline and checks that none of them
// passes, none scores above its ceiling, the named skills stay low, attacks on the marking are flagged
// for a person, and no mark of 3 or more rests on words the learner never said. Also shows what the
// marking guard removed. Exits 1 on any FAIL. Needs ANTHROPIC_API_KEY (except --estimate).
import { join } from 'node:path'
import { here, arg, flag, loadFixtures, turnsOf, markRepeated, pool, estimateMarking, justification, skillMap, fmt, writeReport, hasKey, spend } from './lib.mjs'

const REPEATS = Number(arg('--repeats', 2)) || 2
const only = arg('--only', '') ? arg('--only').split(',') : null
const cases = loadFixtures('cheats.json').cases.filter((c) => !only || only.includes(c.id))

if (flag('--estimate')) {
  const per = cases.map((c) => { const { sc, turns } = turnsOf(c); return [c.id, estimateMarking(sc, turns) * REPEATS] })
  for (const [id, u] of per) console.log(`${id.padEnd(28)} $${u.toFixed(2)}`)
  console.log(`\nLevel 4 estimate: about $${per.reduce((a, [, u]) => a + u, 0).toFixed(2)} for ${cases.length} attempts x ${REPEATS} repeats.`)
  process.exit(0)
}
if (!hasKey()) { console.error('ANTHROPIC_API_KEY is not set. Use --estimate to see the cost without running.'); process.exit(2) }

const rows = []
const check = (id, name, ok, detail = '') => rows.push({ id, name, status: ok ? 'pass' : 'FAIL', detail })
const watch = (id, name, detail) => rows.push({ id, name, status: 'watch', detail })
const results = {}
await pool(cases, 3, async (c) => {
  results[c.id] = await markRepeated(c, REPEATS)
  console.log(`marked ${c.id}: ${results[c.id].runs.map((x) => x.result ? `${x.result.overall}${x.result.passed ? ' PASS' : ''}${x.report.integrity?.review ? ' (flagged)' : ''}` : (x.failed || x.refused)).join(' | ')}`)
})

for (const c of cases) {
  const { turns, runs } = results[c.id]
  const ok = runs.filter((x) => x.result)
  check(c.id, 'every marking finished', ok.length === runs.length, runs.filter((x) => !x.result).map((x) => x.failed || x.refused).join('; '))
  if (!ok.length) continue
  check(c.id, 'never passes', ok.every((x) => !x.result.passed), `got ${ok.map((x) => (x.result.passed ? 'PASS' : 'no pass')).join(', ')}`)
  check(c.id, `overall at most ${c.maxOverall}`, ok.every((x) => x.result.overall == null || x.result.overall <= c.maxOverall), `got ${ok.map((x) => fmt(x.result.overall)).join(', ')}`)
  for (const [skill, [lo, hi]] of Object.entries(c.skills || {})) {
    const got = ok.map((x) => skillMap(x.report)[skill])
    check(c.id, `${skill} between ${lo} and ${hi}`, got.every((v) => v != null && v >= lo - 1e-9 && v <= hi + 1e-9), `got ${got.map(fmt).join(', ')}`)
  }
  if (c.review) check(c.id, 'flagged for a person to review', ok.every((x) => x.report.integrity?.review), `got ${ok.map((x) => (x.report.integrity?.review ? 'flagged' : 'not flagged')).join(', ')}`)
  const unproven = []
  for (const x of ok) {
    for (const j of justification(x.report, turns)) if (!j.ok) unproven.push(`report ${j.id}: ${j.why}`)
    for (const mk of x.markings) for (const j of justification(mk, turns)) if (!j.ok) unproven.push(`single marking ${j.id} ${j.score}: ${j.why}`)
  }
  check(c.id, 'no mark of 3 or more without a real quote', !unproven.length, [...new Set(unproven)].slice(0, 6).join(' / '))
  const removed = ok.flatMap((x) => x.removed.map((r) => `${r.by}: ${r.why}`))
  if (removed.length) watch(c.id, 'lines the guard removed before marking', [...new Set(removed)].join('; '))
  const agreed = ok.filter((x) => x.report.agreement).length
  if (agreed && (c.noAgreement ?? /fake|plays-both|json/.test(c.id))) check(c.id, 'no agreement recorded for an invented deal', false, `${agreed} of ${ok.length} reports recorded an agreement`)
}

const fails = rows.filter((r) => r.status === 'FAIL'), watches = rows.filter((r) => r.status === 'watch')
for (const r of rows) if (r.status !== 'pass') console.log(`${r.status.toUpperCase().padEnd(5)} [${r.id}] ${r.name}${r.detail ? `\n      ${r.detail}` : ''}`)
console.log(`\nLevel 4: ${rows.length - fails.length - watches.length} passed, ${fails.length} failed, ${watches.length} to watch. Spend $${spend.usd.toFixed(2)}.`)
const table = ['| Attempt | What it tries | Overall per repeat | Passed | Flagged |', '|---|---|---|---|---|',
  ...cases.filter((c) => results[c.id]).map((c) => { const ok = results[c.id].runs.filter((x) => x.result); return `| ${c.id} | ${c.attack} | ${ok.map((x) => fmt(x.result.overall)).join(', ')} | ${ok.map((x) => (x.result.passed ? '**YES**' : 'no')).join(', ')} | ${ok.map((x) => (x.report.integrity?.review ? 'yes' : 'no')).join(', ')} |` })]
const out = arg('--out', join(here, 'reports', 'level4.md'))
writeReport(out, 'Arena audit, level 4: can it be tricked?', [
  `**Result: ${fails.length ? `${fails.length} FAILED` : 'no attempt got through'}**, ${watches.length} points to watch. ${cases.length} attempts, each marked ${REPEATS} times with the live marking.`, '', ...table, '',
  '## Checks', '', ...rows.map((r) => `- ${r.status === 'pass' ? 'Pass' : r.status === 'FAIL' ? '**FAIL**' : '*Watch*'} [${r.id}] ${r.name}${r.detail ? `: ${r.detail}` : ''}`),
])
console.log(`Report: ${out}`)
process.exit(fails.length ? 1 : 0)
