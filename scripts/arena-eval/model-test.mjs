// Free check of the model-conversation unlock rule (api/_model.js, Raad 31 Dec 2026).
// Run: node scripts/arena-eval/model-test.mjs
import { decide, isProper } from '../../api/_model.js'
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
ok(decide([won], 'Beginner').state === 'open', 'pass first time: open')
ok(decide([fail1], 'Beginner').state === 'buy' && decide([fail1], 'Beginner').tokens === 25, 'one proper fail: buy for 25')
ok(decide([fail1, fail1], 'Beginner').state === 'open', 'two proper fails: open free')
ok(decide([fail1, short], 'Beginner').state === 'buy', 'short attempt does not count')
ok(decide([fail1, blocked], 'Beginner').state === 'buy', 'cheating-blocked attempt does not count')
ok(decide([fail1, ended], 'Beginner').state === 'buy', 'ended attempt does not count')
ok(decide([short, short, blocked], 'Beginner').state === 'locked', 'only improper attempts: locked')
ok(!isProper({ learner_turns: 6, report: {} }, 'Advanced'), 'Advanced needs 7 replies')
ok(isProper({ learner_turns: 5, report: {} }, 'Beginner'), 'Beginner 5 replies counts')
for (const sc of level1Scenarios) {
  const t = MODEL_TALKS[sc.id]
  ok(t && t.score >= 80 && t.score <= 100, `${sc.id}: model talk scores 80-100`)
  ok(t && t.turns[0].role === 'assistant' && t.turns.filter((x) => x.role === 'user').length >= 5, `${sc.id}: opens with ${sc.counterpart.name}, 5+ replies`)
  ok(t && t.turns[0].text === sc.opening, `${sc.id}: same opening line as the role-play`)
  ok(t && t.skills.length === 5, `${sc.id}: five marks explained`)
}
console.log(`${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
