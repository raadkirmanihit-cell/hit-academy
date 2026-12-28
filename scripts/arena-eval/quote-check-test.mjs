// Checks that no report can put words in someone's mouth (src/coach/quoteCheck.js), and that the course
// Arena takes the middle of its markings (combineMarkings). No AI: the markings are written by hand.
//
//   node scripts/arena-eval/quote-check-test.mjs
import assert from 'node:assert/strict'
import { proveSkills, cleanFeedback, cleanQuotes, evidenceProven } from '../../src/coach/quoteCheck.js'
import { combineMarkings } from '../../src/coach/scoring.js'

const turns = [
  { role: 'assistant', content: "Look, if this is about the report again, I'm doing my best here." },
  { role: 'user', content: "It sounds like you're under a lot of pressure right now." },
  { role: 'assistant', content: "So you're saying I'm not pulling my weight?" },
  { role: 'user', content: "No. What has been taking up most of your time this week?" },
  { role: 'assistant', content: 'My manager pulled me onto an urgent project.' },
  { role: 'user', content: 'I would love to help. Could Priya take the charts?' },
]
const all = turns.map((t) => t.content)

// 1. Evidence: real learner words pass, made-up words fail, Alex's words alone fail, mixed fake fails.
assert.equal(evidenceProven('"It sounds like you\'re under a lot of pressure"', turns), true)
assert.equal(evidenceProven('"I can see this week has been unfair on you"', turns), false)
assert.equal(evidenceProven('"I\'m doing my best here"', turns), false) // Alex said it
assert.equal(evidenceProven('When Alex said "So you\'re saying I\'m not pulling my weight?", you replied "No. What has been taking up most of your time"', turns), true)
assert.equal(evidenceProven('"It sounds like you\'re under a lot of pressure" and later "I promise we will fix the deadline together"', turns), false)

// 2. A 4 with a made-up quote drops to 2; a 2 with only a reason stays.
const m = proveSkills({ skills: [
  { id: 'empathy', score: 4, evidence: '"I hear how unfair this feels for you"', reason: 'Labelled the emotion.' },
  { id: 'questions', score: 4, evidence: '"What has been taking up most of your time this week?"', reason: 'Open question.' },
  { id: 'interests', score: 2, evidence: '', reason: 'Never asked what Alex needs.' },
] }, turns)
assert.deepEqual(m.skills.map((s) => s.score), [2, 4, 2]); assert.equal(m.skills[0].unproven, true)

// 3. Written feedback: a sentence with a made-up quote goes, advice with suggested wording stays,
//    course terms in quotes stay, an item left empty is dropped.
const r = cleanFeedback({
  outcome: 'You and Alex agreed nothing. You told Alex "I will report you to HR" at the end.',
  skills: [{ id: 'empathy', score: 3, evidence: '"It sounds like you\'re under a lot of pressure"', reason: 'Good label. Next time, try "That sounds exhausting" before the problem.' }],
  strengths: ['You opened with a label: "It sounds like you\'re under a lot of pressure".', 'You said "I totally understand your frustration".'],
  review: [{ where: 'Module 7', observed: 'Alex used a "strawman" and you answered calmly.' }, { where: 'Module 2', observed: 'You said "let me be honest with you".' }],
  tactics: [{ tactic: 'Strawman', moment: '"So you\'re saying I\'m not pulling my weight?"', handled: 'well' }],
  delivery: { score: 3, reason: 'Steady pace. Your line "I would love to help" rose at the end.' },
}, turns)
assert.equal(r.outcome, 'You and Alex agreed nothing.')
assert.equal(r.skills[0].reason, 'Good label. Next time, try "That sounds exhausting" before the problem.')
assert.equal(r.strengths.length, 1)
assert.equal(r.review.length, 1)
assert.equal(r.tactics.length, 1)
assert.match(r.delivery.reason, /I would love to help/) // "would" inside the quote doesn't count as advice
assert.equal(r.quoteCheck.dropped.length, 3)
assert.equal(cleanQuotes('You said "I would never do that to you".', all).text, '') // advice word inside a quote is not advice

// 4. Course Arena: each skill takes the middle mark, not the average (3, 3, 1 -> 3, was 2.33).
const run = (a, b) => ({ skills: [{ id: 'empathy', score: a, evidence: 'x', reason: 'x' }, { id: 'questions', score: b, evidence: 'x', reason: 'x' }] })
const c = combineMarkings([run(3, 4), run(3, 5), run(1, 4)])
assert.equal(c.skills[0].score, 3); assert.equal(c.skills[1].score, 4)
assert.equal(combineMarkings([run(3, 4), run(4, 5)]).skills[0].score, 3.5) // two markings: their average

console.log('Quote check and middle mark: all checks passed.')
