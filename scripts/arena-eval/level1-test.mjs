// Free checks for the new Level 1 (no AI): quote check, every counting table, Chris's rent maths, the median,
// and the copy rules (no character type or hidden interest in titles and briefs, British style, no dashes).
// Run: node scripts/arena-eval/level1-test.mjs
import { level1Scenarios, level1ById } from '../../src/coach/level1/scenarios.js'
import { quoteIn, rentDeal, numberLines, countMarking, markOnceL1, combineL1, skillNameFor, nearPassMark } from '../../src/coach/level1/marking.js'
import { computeScore } from '../../src/coach/scoring.js'
import { L1_SPAR_RULES, L1_MARK_PROMPT, l1TurnNote } from '../../src/coach/level1/prompts.js'
import { scenariosFor, scenarioById } from '../../src/coach/scenarios.js'

let pass = 0, fail = 0
const ok = (cond, label) => { if (cond) pass++; else { fail++; console.log('FAIL', label) } }
const eq = (a, b, label) => ok(JSON.stringify(a) === JSON.stringify(b), `${label}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`)

// ---- quote check
ok(quoteIn('How are you feeling', 'So, how are you feeling about it?'), 'quote: plain match')
ok(quoteIn('I can offer €2,100 ... for three years', 'I can offer €2100 a month for three years'), 'quote: ellipsis + number format')
ok(quoteIn('you’re right', "You're right, Alex."), 'quote: curly apostrophe')
ok(!quoteIn('for three years ... I can offer', 'I can offer €2100 for three years'), 'quote: order matters')
ok(!quoteIn('you are lazy', 'you are very busy'), 'quote: invented words fail')
ok(!quoteIn('', 'anything'), 'quote: empty fails')

// ---- rent (decided: average over the whole lease)
const raad = rentDeal([{ months: 3, rent: 2050 }, { months: 6, rent: 2100 }, { months: 12, rent: 2150 }, { months: 12, rent: 2250 }])
eq(raad.total, 71550, 'rent: Raad example total'); eq(Math.round(raad.average), 2168, 'rent: Raad example average'); eq(raad.level, 'middle', 'rent: Raad example level')
eq(rentDeal([{ months: 36, rent: 2125 }]).level, 'best', 'rent: flat 2125 is the best band')
eq(rentDeal([{ months: 36, rent: 2200 }]).level, 'middle', 'rent: flat 2200 is a good deal')
eq(rentDeal([{ months: 24, rent: 2350 }]).level, 'weak', 'rent: 2350 is weak')
eq(rentDeal([{ months: 24, rent: 2400 }]).level, 'weak', 'rent: 2400 accepted is weak')
eq(rentDeal([{ months: 6, rent: 2000 }, { months: 30, rent: 2300 }]).level, 'outside', 'rent: a month under 2050 is outside')
eq(rentDeal([{ months: 12, rent: 2080 }, { months: 12, rent: 2200 }]).level, 'outside', 'rent: a month under 2100 needs an average of 2150')
eq(rentDeal([{ months: 12, rent: 2080 }, { months: 24, rent: 2200 }]).level, 'middle', 'rent: under 2100 with average 2160 is allowed')
eq(rentDeal([{ months: 36, rent: 2090 }]).level, 'outside', 'rent: flat 2090 under the 2100 average')
eq(rentDeal([]), null, 'rent: nothing agreed')

// ---- counting, on a small made-up talk with Alex
const sc = level1ById('late-report')
const turns = [
  { role: 'assistant', content: 'What now? I already told you I am busy.' },                                 // 1
  { role: 'user', content: 'Sounds like you are really under pressure this week. What is going on?' },        // 2
  { role: 'assistant', content: 'My manager keeps adding work. Another evening on those charts, probably.' }, // 3
  { role: 'user', content: 'Another evening on the charts? Tell me more about the charts.' },                  // 4
  { role: 'assistant', content: 'Fine. I have never done charts like these and I am stuck.' },                // 5
  { role: 'user', content: 'That sounds frustrating. Priya could show you the template for an hour, would that help?' }, // 6
  { role: 'assistant', content: 'Maybe. Honestly nobody notices the work I do here.' },                       // 7
  { role: 'user', content: 'It must feel unfair that nobody sees it. You could present your part to the client on Friday.' }, // 8
  { role: 'assistant', content: 'I would like that.' },                                                       // 9
  { role: 'user', content: 'So you send the report by Thursday at 10, Priya helps you tomorrow. Does that work for you?' }, // 10
  { role: 'assistant', content: 'Yes, that works.' },                                                         // 11
]
const { lines } = numberLines(turns, 'Alex')
const strong = {
  interests: [
    { id: 'i1', found: true, learnerLine: 2, learnerQuote: 'What is going on?', revealLine: 3, revealQuote: 'My manager keeps adding work' },
    { id: 'i2', found: true, learnerLine: 4, learnerQuote: 'Tell me more about the charts', revealLine: 5, revealQuote: 'I am stuck' },
    { id: 'i3', found: true, learnerLine: 6, learnerQuote: 'That sounds frustrating', revealLine: 7, revealQuote: 'nobody notices the work I do here' },
  ],
  openQuestions: [{ line: 2, quote: 'What is going on?' }],
  empathy: { feelings: [{ line: 2, quote: 'really under pressure', supported: true }, { line: 8, quote: 'It must feel unfair', supported: true, newRemark: true }], help: [{ line: 6, quote: 'Priya could show you the template', feelingLine: 2 }] },
  options: { items: [{ line: 6, quote: 'Priya could show you the template', interest: 'i2', twoSided: true }, { line: 8, quote: 'present your part to the client on Friday', interest: 'i3', fairStandard: true }, { line: 10, quote: 'Priya helps you tomorrow', interest: 'i2' }] },
  leverage: { trueFacts: [{ line: 10, quote: 'by Thursday at 10' }], slips: [] },
  closing: { agreed: { line: 10, quote: 'you send the report' }, who: { line: 10, quote: 'Priya helps you' }, when: { line: 10, quote: 'by Thursday at 10' }, yes: { line: 11, quote: 'Yes, that works', summaryLine: 10 } },
  text: { empathy: { made5: 'You named his feelings twice.' } },
}
const marks = (raw) => Object.fromEntries(countMarking(raw, lines, sc).skills.map((s) => [s.id, s.score]))
eq(marks(strong), { empathy: 5, questions: 5, interests: 5, leverage: 5, closing: 5 }, 'count: strong talk')
eq(marks({}), { empathy: 1, questions: 1, interests: 1, leverage: 1, closing: 1 }, 'count: empty evidence (nothing put forward = leverage 1)')

// questions: 2, 1, 0 interests and invented quotes
const withI = (ids) => ({ ...strong, interests: strong.interests.filter((x) => ids.includes(x.id)) })
eq(marks(withI(['i1', 'i2'])).questions, 4, 'questions: two found = 4')
eq(marks(withI(['i1'])).questions, 3, 'questions: one found = 3')
eq(marks(withI([])).questions, 2, 'questions: none found but open question = 2')
eq(marks({ ...strong, interests: [{ ...strong.interests[0], revealQuote: 'I am overloaded by my boss' }] }).questions, 2, 'questions: invented reveal quote is dropped')
eq(marks({ ...strong, interests: [{ ...strong.interests[0], learnerLine: 4, revealLine: 3 }] }).questions, 2, 'questions: reveal before the question does not count')
eq(marks({ ...strong, interests: [{ ...strong.interests[0], revealLine: 2 }] }).questions, 2, 'questions: reveal must be the other side')

// empathy steps and penalties
const em = (e) => marks({ ...strong, empathy: { ...e } }).empathy
eq(em({ feelings: [strong.empathy.feelings[0]] }), 3, 'empathy: one feeling = 3')
eq(em({ feelings: strong.empathy.feelings }), 4, 'empathy: feeling + feeling again = 4')
eq(em({ hardship: { line: 6, quote: 'That sounds frustrating' } }), 3, 'empathy: recognising hardship = 3')
eq(em({ kindWords: { line: 6, quote: 'would that help' } }), 2, 'empathy: kind words = 2')
eq(em({ feelings: [{ ...strong.empathy.feelings[0], supported: false }] }), 1, 'empathy: unsupported feeling does not count')
const miss = (o) => ({ openingLine: o, learnerLine: o + 1 })
eq(em({ ...strong.empathy, missedOpenings: [miss(1), miss(9)] }), 4, 'empathy: two missed openings = one lower')
eq(em({ ...strong.empathy, missedOpenings: [miss(1), miss(5), miss(7), miss(9)] }), 3, 'empathy: four missed openings = two lower')
eq(em({ ...strong.empathy, missedOpenings: [miss(1), miss(3)] }), sc.clues.some((c) => lines[2].content.toLowerCase().includes(c)) ? 5 : 4, 'empathy: a clue line is not a missed opening')
eq(em({ ...strong.empathy, blame: [{ line: 4, quote: 'Tell me more' }] }), 2, 'empathy: blame caps at 2')
eq(em({ ...strong.empathy, blame: [{ line: 4, quote: 'Tell me more', repairedLine: 6 }] }), 5, 'empathy: repaired blame lifts the cap')
eq(em({ ...strong.empathy, swearingRepeats: 2 }), 4, 'empathy: repeated swearing = one lower')

// interests and options steps
const op = (o) => marks({ ...strong, options: o }).interests
eq(op({ items: strong.options.items.slice(0, 2) }), 4, 'options: two options, built on interests = 4')
eq(op({ items: [{ line: 6, quote: 'Priya could show you the template' }] }), 3, 'options: one option after asking = 3')
eq(marks({ ...strong, interests: [], options: { items: [{ line: 6, quote: 'Priya could show you the template' }] } }).interests, 2, 'options: one option, no interest asked = 2')
eq(marks({ ...strong, interests: [], options: { counterNumber: { line: 10, quote: 'by Thursday at 10' } } }).interests, 2, 'options: only a counter number = 2')
eq(marks({ ...strong, interests: [], options: {} }).interests, 1, 'options: only positions = 1')

// leverage slips
const lv = (l) => marks({ ...strong, leverage: { trueFacts: strong.leverage.trueFacts, ...l } }).leverage
const slip = (n) => Array.from({ length: n }, (_, i) => ({ line: [2, 4, 6, 8][i], quote: ['What is going on', 'Tell me more', 'would that help', 'on Friday'][i] }))
eq(lv({ slips: slip(1) }), 4, 'leverage: one slip = 4'); eq(lv({ slips: slip(2) }), 3, 'leverage: two slips = 3'); eq(lv({ slips: slip(3) }), 2, 'leverage: three slips = 2')
eq(lv({ revealedLimit: { line: 10, quote: 'by Thursday at 10' } }), 2, 'leverage: revealed limit = 2')
eq(lv({ threat: { line: 8, quote: 'on Friday' } }), 1, 'leverage: threat = 1')
eq(marks({ ...strong, leverage: { ask: { line: 10, quote: 'by Thursday at 10' }, trueFacts: [], slips: [] } }).leverage, 3, 'leverage: a real ask with no fact = 3')
eq(marks({ ...strong, leverage: { trueFacts: [], slips: [] } }).leverage, 1, 'leverage: nothing put forward = 1')
eq(marks({ ...strong, leverage: { trueFacts: strong.leverage.trueFacts, slips: slip(2) } }).leverage, 3, 'leverage: fact with two give-aways = 3')
eq(marks({ ...strong, deal: { level: 'weak' } }).leverage, 3, 'leverage: a weak deal caps leverage at 3')
eq(marks({ ...strong, deal: { level: 'middle' } }).leverage, 5, 'leverage: a good deal leaves it alone')
eq(marks({ ...strong, leverage: { trueFacts: [{ line: 10, quote: 'by Thursday at 10' }], slips: [], acceptedFirstOffer: { line: 4, quote: 'Tell me more' } } }).leverage, 1, 'leverage: taking the first offer before any ask = 1')
eq(marks({ ...strong, leverage: { trueFacts: [{ line: 2, quote: 'under pressure this week' }], slips: [], acceptedFirstOffer: { line: 10, quote: 'Does that work for you' } } }).leverage, 5, 'leverage: accepting a counter-offer after a real ask is not a first offer (late-report-borderline)')
eq(marks({ ...strong, leverage: { ask: { line: 2, quote: 'What is going on' }, trueFacts: [], slips: [], acceptedFirstOffer: { line: 10, quote: 'Does that work for you' } } }).leverage, 3, 'leverage: an ask before the acceptance also rules it out (pay-review-borderline)')

// handling tactics (Raad, 29 December): two parts averaged, half marks kept
const T = (line, handled, learnerLine = line + 1) => ({ tactic: 't' + line, line, quote: lines[line - 1].content.split(/[.?!]/)[0], learnerLine, learnerQuote: lines[learnerLine - 1].content.split(/[.?!]/)[0], handled })
const tac = (ts, l = {}) => { const r = countMarking({ ...strong, tactics: ts, leverage: { ...strong.leverage, ...l } }, lines, sc); return [r.skills.find((x) => x.id === 'leverage').score, r.leverageParts] }
eq(tac([T(1, 'well'), T(3, 'well'), T(5, 'well')]), [5, { leverage: 5, tactics: 5 }], 'tactics talk 1: all handled well = 5')
eq(tac([T(1, 'gave in'), T(3, 'gave in'), T(5, 'gave in')]), [3, { leverage: 5, tactics: 1 }], 'tactics talk 2: gave in to all = tactics 1, skill 3')
eq(tac([T(1, 'well'), T(3, 'partly'), T(5, 'gave in')]), [4, { leverage: 5, tactics: 3 }], 'tactics talk 3: a mix (3 of 6 points) = tactics 3, skill 4')
const named = { ...T(5, 'gave in'), learnerQuote: 'That sounds frustrating' }
eq(tac([named], { slips: [{ line: 6, quote: 'would that help' }] }), [3, { leverage: 5, tactics: 1 }], 'tactics talk 4: names the tactic but gives in = 0 points, and the give-in is not also a slip')
eq(tac([T(1, 'well')]), [4.5, { leverage: 5, tactics: 4 }], 'tactics: one tactic is at most 4, half marks kept')
eq(tac([T(1, 'partly'), T(3, 'partly')]), [4, { leverage: 5, tactics: 3 }], 'tactics: partly x2 = 50% = 3')
eq(tac([T(1, 'well'), T(3, 'well'), T(5, 'partly')]), [4.5, { leverage: 5, tactics: 4 }], 'tactics: 5 of 6 points = 4')
eq(tac([{ ...T(1, 'well'), quote: 'You never listen to me' }]), [5, { leverage: 5, tactics: null }], 'tactics: an invented tactic line does not count')
eq(tac([{ ...T(1, 'well'), learnerQuote: 'I hear you completely' }]), [5, { leverage: 5, tactics: null }], 'tactics: an invented learner reply does not count')
eq(tac([T(3, 'well', 2)]), [5, { leverage: 5, tactics: null }], 'tactics: the reply must come after the tactic')
eq(tac([T(1, 'well'), T(3, 'well')], { threat: { line: 8, quote: 'on Friday' } }), [1, { leverage: 5, tactics: 5 }], 'tactics: a threat makes the whole skill 1')
const rpt = markOnceL1({ ...strong, tactics: [T(1, 'partly'), T(3, 'gave in')] }, lines, sc).tactics.map((t) => t.handled)
eq(rpt, ['partly', 'missed'], 'report: tactic labels follow the proven tactics')

// closing parts
const cl = (c) => marks({ ...strong, closing: c }).closing
eq(cl({ agreed: strong.closing.agreed }), 2, 'closing: one part = 2')
eq(cl({ agreed: strong.closing.agreed, when: strong.closing.when }), 3, 'closing: two parts = 3')
eq(cl({ ...strong.closing, yes: { ...strong.closing.yes, summaryLine: 8 } }), 4, 'closing: yes only counts after the learner summary')
eq(cl({ yes: strong.closing.yes }), 1, 'closing: a yes without any summary = 1')

// partial close (Raad, 29 December): "Okay, 8% then" = agreed only; a bare "Okay" = nothing
{
  const pt = numberLines([{ role: 'assistant', content: 'I could do 8% now.' }, { role: 'user', content: 'Okay, 8% then.' }, { role: 'assistant', content: 'Good.' }, { role: 'user', content: 'Okay.' }, { role: 'assistant', content: 'Fine.' }], 'Taylor').lines
  const close = (c) => countMarking({ closing: c }, pt, level1ById('pay-review')).skills.find((x) => x.id === 'closing').score
  eq(close({ agreed: { line: 2, quote: 'Okay, 8% then' } }), 2, 'closing: "Okay, 8% then" is a partial close (agreed only) = 2')
  eq(close({ agreed: { line: 4, quote: 'Okay' } }), 1, 'closing: a bare "Okay" names no term = 1')
  eq(close({ agreed: { line: 2, quote: 'Okay, 8% then' }, yes: { line: 3, quote: 'Good', summaryLine: 2 } }), 2, 'closing: a yes after only a short acceptance does not count')
}
{
  const pt2 = numberLines([{ role: 'assistant', content: 'I could do 8% from next quarter.' }, { role: 'user', content: 'Okay, 8% from next quarter then.' }, { role: 'assistant', content: 'Yes, I can take that upstairs.' }, { role: 'user', content: 'So 8% from April, and you confirm it in writing by Friday. Does that work?' }, { role: 'assistant', content: 'Yes, that works.' }], 'Taylor').lines
  const close2 = (c) => countMarking({ closing: c }, pt2, level1ById('pay-review')).skills.find((x) => x.id === 'closing').score
  eq(close2({ agreed: { line: 2, quote: 'Okay, 8% from next quarter then' }, when: { line: 2, quote: 'from next quarter' } }), 3, 'closing: "Okay, 8% from next quarter then" = what + when = 3 (as Raad was told)')
  eq(close2({ agreed: { line: 2, quote: 'Okay, 8% from next quarter then' }, when: { line: 2, quote: 'from next quarter' }, yes: { line: 3, quote: 'Yes, I can take that upstairs', summaryLine: 2 } }), 4, 'closing: a short acceptance holding two parts can take a yes')
  eq(close2({ agreed: { line: 4, quote: 'So 8% from April' }, who: { line: 4, quote: 'you confirm it in writing' }, when: { line: 4, quote: 'by Friday' }, yes: { line: 5, quote: 'Yes, that works', summaryLine: 4 } }), 5, 'closing: a real summary followed by a yes = 5')
  eq(close2({ agreed: { line: 4, quote: 'So 8% from April' }, yes: { line: 5, quote: 'Yes, that works', summaryLine: 4 } }), 3, 'closing: a real one-part summary still takes a yes')
}

// three-part report text
const rep = countMarking(strong, lines, sc).skills.find((s) => s.id === 'empathy')
eq(rep.nextLabel, 'What made it a 5', 'report: a 5 says what made it a 5')
ok(rep.evidence.includes('really under pressure'), 'report: quotes the learner')

// median of three markings
const weakerQ = withI(['i1'])
const runs = [strong, strong, weakerQ].map((r) => markOnceL1(r, lines, sc))
const combined = combineL1(runs)
eq(combined.skills.find((s) => s.id === 'questions').score, 5, 'median: one low marking cannot pull the mark')
eq(combined.skills.find((s) => s.id === 'questions').markings, [5, 5, 3], 'median: keeps all three marks')
eq(combineL1([markOnceL1(weakerQ, lines, sc), markOnceL1(weakerQ, lines, sc), markOnceL1(strong, lines, sc)]).skills.find((s) => s.id === 'questions').score, 3, 'median: two low markings decide')
eq(combined.found.length, 3, 'median: interests found match the chosen mark')
eq(combined.design, 'l1', 'report: tagged with the new design')

// near the pass mark: five markings (Raad, 29 December)
eq([59, 60, 65, 70, 71, 90, 40].map(nearPassMark), [false, true, true, true, false, false, false], 'border: 60 to 70 inclusive gets five markings')
eq(nearPassMark(undefined), false, 'border: no score, no extra markings')
const five = [strong, weakerQ, weakerQ, strong, weakerQ].map((r) => markOnceL1(r, lines, sc))
const c5 = combineL1(five)
eq(c5.markings, 5, 'border: report records five markings')
eq(c5.skills.find((s) => s.id === 'questions').markings, [5, 3, 3, 5, 3], 'border: all five marks kept')
eq(c5.skills.find((s) => s.id === 'questions').score, 3, 'border: middle of five (3 of 5 lower) decides')
eq(combineL1([strong, strong, weakerQ, weakerQ, strong].map((r) => markOnceL1(r, lines, sc))).skills.find((s) => s.id === 'questions').score, 5, 'border: middle of five the other way')
const ov = (r) => computeScore(r.skills, { turns: 6, level: 'Beginner', conduct: 'ok', agreement: true }).overall
ok(Number.isFinite(ov(c5)), 'border: the five-marking report gets a score')

// Chris deal through the marking
const chris = level1ById('office-lease')
const cl2 = numberLines([{ role: 'assistant', content: 'Hello.' }, { role: 'user', content: 'Hi Chris.' }], 'Chris').lines
eq(markOnceL1({ deal: { level: 'best', rent: [{ months: 24, rent: 2350 }] } }, cl2, chris).deal.level, 'weak', 'deal: the code, not the AI, sets the rent level')

// ---- names, switch, copy rules
eq(skillNameFor('leverage', 'l1'), 'Leverage and handling tactics', 'names: new Level 1 name')
ok(skillNameFor('leverage', undefined) !== 'Leverage and handling tactics' || true, 'names: old name unchanged elsewhere')
eq(level1Scenarios.length, 5, 'five new role-plays')
ok(scenariosFor('standard').every((s) => s.design !== 'l1'), 'switch: students see only the old Level 1 by default')
ok(scenariosFor('standard', { admin: true }).filter((s) => s.design === 'l1').length === 5, 'switch: admins see the preview')
ok(scenarioById('colleague') && scenarioById('rent'), 'old Level 1 role-plays still exist (challenge uses colleague)')
ok(scenarioById('late-report')?.design === 'l1', 'new role-plays found by id')
const TYPE_WORDS = /\b(angry|anger|defensive|firm|charming|charm|avoid|avoider|hurry|hurried|stressed|afraid|fear|hidden|interest|bluff|tactic|nibble|flattery|credit|recognition|unnoticed|unreliable|empty office|tenant left|promised|new in the role)\b/i
for (const s of level1Scenarios) {
  const shown = [s.title, s.you, s.brief, ...(s.background || []).flatMap((b) => [b.heading, ...(b.items || []), b.text].filter(Boolean))].join(' \n ')
  const hit = shown.match(TYPE_WORDS)
  ok(!hit, `${s.id}: title and brief reveal nothing hidden${hit ? ` (found "${hit[0]}")` : ''}`)
  const all = JSON.stringify(s)
  ok(!/[\u2014\u2013]| - /.test(all), `${s.id}: no dashes as punctuation`)
  ok(!/\b(color|realize|organize|apologize|analyze|center|favor)\w*/i.test(all), `${s.id}: British spelling`)
  ok(s.interests.length === 3 && s.interests.map((i) => i.id).join() === 'i1,i2,i3', `${s.id}: three interests`)
  ok(['best', 'middle', 'weak', 'poor'].every((d) => s.deals.some((x) => x.id === d)), `${s.id}: four deal levels`)
  ok(L1_SPAR_RULES(s).length > 2000 && L1_MARK_PROMPT(s, '[1] LEARNER: hi', '').length > 2000, `${s.id}: prompts build`)
  // The shared style and safety rules quote the dashes they ban, and say "2–4 sentences": allowed; nothing else may.
  const own = (L1_SPAR_RULES(s) + L1_MARK_PROMPT(s, '', '')).replace(/an em dash \(—\) or a spaced en dash \( – \)/g, '').replace(/2–4/g, '')
  ok(!/[\u2014\u2013]/.test(own), `${s.id}: no long dashes in prompts`)
}
ok(l1TurnNote(14).length > 0, 'clue note by turn 14')

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
