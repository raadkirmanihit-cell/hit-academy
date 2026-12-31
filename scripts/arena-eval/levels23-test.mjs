// Free checks for the new Levels 2 and 3 (no AI): the same rulebook shape as Level 1, the level differences
// (no closing nudge, the character may walk out, the recap switch), the preview switch, the style variants,
// the browser bundle keeping the hidden parts out, and the copy rules (British style, no dashes, nothing hidden
// in titles and briefs). Run: node scripts/arena-eval/levels23-test.mjs
import { level1Scenarios } from '../../src/coach/level1/scenarios.js'
import { level2Scenarios } from '../../src/coach/level2/scenarios.js'
import { level3Scenarios } from '../../src/coach/level3/scenarios.js'
import { L1_SPAR_RULES, L1_MARK_PROMPT, LEVEL_PLAY, levelPlay } from '../../src/coach/level1/prompts.js'
import { numberLines, markOnceL1, combineL1, skillNameFor } from '../../src/coach/level1/marking.js'
import { scenariosFor, scenarioById, allScenarios, designTag } from '../../src/coach/scenarios.js'
import { isRulebook, levelLive } from '../../src/coach/level1/switch.js'
import { stripSecrets, SECRET_FIELDS } from '../strip-scenario-secrets.mjs'
import { readFileSync } from 'node:fs'
import { parseAst } from 'rollup/parseAst'

let pass = 0, fail = 0
const ok = (cond, label) => { if (cond) pass++; else { fail++; console.log('FAIL', label) } }
const eq = (a, b, label) => ok(JSON.stringify(a) === JSON.stringify(b), `${label}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`)

// ---- shape: five a level, the same parts as Level 1
eq(level2Scenarios.length, 5, 'Level 2: five role-plays')
eq(level3Scenarios.length, 5, 'Level 3: five role-plays')
ok(level2Scenarios.every((s) => s.design === 'l2' && s.level === 'Intermediate'), 'Level 2: design l2, Intermediate')
ok(level3Scenarios.every((s) => s.design === 'l3' && s.level === 'Advanced'), 'Level 3: design l3, Advanced')
const ids = allScenarios().map((s) => s.id)
eq(ids.length, new Set(ids).size, 'every role-play id is unique (old and new)')
const names = [...level1Scenarios, ...level2Scenarios, ...level3Scenarios].map((s) => s.counterpart.name)
eq(names.length, new Set(names).size, 'every new counterpart has their own name')

const TYPE_WORDS = /\b(angry|anger|defensive|cold|proud|sarcastic|charming|charm|avoid|avoider|hurry|hurried|afraid|fear|hidden|interest|bluff|tactic|nibble|flattery|unnoticed|lonely|left out|bonus depends|target of|ultimatum)\b/i
const SHEET_PARTS = ['PERSONALITY', 'WHAT ONLY YOU KNOW', 'Interest 1', 'Interest 2', 'Interest 3, the hidden key', 'First clue', 'second, clearer clue', 'STRESS MOMENT', 'HOW YOU MOVE', 'WHAT EACH INTEREST UNLOCKS', 'LAST HESITATION', 'CALLING A BLUFF', 'WRONG BUTTONS', 'WITHIN THE LIMITS', 'RAPPORT']
for (const s of [...level2Scenarios, ...level3Scenarios]) {
  const shown = [s.title, s.you, s.brief, ...(s.background || []).flatMap((b) => [b.h, ...(b.items || [])])].join(' \n ')
  const hit = shown.match(TYPE_WORDS)
  ok(!hit, `${s.id}: title and brief reveal nothing hidden${hit ? ` (found "${hit[0]}")` : ''}`)
  const all = JSON.stringify(s)
  ok(!/[\u2014\u2013]| - /.test(all), `${s.id}: no dashes as punctuation`)
  ok(!/\b(color|realize|organize|apologize|analyze|center|favor|behavior|program\b)\w*/i.test(all), `${s.id}: British spelling`)
  ok(s.interests.length === 3 && s.interests.map((i) => i.id).join() === 'i1,i2,i3', `${s.id}: three interests`)
  ok(s.interests.every((i) => i.short && i.unlocks), `${s.id}: every interest unlocks something`)
  ok(/hidden key/.test(s.interests[2].short), `${s.id}: the third interest is the hidden key`)
  ok(['best', 'middle', 'weak', 'poor'].every((d) => s.deals.some((x) => x.id === d)), `${s.id}: four deal levels`)
  eq(s.clues.length, 3, `${s.id}: hint + two key clues`)
  eq(s.tactics.length, 3, `${s.id}: three tactics`)
  for (const part of SHEET_PARTS) ok(s.sheet.includes(part), `${s.id}: sheet has ${part}`)
  ok(!/CLOSING NUDGE/.test(s.sheet), `${s.id}: no closing nudge (decided: none at Levels 2 and 3)`)
  ok(s.opening && s.counterpart?.voices?.default && s.img, `${s.id}: opening, voice and picture`)
  ok(!s.rentDeal, `${s.id}: no rent maths (Chris only)`)
  const spar = L1_SPAR_RULES(s), mark = L1_MARK_PROMPT(s, '[1] LEARNER: hi', '')
  const p = levelPlay(s)
  ok(spar.includes(`This is Level ${p.n} (${p.name})`) && spar.includes(`HOW LEVEL ${p.n} WORKS`), `${s.id}: prompt names its level`)
  ok(spar.includes('you may walk out') && !spar.includes('At Level 1 you never walk out'), `${s.id}: may walk out`)
  ok(spar.includes('There is no closing nudge at this level') && !spar.includes('CLOSING NUDGE from your sheet'), `${s.id}: no closing nudge in the rules`)
  ok(spar.includes('Never sum up the deal'), `${s.id}: never sums up (recap test off)`)
  ok(mark.includes(`marker for a Level ${p.n} Arena role-play`), `${s.id}: marker told the level`)
  const own = (spar + mark).replace(/an em dash \(—\) or a spaced en dash \( – \)/g, '').replace(/2–4/g, '')
  ok(!/[\u2014\u2013]/.test(own), `${s.id}: no long dashes in prompts`)
}

// ---- Level 1 keeps its own rules
for (const s of level1Scenarios) {
  const spar = L1_SPAR_RULES(s)
  ok(spar.includes('This is Level 1 (Beginner)') && spar.includes('At Level 1 you never walk out') && spar.includes('CLOSING NUDGE from your sheet') && !spar.includes('YOUR COMMUNICATION STYLE'), `${s.id}: Level 1 rules unchanged`)
}

// ---- the recap switch (open with Raad): on, the character recaps with a slip; off (default), never sums up
ok(!LEVEL_PLAY.l2.recapTest && !LEVEL_PLAY.l3.recapTest, 'recap test off by default')
const on = L1_SPAR_RULES(level3Scenarios[0], { ...LEVEL_PLAY.l3, recapTest: true })
ok(on.includes('recap it in your own words and get one agreed detail slightly wrong'), 'recap test: Level 3 wording when switched on')

// ---- Level 3 style variants (Arena style quiz)
for (const s of level3Scenarios) {
  for (const k of ['linear', 'multi', 'reactive']) {
    const v = scenarioById(`${s.id}@${k}`)
    ok(v && v.styleKey === k && v.commStyle && v.opening === s.styles[k].opening, `${s.id}@${k}: style variant builds`)
    ok(v && L1_SPAR_RULES(v).includes('YOUR COMMUNICATION STYLE'), `${s.id}@${k}: style reaches the character`)
  }
}
ok(level2Scenarios.every((s) => !s.styles), 'Level 2: no style variants (as before)')

// ---- switch: students keep the old levels until a switch says new; admins see everything
ok(!levelLive('Intermediate') && !levelLive('Advanced'), 'switch: Levels 2 and 3 default to old')
const student = scenariosFor('standard')
ok(student.every((s) => !['l2', 'l3'].includes(s.design)), 'switch: students see no new Level 2 or 3 by default')
ok(student.some((s) => s.level === 'Intermediate') && student.some((s) => s.level === 'Advanced'), 'switch: old Levels 2 and 3 still there')
const admin = scenariosFor('standard', { admin: true })
eq(admin.filter((s) => s.design === 'l2').length, 5, 'switch: admins see the five new Level 2')
eq(admin.filter((s) => s.design === 'l3').length, 5, 'switch: admins see the five new Level 3')
ok(!scenariosFor('company', { admin: true }).some((s) => s.id === 'job-offer'), 'company edition: no job offer (salary talk), as before')
eq(designTag(level2Scenarios[0]), 'Preview: new design', 'admin tag: preview')
eq(designTag(scenarioById('fleet')), 'Current design', 'admin tag: old design is current')
ok(scenarioById('fleet') && scenarioById('escalation') && scenarioById('salary') && scenarioById('budget'), 'old role-plays still exist (fallback)')

// ---- marking: the same counting, tagged with the level's design, new skill names
for (const s of [level2Scenarios[0], level3Scenarios[0]]) {
  const { lines } = numberLines([{ role: 'assistant', content: s.opening }, { role: 'user', content: 'Thanks. What matters most to you here?' }], s.counterpart.name)
  const r = combineL1([markOnceL1({ openQuestions: [{ line: 2, quote: 'What matters most to you here?' }] }, lines, s)])
  eq(r.design, s.design, `${s.id}: report tagged ${s.design}`)
  ok(isRulebook(r), `${s.id}: report read as rulebook design`)
  eq(r.skills.find((k) => k.id === 'questions').score, 2, `${s.id}: an open question, nothing found = 2`)
}
eq(skillNameFor('leverage', 'l2'), 'Leverage and handling tactics', 'names: Level 2 uses the new names')
eq(skillNameFor('closing', 'l3'), 'Closing', 'names: Level 3 uses the new names')

// ---- the browser bundle never gets the hidden parts
for (const f of ['src/coach/level2/scenarios.js', 'src/coach/level3/scenarios.js']) {
  const code = readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8')
  const { code: out, removed } = stripSecrets(code, (c) => parseAst(c))
  eq(removed, 5 * SECRET_FIELDS.filter((k) => ['situation', 'tactics', 'query', 'interests', 'deals', 'clues', 'sheet'].includes(k)).length, `${f}: hidden fields removed`)
  ok(!/Interest 1:|the hidden key\)|First clue/.test(out.replace(/^\s*\/\/.*$/gm, '')), `${f}: no sheet text left in the bundle`)
}

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
