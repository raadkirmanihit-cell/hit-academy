// "Your style" quiz: places the learner on the eight culture scales taught in Module 3, Lesson 5.
// The result is saved with course progress (progress.arenaStyle = { answers, positions, at }; Arena only, never sent to the HIT Mentor (Raad, 4 Dec 2026)) and the Arena
// uses it to pick a counterpart whose style differs most from the learner's (see counterpartFor below).
// Our own questions and our own rough style positions, not Meyer's or Lewis's published placements.
// Positions run 0 to 4: 0 is the left end of the scale, 4 the right end.

export const SCALES = [
  { n: 1, key: 'communicating', title: 'Communicating', left: 'Says it plainly', right: 'Reads between the lines' },
  { n: 2, key: 'feedback', title: 'Giving negative feedback', left: 'Straight', right: 'Softened' },
  { n: 3, key: 'persuading', title: 'Persuading', left: 'Principle first', right: 'Example first' },
  { n: 4, key: 'leading', title: 'Leading', left: 'Flat', right: 'Hierarchical' },
  { n: 5, key: 'deciding', title: 'Deciding', left: 'Group agreement', right: 'The boss decides' },
  { n: 6, key: 'trusting', title: 'Trusting', left: 'Through the work', right: 'Through the relationship' },
  { n: 7, key: 'disagreeing', title: 'Disagreeing', left: 'Open debate', right: 'Avoids confrontation' },
  { n: 8, key: 'scheduling', title: 'Scheduling', left: 'Fixed time', right: 'Flexible time' },
]

// Two work situations per scale (16 in all), each with two opposite answers, A and B. The learner places themselves
// on a 5-point scale between them (Raad, 4 December 2026: predefined single answers don't fit everyone). Vetted
// 4 December 2026 so that each question measures one scale only, both answers sound equally reasonable (no
// "good" side), the situations are everyday work ones with no countries or cultures named, and A is the left end
// of the scale in half the questions and the right end in the other half, so a habit of picking one side cancels
// out. "a" says which end of the scale answer A stands for. Each scale's position is the average of its two answers.
const L = 'left', R = 'right'
export const STYLE_QUIZ = [
  // Round 1: one question per scale.
  { id: 'com1', scale: 'communicating', a: L, q: 'In a meeting, how do you usually get your point across?',
    A: 'I say exactly what I mean, in plain words, so no one has to guess.', B: 'I hint at my point and trust people to read what I mean from the context.' },
  { id: 'fb1', scale: 'feedback', a: R, q: 'A colleague\'s draft has real problems. How do you tell them?',
    A: 'I start with what works and raise the problems gently, so they keep their confidence.', B: 'I name the problems clearly and directly, so they know exactly what to fix.' },
  { id: 'per1', scale: 'persuading', a: L, q: 'You want your manager to try a new way of working. How do you build your case?',
    A: 'I explain the reasoning and the principle behind it first, then show how it applies.', B: 'I start with a real case where it worked, then explain why it works.' },
  { id: 'lead1', scale: 'leading', a: R, q: 'You are in a meeting with your manager\'s manager. How do you usually behave?',
    A: 'More formally than I would with a colleague at my level.', B: 'Just as I would with any colleague, whatever their rank.' },
  { id: 'dec1', scale: 'deciding', a: L, q: 'Your team must choose a new supplier. How do you prefer the decision to be made?',
    A: 'We discuss it until everyone involved can agree on one supplier.', B: 'The manager hears everyone\'s views and then makes the decision.' },
  { id: 'tru1', scale: 'trusting', a: R, q: 'When do you start to trust a new business partner?',
    A: 'When I know them as a person, through time spent together beyond the task.', B: 'When they deliver what they promised, to the standard agreed.' },
  { id: 'dis1', scale: 'disagreeing', a: L, q: 'In a team meeting, you think a colleague\'s proposal is wrong. What do you do?',
    A: 'I say so in the meeting, and we debate it openly there and then.', B: 'I keep the meeting calm and share my concerns with them privately afterwards.' },
  { id: 'sch1', scale: 'scheduling', a: R, q: 'You run a meeting set for 10:00. At 10:00, two people are still missing. What do you do?',
    A: 'I wait a little and chat with the others until everyone is there.', B: 'I start on time, and the two who are late catch up when they arrive.' },
  // Round 2: a second, different situation for each scale.
  { id: 'com2', scale: 'communicating', a: R, q: 'You email a colleague to ask for help with a task. How do you write it?',
    A: 'Brief. They will understand what I need from the context.', B: 'Explicit: what I need, by when and why, spelled out in full.' },
  { id: 'fb2', scale: 'feedback', a: L, q: 'A team member\'s presentation went badly. Afterwards they ask you how it went. What do you say?',
    A: 'I tell them plainly which parts did not work and why.', B: 'I mention one or two points gently and save the rest for another time.' },
  { id: 'per2', scale: 'persuading', a: R, q: 'A colleague presents a new proposal to you. What convinces you most?',
    A: 'Seeing examples where it has already worked in practice.', B: 'Understanding the logic and the reasoning behind it.' },
  { id: 'lead2', scale: 'leading', a: L, q: 'You have an idea that affects another department. Who do you contact first?',
    A: 'The person in that department who works on it, whatever their level.', B: 'My manager, who then raises it with the head of that department.' },
  { id: 'dec2', scale: 'deciding', a: R, q: 'Imagine you lead a small project team that must choose between two approaches. What do you do?',
    A: 'I hear the team\'s views, then I make the call and announce it.', B: 'We talk it through until the whole team agrees on one approach.' },
  { id: 'tru2', scale: 'trusting', a: L, q: 'You meet a potential client for the first time. How do you use the first half hour?',
    A: 'On the business: their needs, what we can offer and the next steps.', B: 'On getting to know them: their background, their company, how they work.' },
  { id: 'dis2', scale: 'disagreeing', a: R, q: 'Two colleagues openly argue about a plan during a meeting. How do you see it?',
    A: 'It is uncomfortable: I would rather they sorted it out in private.', B: 'It is fine: an open argument can lead to a better plan.' },
  { id: 'sch2', scale: 'scheduling', a: L, q: 'You are working to a project plan. How do you treat the deadlines in it?',
    A: 'As firm commitments: once they are set, they should be met.', B: 'As targets that can move when priorities change.' },
]
// The five points between the two answers.
export const QUIZ_POINTS = ['Just like A', 'More like A', 'In between', 'More like B', 'Just like B']

// Rough, typical positions of the three communication styles on each scale (0 to 4), used only to choose
// the Arena counterpart whose style differs most. Our own estimate, not a published chart.
export const STYLE_POINTS = {
  linear: { communicating: 0.5, feedback: 1, persuading: 2, leading: 1, deciding: 1.5, trusting: 0.5, disagreeing: 1.5, scheduling: 0 },
  multi: { communicating: 2.5, feedback: 2, persuading: 1, leading: 3, deciding: 3.5, trusting: 4, disagreeing: 2, scheduling: 4 },
  reactive: { communicating: 4, feedback: 3.5, persuading: 2, leading: 3.5, deciding: 1, trusting: 3.5, disagreeing: 4, scheduling: 1.5 },
}
export const STYLE_NAMES = {
  linear: { name: 'Linear-active (The Organiser)', tag: 'task first' },
  multi: { name: 'Multi-active (The Socialiser)', tag: 'people first' },
  reactive: { name: 'Reactive (The Harmoniser)', tag: 'listen first' },
}

// answers: { questionId: 0 (just like A) to 4 (just like B) } -> positions { scaleKey: 0 to 4 }, the average of
// the scale's answers after turning each one round where answer A stands for the right end.
export function positionsFrom(answers) {
  const out = {}
  for (const s of SCALES) {
    const vals = STYLE_QUIZ.filter((x) => x.scale === s.key && answers[x.id] != null).map((x) => (x.a === L ? answers[x.id] : 4 - answers[x.id]))
    if (vals.length) out[s.key] = vals.reduce((t, v) => t + v, 0) / vals.length
  }
  return out
}

// The counterpart style furthest from the learner, and the two scales where they differ most.
export function counterpartFor(positions, style) {
  const dist = (st) => Math.sqrt(SCALES.reduce((a, s) => a + (positions[s.key] - STYLE_POINTS[st][s.key]) ** 2, 0))
  const pick = style || Object.keys(STYLE_POINTS).sort((a, b) => dist(b) - dist(a))[0]
  const gaps = SCALES.map((s) => ({ ...s, gap: Math.abs(positions[s.key] - STYLE_POINTS[pick][s.key]), you: positions[s.key], them: STYLE_POINTS[pick][s.key] }))
    .sort((a, b) => b.gap - a.gap)
  return { style: pick, top: gaps.slice(0, 2), gaps }
}

export const hasStyleProfile = (progress) => !!progress?.arenaStyle?.positions && Object.keys(progress.arenaStyle.positions).length === SCALES.length
