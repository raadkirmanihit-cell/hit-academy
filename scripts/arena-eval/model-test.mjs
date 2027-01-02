// Free check of the model-conversation unlock rule (api/_model.js, Raad 31 Dec 2026).
// Run: node scripts/arena-eval/model-test.mjs
import { decide, isProper, isLastCounting } from '../../api/_model.js'
import { MODEL_TALKS } from '../../api/_model-talks.js'
import { level1Scenarios } from '../../src/coach/level1/scenarios.js'
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }
const fail1 = { passed: false, learner_turns: 8, report: { score: { blocked: null } } }
const short = { passed: false, learner_turns: 3, report: { score: {} } }
const blocked = { passed: false, learner_turns: 9, report: { score: { blocked: 'integrity' } } }
const ended = { passed: false, learner_turns: 9, report: { score: { blocked: 'ended' } } }
const won = { passed: true, learner_turns: 8, report: { score: {} } }
ok(decide([], 'Beginner').state === 'locked', 'no attempt: locked')
ok(decide([won], 'Beginner').state === 'available' && decide([won], 'Beginner').passed, 'pass first time: available free (not opened)')
ok(decide([fail1], 'Beginner').state === 'buy' && decide([fail1], 'Beginner').tokens === 25, 'one proper fail: buy for 25')
ok(decide([fail1, fail1], 'Beginner').state === 'available', 'two proper fails: available free (not opened)')
ok(decide([fail1, short], 'Beginner').state === 'buy', 'short attempt does not count')
ok(decide([fail1, blocked], 'Beginner').state === 'buy', 'cheating-blocked attempt does not count')
ok(decide([fail1, ended], 'Beginner').state === 'buy', 'ended attempt does not count')
ok(decide([short, short, blocked], 'Beginner').state === 'locked', 'only improper attempts: locked')
ok(!isProper({ learner_turns: 6, report: {} }, 'Advanced'), 'Advanced needs 7 replies')
ok(isProper({ learner_turns: 5, report: {} }, 'Beginner'), 'Beginner 5 replies counts')
const ids = level1Scenarios.map((s) => s.id)
const seen = (list) => ({ model_talks: Object.fromEntries(list.map((id) => [id, { seenAt: 'x' }])) })
ok(!isLastCounting(ids[0], 'Beginner', seen([]), new Set()), 'nothing opened: not the last')
ok(isLastCounting(ids[0], 'Beginner', seen(ids.slice(1)), new Set()), 'four others opened: this is the last one that counts')
ok(!isLastCounting(ids[0], 'Beginner', seen(ids.slice(1)), new Set([ids[2]])), 'level already passed: no last-one warning')
for (const sc of level1Scenarios) {
  const t = MODEL_TALKS[sc.id]
  ok(t && t.score >= 80 && t.score <= 100, `${sc.id}: model talk scores 80-100`)
  ok(t && t.turns[0].role === 'assistant' && t.turns.filter((x) => x.role === 'user').length >= 5, `${sc.id}: opens with ${sc.counterpart.name}, 5+ replies`)
  ok(t && t.turns[0].text === sc.opening, `${sc.id}: same opening line as the role-play`)
  ok(t && t.skills.length === 5, `${sc.id}: five marks explained`)
}
console.log(`${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
