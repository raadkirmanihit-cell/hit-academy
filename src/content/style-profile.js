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

// One work situation per scale. v is the answer's place on the scale, 0 (left end) to 3 (right end).
// Options are listed in a mixed order on purpose, so the answer does not follow the scale from top to bottom.
export const STYLE_QUIZ = [
  { scale: 'communicating', q: 'A colleague asks whether your project is on track. It is about a week behind. What do you usually say?', options: [
    { v: 2, t: '"It\'s going fairly well overall, with a few things still to settle."' },
    { v: 0, t: '"It\'s a week behind. Here is why, and here is my plan to catch up."' },
    { v: 3, t: '"It\'s moving along. You know how these things go at this stage."' },
    { v: 1, t: '"Mostly on track. One part is about a week behind, and I\'m on it."' },
  ] },
  { scale: 'feedback', q: 'A colleague\'s draft has real problems. How do you usually tell them?', options: [
    { v: 1, t: 'I tell them directly, but one to one rather than in front of others.' },
    { v: 3, t: 'I hint at a few improvements and trust them to read what I mean.' },
    { v: 0, t: 'I list the problems plainly, even if others are in the meeting.' },
    { v: 2, t: 'I start with what works, then raise the problems gently in private.' },
  ] },
  { scale: 'persuading', q: 'You need to convince your manager to try a new process. How do you build your case?', options: [
    { v: 3, t: 'I start with a real case where it worked and let the results speak.' },
    { v: 1, t: 'I outline the reasoning briefly, then move on to how it would work.' },
    { v: 2, t: 'I show a quick example first, then explain why it works.' },
    { v: 0, t: 'I explain the principle behind it first, then show how it applies.' },
  ] },
  { scale: 'leading', q: 'You are in a meeting with your manager\'s manager. How do you usually behave?', options: [
    { v: 0, t: 'Like any meeting: I speak up and challenge ideas, whoever said them.' },
    { v: 2, t: 'I let my manager lead and add my view when it is asked for.' },
    { v: 3, t: 'I follow their lead, use titles and keep disagreement for later.' },
    { v: 1, t: 'I speak freely, with a little more care about how I phrase things.' },
  ] },
  { scale: 'deciding', q: 'Your team must choose a new supplier. How should the decision be made?', options: [
    { v: 2, t: 'We hear the main views, then the manager decides within a few days.' },
    { v: 0, t: 'Everyone involved discusses it until we all agree, even if it takes weeks.' },
    { v: 1, t: 'We collect everyone\'s views, aim for broad agreement, then confirm it.' },
    { v: 3, t: 'The manager decides quickly, and we adjust later if we need to.' },
  ] },
  { scale: 'trusting', q: 'When do you start to trust a new business partner?', options: [
    { v: 3, t: 'Once I know them personally, over meals and talks outside work.' },
    { v: 0, t: 'When they deliver what they promised, on time and to standard.' },
    { v: 2, t: 'When we have spent some time together and I know them a little.' },
    { v: 1, t: 'Mainly when they deliver, though getting on well helps.' },
  ] },
  { scale: 'disagreeing', q: 'In a team meeting, you think a colleague\'s proposal is wrong. What do you do?', options: [
    { v: 1, t: 'I raise my concern in the meeting, choosing my words carefully.' },
    { v: 3, t: 'I stay quiet in the meeting and talk to them privately afterwards.' },
    { v: 0, t: 'I say so openly and debate it there and then; it is about the idea.' },
    { v: 2, t: 'I ask a question in the meeting and share my real view later.' },
  ] },
  { scale: 'scheduling', q: 'A meeting is set for 10:00 with an agenda. What feels normal to you?', options: [
    { v: 2, t: 'Start when people are ready, and use the agenda as a rough guide.' },
    { v: 0, t: 'Start at 10:00 sharp and follow the agenda point by point.' },
    { v: 3, t: 'Start when it suits everyone and follow the talk where it goes.' },
    { v: 1, t: 'Start within a few minutes and mostly follow the agenda.' },
  ] },
]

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

// answers: { scaleKey: v (0 to 3) } -> positions { scaleKey: 0 to 4 }
export function positionsFrom(answers) {
  return Object.fromEntries(SCALES.filter((s) => answers[s.key] != null).map((s) => [s.key, (answers[s.key] * 4) / 3]))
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
