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

// One work situation per scale, with two opposite answers: "left" is the left end of the scale, "right" the right
// end. The learner places themselves on a 5-point scale between the two (Raad, 4 December 2026: predefined single
// answers don't fit everyone). The answer is 0 (fully left) to 4 (fully right).
export const STYLE_QUIZ = [
  { scale: 'communicating', q: 'A colleague asks whether your project is on track. It is about a week behind. What do you usually say?',
    left: '"It\'s a week behind. Here is why, and here is my plan to catch up."', right: '"It\'s moving along. You know how these things go at this stage."' },
  { scale: 'feedback', q: 'A colleague\'s draft has real problems. How do you usually tell them?',
    left: 'I list the problems plainly, even if others are in the meeting.', right: 'I hint at a few improvements and trust them to read what I mean.' },
  { scale: 'persuading', q: 'You need to convince your manager to try a new process. How do you build your case?',
    left: 'I explain the principle behind it first, then show how it applies.', right: 'I start with a real case where it worked and let the results speak.' },
  { scale: 'leading', q: 'You are in a meeting with your manager\'s manager. How do you usually behave?',
    left: 'Like any meeting: I speak up and challenge ideas, whoever said them.', right: 'I follow their lead, use titles and keep disagreement for later.' },
  { scale: 'deciding', q: 'Your team must choose a new supplier. How should the decision be made?',
    left: 'Everyone involved discusses it until we all agree, even if it takes weeks.', right: 'The manager decides quickly, and we adjust later if we need to.' },
  { scale: 'trusting', q: 'When do you start to trust a new business partner?',
    left: 'When they deliver what they promised, on time and to standard.', right: 'Once I know them personally, over meals and talks outside work.' },
  { scale: 'disagreeing', q: 'In a team meeting, you think a colleague\'s proposal is wrong. What do you do?',
    left: 'I say so openly and debate it there and then; it is about the idea.', right: 'I stay quiet in the meeting and talk to them privately afterwards.' },
  { scale: 'scheduling', q: 'A meeting is set for 10:00 with an agenda. What feels normal to you?',
    left: 'Start at 10:00 sharp and follow the agenda point by point.', right: 'Start when it suits everyone and follow the talk where it goes.' },
]
// The five points between the two answers.
export const QUIZ_POINTS = ['Just like A', 'More like A', 'In between', 'More like B', 'Just like B']

// Rough, typical positions of the three communication styles on each scale (0 to 4), used only to choose
// the Arena counterpart whose style differs most. Our own estimate, not a published chart.
export const STYLE_POINTS = {
  linear: { communicating: 0.5, feedback: 1, persuading: 3, leading: 1, deciding: 2, trusting: 0, disagreeing: 1.5, scheduling: 0 },
  multi: { communicating: 2.5, feedback: 1.5, persuading: 2, leading: 3, deciding: 3.5, trusting: 4, disagreeing: 0.5, scheduling: 4 },
  reactive: { communicating: 4, feedback: 4, persuading: 1, leading: 4, deciding: 0.5, trusting: 3.5, disagreeing: 4, scheduling: 1.5 },
}
export const STYLE_NAMES = {
  linear: { name: 'Linear-active', tag: 'task first' },
  multi: { name: 'Multi-active', tag: 'people first' },
  reactive: { name: 'Reactive', tag: 'listen first' },
}

// answers: { scaleKey: 0 to 4 } -> positions { scaleKey: 0 to 4 } (the scale answer is the position)
export function positionsFrom(answers) {
  return Object.fromEntries(SCALES.filter((s) => answers[s.key] != null).map((s) => [s.key, answers[s.key]]))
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
