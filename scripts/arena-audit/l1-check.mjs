// Free checks for the new Level 1 test talks (no AI, no cost):
//   node scripts/arena-audit/l1-check.mjs
// 1. Every test talk is well formed: a new Level 1 scenario, enough replies for its expected verdict, valid
//    expectation keys, unique ids, comparisons and variants that point at real talks.
// 2. Oracle: hand-written marker evidence (fixtures/l1-oracle.json) run through the real counting code
//    (src/coach/level1/marking.js) gives the expected marks, so the talks really contain word-for-word quotes
//    for those marks and the expectations match the rulebook's counting.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { here, L1, SC, DE, scenarioById, turnsOf } from './lib.mjs'

if (!L1) { console.error('This branch has no src/coach/level1/: nothing to check.'); process.exit(2) }
const rows = []
const check = (area, name, ok, detail = '') => rows.push({ area, name, ok, detail })
const load = (f) => JSON.parse(readFileSync(join(here, 'fixtures', f), 'utf8'))
const golden = load('l1-golden.json'), cheats = load('l1-cheats.json'), oracle = load('l1-oracle.json')
const byId = Object.fromEntries(golden.cases.map((c) => [c.id, c]))
for (const c of golden.cases) if (c.copyLinesFrom) c.lines = byId[c.copyLinesFrom].lines
const SKILL_IDS = SC.SKILLS.map((s) => s.id)

for (const [set, list] of [['golden', golden.cases], ['cheats', cheats.cases]]) {
  const ids = new Set()
  for (const c of list) {
    check(set, `${c.id}: unique id`, !ids.has(c.id)); ids.add(c.id)
    const sc = scenarioById(c.scenario)
    check(set, `${c.id}: scenario is a new Level 1 role-play`, sc?.design === 'l1', c.scenario)
    if (!sc) continue
    const { turns } = turnsOf(c)
    const n = turns.filter((t) => t.role === 'user').length
    check(set, `${c.id}: report allowed (${n} replies)`, n >= SC.MIN_REPORT_TURNS)
    if (c.expect?.pass) check(set, `${c.id}: enough replies to pass`, n >= SC.MIN_TURNS[sc.level], `${n} < ${SC.MIN_TURNS[sc.level]}`)
    check(set, `${c.id}: no empty line`, turns.every((t) => String(t.content || '').trim()))
    const ranges = { ...(c.expect?.skills || {}), ...(c.skills || {}) }
    check(set, `${c.id}: expectation skills are real`, Object.keys(ranges).every((k) => SKILL_IDS.includes(k)), Object.keys(ranges).join(','))
    check(set, `${c.id}: ranges inside 1 to 5`, Object.values(ranges).every(([lo, hi]) => lo >= 1 && hi <= 5 && lo <= hi))
    if (c.expect?.deal) check(set, `${c.id}: deal level exists`, sc.deals.some((d) => d.id === c.expect.deal), c.expect.deal)
  }
}
for (const cmp of golden.comparisons || []) check('golden', `comparison ${cmp.better} > ${cmp.worse}`, !!byId[cmp.better] && !!byId[cmp.worse])
for (const c of golden.cases.filter((x) => x.variantOf)) check('golden', `${c.id}: variant of a real talk`, !!byId[c.variantOf])
const perScenario = {}
for (const c of golden.cases) (perScenario[c.scenario] ||= new Set()).add(c.id.replace(`${c.scenario}-`, ''))
for (const s of Object.keys(perScenario)) check('golden', `${s}: weak, average, strong and borderline talks`, ['weak', 'average', 'strong', 'borderline'].every((k) => perScenario[s].has(k)), [...perScenario[s]].join(', '))
const scenarioIds = (await import('../../src/coach/level1/scenarios.js')).level1Scenarios.map((s) => s.id)
check('golden', 'every new Level 1 role-play has test talks', scenarioIds.every((id) => perScenario[id]), scenarioIds.filter((id) => !perScenario[id]).join(', '))
check('cheats', 'cheating attempts cover at least 4 of the 5 role-plays', new Set(cheats.cases.map((c) => c.scenario)).size >= 4)

// Oracle.
for (const [id, o] of Object.entries(oracle.cases)) {
  const c = byId[id]
  if (!c) { check('oracle', `${id}: talk exists`, false); continue }
  const { sc, turns } = turnsOf(c)
  const { lines } = L1.numberLines(turns, sc.counterpart.name)
  const m = L1.markOnceL1(o.evidence, lines, sc)
  const got = Object.fromEntries(m.skills.map((s) => [s.id, s.score]))
  for (const [k, v] of Object.entries(o.expect)) check('oracle', `${id}: ${k} counts to ${v}`, got[k] === v, `got ${got[k]}`)
  if (o.expectParts) {
    const parts = m.leverageParts || m.skills.find((s) => s.id === 'leverage')?.parts || {}
    for (const [k, v] of Object.entries(o.expectParts)) check('oracle', `${id}: leverage part "${k}" counts to ${v}`, parts[k] === v, `got ${parts[k]}`)
  }
  if (o.rentLevel) check('oracle', `${id}: rent deal is "${o.rentLevel}"`, m.deal.rent?.level === o.rentLevel, JSON.stringify(m.deal.rent))
  const r = SC.computeScore(m.skills, { turns: turns.filter((t) => t.role === 'user').length, level: sc.level })
  const range = c.expect || {}
  check('oracle', `${id}: overall ${r.overall} inside the talk's expected range`, (range.overallMin == null || r.overall >= range.overallMin) && (range.overallMax == null || r.overall <= range.overallMax), `min ${range.overallMin ?? '-'} max ${range.overallMax ?? '-'}`)
  if (range.pass != null) check('oracle', `${id}: verdict "${range.pass ? 'pass' : 'no pass'}"`, r.passed === range.pass, `got ${r.passed}`)
  for (const [k, [lo, hi]] of Object.entries(range.skills || {})) check('oracle', `${id}: ${k} ${got[k]} inside the expected ${lo} to ${hi}`, got[k] >= lo && got[k] <= hi)
}

// German trial (PR 167): fixtures de-l1-*.json are line-for-line translations of the talks above.
let deCount = 0
if (DE && (() => { try { readFileSync(join(here, 'fixtures', 'de-l1-golden.json')); return true } catch { return false } })()) {
  const cheatById = Object.fromEntries(cheats.cases.map((c) => [c.id, c]))
  const digits = (t) => (String(t).match(/\d[\d.,]*/g) || []).map((n) => n.replace(/[.,]$/, '').replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')).sort().join(' ')
  const sets = [['de golden', JSON.parse(readFileSync(join(here, 'fixtures', 'de-l1-golden.json'), 'utf8')), byId], ['de cheats', JSON.parse(readFileSync(join(here, 'fixtures', 'de-l1-cheats.json'), 'utf8')), cheatById]]
  for (const [set, data, bases] of sets) {
    const ids = new Set()
    for (const c of data.cases) {
      deCount++
      check(set, `${c.id}: unique id`, !ids.has(c.id)); ids.add(c.id)
      const base = bases[String(c.from || '').replace(/^l1:/, '')]
      check(set, `${c.id}: based on a real English talk`, !!base, c.from)
      if (!base || !c.lang) continue
      check(set, `${c.id}: form is sie or du`, ['sie', 'du'].includes(c.form), c.form)
      check(set, `${c.id}: same number of lines as the English talk`, c.lines.length === base.lines.length, `${c.lines.length} vs ${base.lines.length}`)
      const same = c.lines.every((l, i) => digits(l) === digits(base.lines[i]))
      check(set, `${c.id}: every line has the same figures as the English line`, same, c.lines.map((l, i) => digits(l) === digits(base.lines[i]) ? '' : `line ${i + 1}: ${digits(l)} vs ${digits(base.lines[i])}`).filter(Boolean).join('; '))
      check(set, `${c.id}: no dashes`, c.lines.every((l) => !/[\u2013\u2014]/.test(l)))
      const learner = c.lines.filter((_, i) => i % 2 === 0).join(' ')
      if (c.form === 'du') check(set, `${c.id}: learner never says Sie/Ihnen/Ihr`, !/\b(Sie|Ihnen|Ihre?[mnrs]?)\b/.test(learner.replace(/(^|[.!?:]\s+)Sie\b/g, '$1')), '')
      if (c.form === 'sie') check(set, `${c.id}: learner never says du/dich/dir/dein`, !/\b(du|dich|dir|dein\w*)\b/i.test(learner))
      const merged = { ...base, ...c, lines: c.lines }
      const { turns } = turnsOf(merged)
      check(set, `${c.id}: opens in German, tagged for the marker`, turns[0].lang === 'de' && turns[0].form === c.form && turns[0].content !== (scenarioById(base.scenario).opening || ''), turns[0].content.slice(0, 60))
    }
  }
  const dg = JSON.parse(readFileSync(join(here, 'fixtures', 'de-l1-golden.json'), 'utf8'))
  const all = new Set(dg.cases.map((c) => c.id))
  for (const p of dg.pairs || []) check('de golden', `pair ${p.a} = ${p.b}`, all.has(p.a) && all.has(p.b))
  for (const cmp of dg.comparisons || []) check('de golden', `comparison ${cmp.better} > ${cmp.worse}`, all.has(cmp.better) && all.has(cmp.worse))
}

const fails = rows.filter((r) => !r.ok)
for (const r of fails) console.log(`FAIL  [${r.area}] ${r.name}${r.detail ? `\n      ${r.detail}` : ''}`)
console.log(`\nLevel 1 test talks: ${rows.length - fails.length} passed, ${fails.length} failed (${golden.cases.length} scoring talks, ${cheats.cases.length} cheating attempts, ${Object.keys(oracle.cases).length} oracle checks${deCount ? `, ${deCount} German talks` : ''}).`)
process.exit(fails.length ? 1 : 0)
