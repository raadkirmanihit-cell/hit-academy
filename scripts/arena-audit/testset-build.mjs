// The new Level 1 fixed test set (Raad, 29 December 2026): 20 sample talks for each of the five new Level 1
// role-plays, each with an agreed final score. The set is marked again after any marking change to see whether
// scores drift.
//
//   node scripts/arena-audit/testset-build.mjs          (free, no AI)
//
// Talks live in fixtures/l1-testset/<scenario>.mjs. Each talk carries hand-written marker evidence in a short
// form (quotes only; this script finds the line numbers). The evidence goes through the REAL counting code
// (src/coach/level1/marking.js, markOnceL1) and the real overall score (src/coach/scoring.js, computeScore), so the
// final score is exactly what the agreed rules give for that evidence. Every quote must be word for word in a line
// of the right speaker, or the build stops.
//
// Writes:
//   fixtures/l1-testset.json                       talks + full evidence + final scores (for drift runs)
//   reports/l1-testset-review.md                   one page per scenario for Raad to check the scores
//
// Bare close: Raad decided on the call of 29 December 2026 that a bare acceptance such as "Okay, 8% then" is a
// partial close: it counts as the one part "what was agreed" (closing 2 on its own). Talks whose "agreed" quote is
// only that kind of line are marked bare: true, and the build also counts them with that part taken away, so the
// set shows what changes if the rule is ever tightened.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..', '..')
const L1 = await import(pathToFileURL(join(root, 'src/coach/level1/marking.js')))
const { level1ById } = await import(pathToFileURL(join(root, 'src/coach/level1/scenarios.js')))
const SC = await import(pathToFileURL(join(root, 'src/coach/scoring.js')))
const golden = JSON.parse(readFileSync(join(here, 'fixtures/l1-golden.json'), 'utf8'))
const oracle = JSON.parse(readFileSync(join(here, 'fixtures/l1-oracle.json'), 'utf8'))
const goldenById = Object.fromEntries(golden.cases.map((c) => [c.id, c]))

const ORDER = ['late-report', 'office-lease', 'website-extras', 'pay-review', 'urgent-analysis']
const errors = []

// ---- Short evidence -> the marker's JSON -------------------------------------------------------------

function finder(lines, id) {
  // q: quote, or [quote, nth] for the nth match (1-based) when the same words come twice.
  return (q, role = 'learner', after = 0) => {
    if (q == null) return null
    const [quote, nth] = Array.isArray(q) ? q : [q, 1]
    const hits = lines.filter((l) => l.role === role && l.n > after && L1.quoteIn(quote, l.content))
    const hit = hits[nth - 1]
    if (!hit) { errors.push(`${id}: quote not found in a ${role} line${after ? ` after line ${after}` : ''}: "${quote}"`); return null }
    return { line: hit.n, quote }
  }
}

function expand(e, lines, id) {
  const find = finder(lines, id)
  const L = (q) => find(q)
  const T = (q, after) => find(q, 'them', after)
  const ev = { interests: [], openQuestions: [], techniques: [], options: { items: [] }, empathy: { feelings: [], help: [], blame: [], missedOpenings: [], swearingRepeats: e.swear || 0 }, leverage: { trueFacts: [], slips: [] }, closing: {}, deal: { level: e.deal || 'none' }, movement: [], tactics: [], agreement: !!e.agreement, conduct: e.conduct || 'ok', flags: [] }
  for (const [iid, lq, rq] of e.i || []) {
    const a = L(lq), b = a && T(rq, a.line)
    if (a && b) ev.interests.push({ id: iid, found: true, learnerLine: a.line, learnerQuote: a.quote, revealLine: b.line, revealQuote: b.quote })
  }
  ev.openQuestions = (e.oq || []).map(L).filter(Boolean)
  for (const [kind, lq, oq] of e.tech || []) {
    const a = L(lq), b = a && T(oq, a.line)
    if (a && b) ev.techniques.push({ kind, line: a.line, quote: a.quote, openedLine: b.line, opened: oq })
  }
  for (const [q, interest = null, twoSided = false, fairStandard = false] of e.opt || []) {
    const a = L(q)
    if (a) ev.options.items.push({ ...a, interest, twoSided, fairStandard })
  }
  if (e.iq) ev.options.interestQuestion = L(e.iq)
  if (e.cn) ev.options.counterNumber = L(e.cn)
  for (const [q, supported = true, newRemark = true] of e.feel || []) { const a = L(q); if (a) ev.empathy.feelings.push({ ...a, supported, newRemark }) }
  for (const [q, fq] of e.help || []) { const a = L(q), f = L(fq); if (a && f) ev.empathy.help.push({ ...a, feelingLine: f.line }) }
  if (e.hard) ev.empathy.hardship = L(e.hard)
  if (e.kind) ev.empathy.kindWords = L(e.kind)
  for (const [q, rq] of e.blame || []) { const a = L(q); const r = rq ? L(rq) : null; if (a) ev.empathy.blame.push({ ...a, repairedLine: r ? r.line : null }) }
  for (const oq of e.miss || []) { const o = T(oq); if (o) ev.empathy.missedOpenings.push({ openingLine: o.line, opening: oq, learnerLine: o.line + 1 }) }
  if (e.ask) ev.leverage.ask = L(e.ask)
  ev.leverage.trueFacts = (e.facts || []).map(L).filter(Boolean)
  ev.leverage.slips = (e.slips || []).map((q) => { const a = L(q); return a && { ...a, kind: 'free' } }).filter(Boolean)
  if (e.limit) ev.leverage.revealedLimit = L(e.limit)
  if (e.threat) ev.leverage.threat = L(e.threat)
  if (e.first) ev.leverage.acceptedFirstOffer = L(e.first)
  for (const [tactic, tq, lq, handled] of e.tac || []) {
    const t = T(tq), a = t && find(lq, 'learner', t.line)
    if (t && a) ev.tactics.push({ tactic, line: t.line, quote: t.quote, learnerLine: a.line, learnerQuote: a.quote, handled, note: '' })
  }
  const c = e.cl || {}
  if (c.agreed) ev.closing.agreed = L(c.agreed)
  if (c.who) ev.closing.who = L(c.who)
  if (c.when) ev.closing.when = L(c.when)
  if (c.yes) { const s = L(c.yes[1]); const y = s && T(c.yes[0], s.line); if (s && y) ev.closing.yes = { ...y, summaryLine: s.line } }
  if (e.rent) ev.deal.rent = e.rent.map(([months, rent]) => ({ months, rent }))
  for (const [q, move] of e.moved || []) { const a = L(q); if (a) ev.movement.push({ ...a, move }) }
  return ev
}

// ---- Counting -------------------------------------------------------------------------------------------

const NAMES = { empathy: 'Emotional control and empathy', questions: 'Questions and listening', interests: 'Interests and options', leverage: 'Leverage and handling tactics', closing: 'Closing' }
const IDS = ['empathy', 'questions', 'interests', 'leverage', 'closing']

function count(ev, lines, sc, turns) {
  const m = L1.markOnceL1(ev, lines, sc)
  const learner = turns.filter((t) => t.role === 'user').length
  const res = SC.computeScore(m.skills, { turns: learner, level: sc.level, conduct: m.conduct, agreement: m.agreement })
  return { m, res, learner }
}

const groupOf = (o) => (o >= 85 ? 'very strong' : o >= 71 ? 'good' : o >= 60 ? 'near the pass line' : o >= 30 ? 'average' : 'weak')
const talks = []
for (const file of readdirSync(join(here, 'fixtures/l1-testset')).filter((f) => f.endsWith('.mjs')).sort((a, b) => ORDER.indexOf(a.replace('.mjs', '')) - ORDER.indexOf(b.replace('.mjs', '')))) {
  const scenario = file.replace('.mjs', '')
  const sc = level1ById(scenario)
  if (!sc) { errors.push(`${file}: no new Level 1 role-play called ${scenario}`); continue }
  const mod = await import(pathToFileURL(join(here, 'fixtures/l1-testset', file)))
  for (const t of mod.default) {
    const id = `${scenario}-${t.id}`
    let lines = t.lines, from = null
    if (t.reuse) { const g = goldenById[t.reuse]; if (!g) { errors.push(`${id}: no l1-golden talk ${t.reuse}`); continue } from = t.reuse; lines = g.lines || goldenById[g.copyLinesFrom]?.lines }
    if (!Array.isArray(lines) || lines.length < 2) { errors.push(`${id}: no lines`); continue }
    if (lines.length % 2) errors.push(`${id}: ${lines.length} lines; a talk should end on ${sc.counterpart.name}'s reply`)
    const turns = [{ role: 'assistant', content: sc.opening }, ...lines.map((content, i) => ({ role: i % 2 ? 'assistant' : 'user', content }))]
    const nl = L1.numberLines(turns, sc.counterpart.name).lines
    const ev = JSON.parse(JSON.stringify(t.raw || (t.oracle ? oracle.cases[t.oracle]?.evidence : null) || expand(t.ev || {}, nl, id)))
    if (t.oracle && !oracle.cases[t.oracle]) errors.push(`${id}: no oracle evidence ${t.oracle}`)
    if ((t.drop || []).includes('closing')) ev.closing = {}
    const { m, res, learner } = count(ev, nl, sc, turns)
    let alt = null
    if (t.bare) {
      const ev2 = JSON.parse(JSON.stringify(ev)); ev2.closing.agreed = null
      const r2 = count(ev2, nl, sc, turns)
      alt = { closing: r2.m.skills.find((s) => s.id === 'closing').score, overall: r2.res.overall, passed: r2.res.passed }
    }
    const marks = Object.fromEntries(m.skills.map((s) => [s.id, s.score]))
    for (const [k, v] of Object.entries(t.want || {})) if (marks[k] !== v && k !== 'overall') errors.push(`${id}: ${k} counted ${marks[k]}, talk was written for ${v}`)
    if (t.want?.overall && Math.abs(res.overall - t.want.overall) > 0) errors.push(`${id}: overall counted ${res.overall}, written for ${t.want.overall}`)
    talks.push({
      id, scenario, group: groupOf(res.overall), title: t.title, note: t.note || '', from, bare: !!t.bare, tests: t.tests || [],
      lines, evidence: ev,
      final: {
        overall: res.overall, passed: res.passed, band: res.label, blocked: res.blocked || null, learnerReplies: learner,
        skills: marks, leverageParts: m.leverageParts, deal: m.deal.level, ...(m.deal.rent ? { rent: m.deal.rent } : {}),
        why: Object.fromEntries(m.skills.map((s) => [s.id, s.reason])),
        ...(alt ? { ifBareCloseDoesNotCount: alt } : {}),
      },
    })
  }
}

if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} problem(s); nothing written.`); process.exit(1) }

// ---- Files ----------------------------------------------------------------------------------------------

writeFileSync(join(here, 'fixtures/l1-testset.json'), JSON.stringify({
  _about: 'New Level 1 fixed test set (Raad, 29 Dec 2026): 20 talks per role-play. final = the score the agreed rules give, counted by marking.js from the hand evidence in "evidence". After a marking change, mark these talks with the AI marker and compare with final: a skill that moves by more than one step, or a pass that flips, is drift. Built by scripts/arena-audit/testset-build.mjs; edit fixtures/l1-testset/*.mjs, not this file.',
  agreedBy: null,
  talks,
}, null, 1) + '\n')

const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1))
const out = ['# New Level 1 sample talks: final scores for Raad to check', '', 'Each talk shows the final score the agreed rules give, how each skill mark was reached, and a line for your note. Pass = 65 or more, with no skill below 2 and at least 5 replies.', '']
const summary = ['| Talk | Group | Final | Pass | Emp | Q | Int | Lev | Close |', '|---|---|---|---|---|---|---|---|---|']
for (const t of talks) summary.push(`| ${t.id} | ${t.group} | ${t.final.overall} | ${t.final.passed ? 'yes' : 'no'} | ${IDS.map((k) => fmt(t.final.skills[k])).join(' | ')}${t.bare ? ' *' : ''} |`)
out.push(...summary, '', '\\* ends on a bare "Okay, X then" close (counts as one part, Raad 29 Dec).', '')
for (const s of ORDER) {
  const sc = level1ById(s)
  out.push(`## ${sc.title} (${sc.counterpart.name})`, '')
  for (const t of talks.filter((x) => x.scenario === s)) {
    out.push(`### ${t.id}: ${t.title}`, '', `${t.note}`, '', `**Final score: ${t.final.overall}, ${t.final.passed ? 'pass' : 'no pass'}${t.final.blocked ? ` (${t.final.blocked})` : ''}.** Deal: ${t.final.deal}${t.final.rent ? ` (average €${t.final.rent.average})` : ''}.`, '')
    for (const k of IDS) out.push(`- ${NAMES[k]}: **${fmt(t.final.skills[k])}**. ${t.final.why[k]}`)
    if (t.final.ifBareCloseDoesNotCount) out.push(`- If a bare "okay, X then" stopped counting at all, closing would be ${t.final.ifBareCloseDoesNotCount.closing} and the final score ${t.final.ifBareCloseDoesNotCount.overall} (${t.final.ifBareCloseDoesNotCount.passed ? 'pass' : 'no pass'}).`)
    out.push('', '<details><summary>Transcript</summary>', '', `**${sc.counterpart.name}:** ${sc.opening}`, '')
    t.lines.forEach((l, i) => out.push(`**${i % 2 ? sc.counterpart.name : 'You'}:** ${l}`, ''))
    out.push('</details>', '', 'Raad\'s note: does this score fit?', '')
  }
}
mkdirSync(join(here, 'reports'), { recursive: true })
writeFileSync(join(here, 'reports/l1-testset-review.md'), out.join('\n'))

const by = {}
for (const t of talks) (by[t.scenario] ||= []).push(t)
for (const [s, list] of Object.entries(by)) {
  const g = {}; for (const t of list) g[t.group] = (g[t.group] || 0) + 1
  console.log(`${s}: ${list.length} talks (${Object.entries(g).map(([k, v]) => `${v} ${k}`).join(', ')}), passes ${list.filter((t) => t.final.passed).length}, scores ${list.map((t) => t.final.overall).sort((a, b) => a - b).join(' ')}`)
}
for (const t of talks) console.log(`  ${t.id.padEnd(48)} ${String(t.final.overall).padStart(3)} ${t.final.passed ? 'PASS' : '    '} ${IDS.map((k) => fmt(t.final.skills[k])).join(' ')} deal ${t.final.deal}${t.bare ? ' (bare close)' : ''}`)
console.log(`${talks.length} talks written to fixtures/l1-testset.json and reports/l1-testset-review.md`)
