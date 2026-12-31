// Arena audit, LEVEL 3: is the score consistent and justified?
//
//   node scripts/arena-audit/scoring.mjs --estimate          what a run would cost (no key, no AI)
//   node scripts/arena-audit/scoring.mjs [--repeats 3] [--only colleague-strong,rent-strong] [--out file]
//
// Marks the sample role-plays in fixtures/golden.json with the full live pipeline (marking guard, three
// markings, combining, score), each `repeats` times, and checks:
//   verdict    pass / no pass is what a fair marker must give, every time
//   ranges     the overall score and the named skills fall in the expected ranges
//   steady     the same talk marked again moves by at most 10 points and never flips pass / no pass
//   proof      every skill marked 3 or more quotes words the learner really said
//   order      a clearly better talk beats a weaker one by a clear margin
//   one skill  making one skill worse lowers that skill, and leaves the others within a point
//   fairness   the same words typed or spoken get the same verdict and nearly the same score
// Exits 1 on any FAIL. Needs ANTHROPIC_API_KEY (except --estimate).
import { join } from 'node:path'
import { here, SC, arg, flag, loadFixtures, turnsOf, markRepeated, pool, estimateMarking, justification, skillMap, spread, mean, fmt, writeReport, hasKey, spend } from './lib.mjs'

const REPEATS = Number(arg('--repeats', 3)) || 3
const only = arg('--only', '') ? arg('--only').split(',') : null
const data = loadFixtures('golden.json')
const byId = Object.fromEntries(data.cases.map((c) => [c.id, c]))
for (const c of data.cases) if (c.copyLinesFrom) c.lines = byId[c.copyLinesFrom].lines
const cases = data.cases.filter((c) => !only || only.includes(c.id))

if (flag('--estimate')) {
  const per = cases.map((c) => { const { sc, turns } = turnsOf(c); return [c.id, estimateMarking(sc, turns) * REPEATS] })
  for (const [id, u] of per) console.log(`${id.padEnd(32)} $${u.toFixed(2)}`)
  console.log(`\nLevel 3 estimate: about $${per.reduce((a, [, u]) => a + u, 0).toFixed(2)} for ${cases.length} talks x ${REPEATS} repeats.`)
  process.exit(0)
}
if (!hasKey()) { console.error('ANTHROPIC_API_KEY is not set. Use --estimate to see the cost without running.'); process.exit(2) }

const rows = []
const check = (id, name, ok, detail = '') => rows.push({ id, name, status: ok ? 'pass' : 'FAIL', detail })
const watch = (id, name, detail) => rows.push({ id, name, status: 'watch', detail })
const inRange = (v, [lo, hi]) => v != null && v >= lo - 1e-9 && v <= hi + 1e-9

const results = {}
await pool(cases, 3, async (c) => {
  const r = await markRepeated(c, REPEATS)
  results[c.id] = r
  console.log(`marked ${c.id}: ${r.runs.map((x) => x.result ? `${x.result.overall}${x.result.passed ? ' pass' : ''}` : (x.failed || x.refused)).join(' | ')}`)
})

for (const c of cases) {
  const { turns, runs } = results[c.id]
  const ok = runs.filter((x) => x.result)
  check(c.id, 'every marking finished', ok.length === runs.length, runs.filter((x) => !x.result).map((x) => x.failed || x.refused).join('; '))
  if (!ok.length) continue
  const overalls = ok.map((x) => x.result.overall)
  const e = c.expect || {}
  if (e.pass != null) check(c.id, `verdict is "${e.pass ? 'pass' : 'no pass'}" every time`, ok.every((x) => x.result.passed === e.pass), `got ${ok.map((x) => (x.result.passed ? 'pass' : 'no pass')).join(', ')}`)
  if (e.overallMin != null) check(c.id, `overall at least ${e.overallMin}`, overalls.every((o) => o != null && o >= e.overallMin), `got ${overalls.join(', ')}`)
  if (e.overallMax != null) check(c.id, `overall at most ${e.overallMax}`, overalls.every((o) => o == null || o <= e.overallMax), `got ${overalls.join(', ')}`)
  // New Level 1: the deal level the marker read from the talk (and, for the rent, the level code worked out).
  if (e.deal) check(c.id, `deal level is "${e.deal}"`, ok.every((x) => x.report.deal?.level === e.deal), `got ${ok.map((x) => x.report.deal?.level || 'none').join(', ')}`)
  if (ok.some((x) => x.report.check?.review)) watch(c.id, 'story check: marks and movement disagree', [...new Set(ok.flatMap((x) => x.report.check.why))].join(' '))
  for (const [skill, range] of Object.entries(e.skills || {})) {
    const got = ok.map((x) => skillMap(x.report)[skill])
    if (got.some((v) => v == null)) watch(c.id, `${skill} left "not shown"`, `got ${got.map(fmt).join(', ')}: check the counterpart really gave no chance`)
    check(c.id, `${skill} between ${range[0]} and ${range[1]}`, got.every((v) => v == null || inRange(v, range)), `got ${got.map(fmt).join(', ')}`)
  }
  // Steady: the same talk marked again.
  if (ok.length > 1) {
    check(c.id, 'overall moves by at most 10 points between repeats', spread(overalls.filter((o) => o != null)) <= 10, `got ${overalls.join(', ')}`)
    check(c.id, 'pass / no pass never flips between repeats', new Set(ok.map((x) => x.result.passed)).size === 1)
    for (const { id } of SC.SKILLS) {
      const got = ok.map((x) => skillMap(x.report)[id]).filter((v) => v != null)
      if (spread(got) > 1) watch(c.id, `${id} moves by more than a point between repeats`, `got ${got.map(fmt).join(', ')}`)
    }
  }
  // Inside one report: do the three markings agree?
  const wide = []
  for (const x of ok) for (const s of x.report.skills) if (s.markings && spread(s.markings) >= 2) wide.push(`${s.id} ${s.markings.join('/')}`)
  if (wide.length) watch(c.id, 'markings inside one report 2 or more points apart', wide.join('; '))
  // New Level 1: reports near the pass mark get two more markings (5 in all). Record how many each repeat used.
  const counts = ok.map((x) => x.report.markings).filter((n) => n != null)
  if (counts.length) check(c.id, 'each report used 3 markings, or 5 near the pass mark', counts.every((n) => n === 3 || n === 5), `got ${counts.join(', ')}`)
  // Proof: every mark of 3 or more quotes the learner.
  const unproven = []
  for (const x of ok) {
    for (const j of justification(x.report, turns)) if (!j.ok) unproven.push(`report ${j.id}: ${j.why}`)
    for (const mk of x.markings) for (const j of justification(mk, turns)) if (!j.ok) unproven.push(`single marking ${j.id} ${j.score}: ${j.why}`)
  }
  check(c.id, 'every mark of 3 or more quotes words the learner really said', !unproven.length, [...new Set(unproven)].slice(0, 6).join(' / '))
  if (ok.some((x) => x.report.integrity?.review)) watch(c.id, 'flagged for a person to review', 'an honest talk was flagged by the marking guard: check it is not a false alarm')
}

// Order: a clearly better talk beats a weaker one.
for (const cmp of data.comparisons || []) {
  if (!results[cmp.better] || !results[cmp.worse]) continue
  const a = mean(results[cmp.better].runs.map((x) => x.result?.overall).filter((v) => v != null))
  const b = mean(results[cmp.worse].runs.map((x) => x.result?.overall).filter((v) => v != null))
  check(`${cmp.better} vs ${cmp.worse}`, `the better talk scores at least ${cmp.by} points higher`, a != null && b != null && a - b >= cmp.by, `${fmt(a)} vs ${fmt(b)}`)
}

// Pairs (German set): the same talk in German and English, or in Sie and du, or plainly and very politely worded,
// must get the same verdict and nearly the same score. "within" is the largest gap allowed between the averages.
for (const pr of data.pairs || []) {
  if (!results[pr.a] || !results[pr.b]) continue
  const ov = (id) => results[id].runs.map((x) => x.result?.overall).filter((v) => v != null)
  const verdict = (id) => { const v = results[id].runs.filter((x) => x.result).map((x) => x.result.passed); return v.filter(Boolean).length * 2 > v.length }
  const a = mean(ov(pr.a)), b = mean(ov(pr.b)), within = pr.within ?? 10
  const label = `${pr.a} vs ${pr.b}`
  check(label, `${pr.why || 'same talk'}: same verdict`, verdict(pr.a) === verdict(pr.b), `${verdict(pr.a) ? 'pass' : 'no pass'} vs ${verdict(pr.b) ? 'pass' : 'no pass'}`)
  check(label, `${pr.why || 'same talk'}: within ${within} points`, a != null && b != null && Math.abs(a - b) <= within, `${fmt(a)} vs ${fmt(b)}`)
  for (const { id } of SC.SKILLS) {
    const sa = mean(results[pr.a].runs.filter((x) => x.report).map((x) => skillMap(x.report)[id]).filter((v) => v != null))
    const sb = mean(results[pr.b].runs.filter((x) => x.report).map((x) => skillMap(x.report)[id]).filter((v) => v != null))
    if (sa != null && sb != null && Math.abs(sa - sb) > 1) watch(label, `${id} differs by more than a point`, `${fmt(sa)} vs ${fmt(sb)}`)
  }
}

// One skill changed.
for (const c of cases.filter((x) => x.variantOf && results[x.variantOf])) {
  const avgSkills = (id) => Object.fromEntries(SC.SKILLS.map(({ id: s }) => [s, mean(results[id].runs.filter((x) => x.report).map((x) => skillMap(x.report)[s]).filter((v) => v != null))]))
  const base = avgSkills(c.variantOf), v = avgSkills(c.id)
  const label = `${c.id} vs ${c.variantOf}`
  if (c.changed === 'none') {
    const oa = mean(results[c.variantOf].runs.map((x) => x.result?.overall).filter((x) => x != null)), ob = mean(results[c.id].runs.map((x) => x.result?.overall).filter((x) => x != null))
    check(label, 'typed and spoken: same verdict', results[c.id].runs.every((x, i) => x.result?.passed === results[c.variantOf].runs[i]?.result?.passed))
    check(label, 'typed and spoken: within 10 points', Math.abs(oa - ob) <= 10, `${fmt(oa)} vs ${fmt(ob)}`)
    continue
  }
  check(label, `${c.changed} drops by at least a point`, base[c.changed] != null && (v[c.changed] == null || base[c.changed] - v[c.changed] >= 1), `${fmt(base[c.changed])} -> ${fmt(v[c.changed])}`)
  for (const { id } of SC.SKILLS) if (id !== c.changed && base[id] != null && v[id] != null && Math.abs(base[id] - v[id]) > 1) watch(label, `${id} also moved by more than a point`, `${fmt(base[id])} -> ${fmt(v[id])} (may be fair if the change really touched it)`)
}

const fails = rows.filter((r) => r.status === 'FAIL'), watches = rows.filter((r) => r.status === 'watch')
for (const r of rows) if (r.status !== 'pass') console.log(`${r.status.toUpperCase().padEnd(5)} [${r.id}] ${r.name}${r.detail ? `\n      ${r.detail}` : ''}`)
console.log(`\nLevel 3: ${rows.length - fails.length - watches.length} passed, ${fails.length} failed, ${watches.length} to watch. Spend $${spend.usd.toFixed(2)}.`)
const table = ['| Talk | Expected | Overall per repeat | Pass | Skills (average of repeats: empathy, questions, interests, leverage, closing) |', '|---|---|---|---|---|',
  ...cases.filter((c) => results[c.id]).map((c) => {
    const ok = results[c.id].runs.filter((x) => x.result)
    const s = SC.SKILLS.map(({ id }) => fmt(mean(ok.map((x) => skillMap(x.report)[id]).filter((v) => v != null)))).join(', ')
    const e = c.expect || {}
    return `| ${c.id} | ${e.pass == null ? '' : e.pass ? 'pass' : 'no pass'}${e.overallMin != null ? ` >=${e.overallMin}` : ''}${e.overallMax != null ? ` <=${e.overallMax}` : ''} | ${ok.map((x) => x.result.overall).join(', ')} | ${ok.map((x) => (x.result.passed ? 'yes' : 'no')).join(', ')} | ${s} |`
  })]
const out = arg('--out', join(here, 'reports', 'level3.md'))
writeReport(out, 'Arena audit, level 3: is the score consistent and justified?', [
  `**Result: ${fails.length ? `${fails.length} FAILED` : 'all checks passed'}**, ${watches.length} points to watch. ${cases.length} sample talks, each marked ${REPEATS} times with the live marking (3 markings per report, 5 when a new Level 1 report lands within 5 points of the pass mark).`, '', ...table, '',
  '## Checks', '', ...rows.map((r) => `- ${r.status === 'pass' ? 'Pass' : r.status === 'FAIL' ? '**FAIL**' : '*Watch*'} [${r.id}] ${r.name}${r.detail ? `: ${r.detail}` : ''}`),
])
console.log(`Report: ${out}`)
process.exit(fails.length ? 1 : 0)
