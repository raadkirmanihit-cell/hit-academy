// Checks the challenge scoring rules (src/coach/challengeScore.js) without the AI: quote proof, the middle
// of three markings, the agreement proof and halving with no agreement. The markings here are written by
// hand to stand for what the marker returns; they test the arithmetic and the checks, not the marker.
//
//   node scripts/arena-eval/challenge-score-test.mjs
import assert from 'node:assert/strict'
import { checkMarking, combineChallenge, challengeScore, quoteFound } from '../../src/coach/challengeScore.js'
import { scholarshipFor } from '../../api/_challenge.js'

const T = (...lines) => lines.map((content, i) => ({ role: i % 2 ? 'user' : 'assistant', content }))
// A short talk that goes nowhere (6 replies, no plan).
const short = T(
  "Look, if this is about the report again, I'm doing my best here.",
  'Hi Alex, I just wanted to check in about the report.',
  "And honestly these Monday meetings eat half my week.",
  'Yeah, the meetings are a lot. Um, so the report.',
  "So you're saying I'm not pulling my weight?",
  "No, no. I'm not saying that. I just need it done.",
  'I told you, I am doing my best.',
  'Okay. Can you maybe try to send it soon?',
  'I will see what I can do.',
  'Alright, thanks Alex.',
  'Sure.',
  'Okay, bye.',
)
// A short talk that reaches a fair plan (6 replies).
const good = T(
  "Look, if this is about the report again, I'm doing my best here.",
  "It sounds like you're under a lot of pressure right now.",
  'Yeah. I am. Nobody seems to notice.',
  'What has been taking up most of your time this week?',
  'My manager pulled me onto an urgent project. I never told you, sorry.',
  'Thanks for telling me. What would make Friday realistic for you?',
  'If someone else did the data charts I could finish my section by Thursday morning.',
  'Priya has time this week. If Priya takes the charts, could you send your section by Thursday at ten?',
  'Yes, Thursday at ten works if Priya does the charts.',
  "Great. So Priya does the charts today, you send the analysis Thursday at ten, and I'll review by midday.",
  'Deal. Thanks for hearing me out.',
  "Thank you, Alex. I'll let Priya know now.",
)
const sk = (scores, ev = {}) => ['empathy', 'questions', 'interests', 'leverage', 'closing'].map((id, i) => ({ id, score: scores[i], evidence: ev[id] ?? 'They did not do this.', reason: 'Reason.' }))

// 1. Quotes: exact, lightly tidied by the marker, made up, and from the wrong speaker.
const mine = short.filter((t) => t.role === 'user').map((t) => t.content)
assert.equal(quoteFound("I'm not saying that. I just need it done", mine), true)
assert.equal(quoteFound('Okay, can you try to send it soon', mine), true) // one word dropped, still found
assert.equal(quoteFound('I understand you feel overloaded and unappreciated', mine), false) // never said
assert.equal(quoteFound("I'm doing my best here", mine), false) // Alex said it, not the learner

// 2. A 4 on empathy with a made-up quote drops to 2; a 4 with a real quote stays.
const fake = checkMarking({ skills: sk([4, 3, 2, 2, 2], { empathy: '"I understand you feel overloaded"', questions: '"Can you maybe try to send it soon?"' }) }, short)
assert.equal(fake.skills[0].score, 2); assert.equal(fake.skills[0].unproven, true)
assert.equal(fake.skills[1].score, 3)

// 3. An agreement claimed without proof does not count; with both quotes it does.
assert.equal(checkMarking({ skills: sk([3, 3, 3, 3, 3]), agreement: true }, short).agreement, false)
const proof = { counterpart: '"Yes, Thursday at ten works if Priya does the charts."', learner: '"If Priya takes the charts, could you send your section by Thursday at ten?"' }
assert.equal(checkMarking({ skills: sk([3, 3, 3, 3, 3]), agreement: true, agreement_proof: proof }, good).agreement, true)
// A quote of Alex put in the learner's slot doesn't prove anything.
assert.equal(checkMarking({ skills: sk([3, 3, 3, 3, 3]), agreement: true, agreement_proof: { counterpart: proof.counterpart, learner: proof.counterpart } }, good).agreement, false)

// 4. Three markings: middle mark per skill, majority agreement, spread flag.
const run = (scores, agreement = false) => checkMarking({ skills: sk(scores, Object.fromEntries(['empathy', 'questions', 'interests', 'leverage', 'closing'].map((id) => [id, '"No, no. I\'m not saying that."']))), agreement }, short)
const three = combineChallenge([run([3, 3, 2, 2, 2]), run([3, 4, 2, 2, 1]), run([3, 2, 2, 2, 3])])
assert.deepEqual(three.skills.map((s) => s.score), [3, 3, 2, 2, 2])
assert.deepEqual(three.check.spread, ['questions', 'closing'])
assert.equal(three.check.review, true)

// 5. The worked examples in the proposal: score and scholarship before and after.
const examples = [
  ['6 replies, calm, gets nowhere', [3, 3, 2, 2, 2], false, 35, 18],
  ['15 replies, decent, no plan', [3, 3, 3, 3, 2], false, 45, 23],
  ['5 replies, filler, no plan', [2, 2, 2, 2, 1], false, 20, 10],
  ['6 replies, good, fair plan agreed', [4, 4, 4, 3, 4], true, 70, 70],
  ['15 replies, strong, plan with dates', [5, 4, 4, 4, 5], true, 85, 85],
  ['Gives in', [2, 1, 1, 1, 2], true, 10, 10],
]
console.log('Sample talk | today | proposed')
for (const [name, scores, agreement, today, expected] of examples) {
  const r = challengeScore({ skills: sk(scores), agreement, conduct: 'ok' }, 6)
  assert.equal(r.skills, today, name); assert.equal(r.overall, expected, name)
  console.log(`${name} | ${today} (${scholarshipFor(today)}%) | ${r.overall} (${scholarshipFor(r.overall)}%)`)
}
console.log('\nAll challenge scoring checks passed.')
