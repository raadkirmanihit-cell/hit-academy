// The H.I.T. Method: Hold, Inquire, Translate. H.I.T.'s signature model over the whole course.
// Decided with Raad on 3 December 2026 after a page-by-page check of all seven modules.
//
// One test decides every letter: which question does this lesson help you answer?
//   Hold      looks at you:   "Where do I stand, and am I steady?"
//   Inquire   looks at them:  "What do they really mean and need?"
//   Translate looks at the space between you: "What do I say and propose so we can both say a real yes?"
//
// A module's badge is its lead letter: the one most of its teaching pages are about. Smaller shares are
// named as "also uses". Module 7 carries all three by design: every tactic page trains all three.
// The order (Hold, then Inquire, then Translate) is the default route in a conversation, not a law:
// you loop back to Hold whenever pressure returns.

export const METHOD = {
  name: 'The H.I.T. Method',
  tagline: 'Hold your nerve. Inquire the right way. Translate it into agreement.',
}

export const LETTERS = {
  H: {
    word: 'Hold',
    short: 'steady and within your limits',
    question: 'Where do I stand, and am I steady?',
    about: 'you',
    covers: 'Your state, your behaviour, your chosen strategy, your goals, priorities, limits and alternatives. Decided by you, not pulled out of you by pressure.',
    not: 'Hold is not stubbornness. Before the pressure starts, you know what matters most to you, where your limit is and what you will do if there is no deal. When the pressure comes, you notice it, slow down and keep that line. You can still move, but every move is your choice: you give something only to get something back, never just to make the tension stop.',
  },
  I: {
    word: 'Inquire',
    short: 'the right way',
    question: 'What do they really mean and need?',
    about: 'them',
    covers: 'The right questions (no-oriented, and calibrated "what" and "how" questions) and the tools that work like questions: labels, mirrors and silence. Your voice, the tone that helps people relax and open up. Reading emotions, the real yes and no, interests, their alternatives and their tactics.',
    not: 'Inquire never means interrogating. The way you ask decides whether people open up or defend.',
  },
  T: {
    word: 'Translate',
    short: 'into agreement',
    question: 'What do I say and propose so we can both say a real yes?',
    about: 'the deal',
    covers: 'What you propose (options, criteria, anchors, frames, trades), the words you put it in, and how you make it stick (commitment, counters to tactics, closing).',
    not: 'Translate turns what you learned into something both sides can agree to. You take the needs and interests you uncovered, theirs and yours, and shape them into an offer they can see the value in, then turn their yes into a commitment. It is not spin: you present the value honestly, and every persuasion tool in this course comes with an integrity rule.',
  },
}

export const ORDER = ['H', 'I', 'T']

// Lead letter(s) per module, from the page-by-page check (shares of teaching pages, rounded).
export const MODULE_LETTERS = {
  m1: {
    lead: ['H'], also: [],
    line: 'This module trains your Hold: how you show up, the strategy you choose on purpose, and the issues that matter most to you.',
    route: 'Modules 1 to 4 walk the route once. This is the first stop.',
  },
  m2: {
    lead: ['I'], also: ['H', 'T'],
    line: 'This module trains your Inquire: reading and drawing out the emotional conversation. It also uses Hold (staying composed) and Translate (confronting without confrontation).',
    route: 'Modules 1 to 4 walk the route once. Here you move from Hold to Inquire.',
  },
  m3: {
    lead: ['I'], also: ['T'],
    line: 'This module trains your Inquire: hearing the real yes, inviting a safe no and using silence to learn more. It also uses Translate (turning a yes into a commitment).',
    route: 'Modules 1 to 4 walk the route once. This is still Inquire.',
  },
  m4: {
    lead: ['T'], also: ['I'],
    line: 'This module trains your Translate: moving a stuck conversation to agreement with options and fair criteria. It also uses Inquire (the interests behind positions).',
    route: 'Modules 1 to 4 walk the route once. This is the last stop: Translate.',
  },
  m5: {
    lead: ['H'], also: ['T'],
    line: 'This module deepens your Hold: your goals, walk-away point and alternatives, set before anyone sits down. It also uses Translate (leverage and how you run the meeting).',
    route: 'Modules 5 and 6 go round again, deeper. This is Hold through preparation.',
  },
  m6: {
    lead: ['T'], also: ['I'],
    line: 'This module deepens your Translate: framing what you propose so its value is seen. It also uses Inquire (calibrated questions).',
    route: 'Modules 5 and 6 go round again, deeper. This is Translate through persuasion.',
  },
  m7: {
    lead: ['H', 'I', 'T'], also: [],
    line: 'This module puts all three under pressure. Every tactic is met in the same order: hold steady, read and test it, counter it.',
    route: 'The final module, and the one where the whole method comes together. It ends with your own H.I.T. plan.',
  },
}

// Letter of each HIT Mentor move (src/coach/moves.js). Hold: about you; Inquire: drawing them out;
// Translate: what you say, propose or secure.
export const MOVE_LETTERS = {
  'calm-assertiveness': 'H', 'self-regulation': 'H', 'strategic-pause': 'H', 'goals-and-limits': 'H', batna: 'H',
  'supportive-assertiveness': 'I', labeling: 'I', 'verbal-mirroring': 'I', 'allegation-assessment': 'I',
  'strategic-empathy': 'I', 'counterfeit-yes': 'I', 'no-oriented-question': 'I', silence: 'I',
  'interests-behind-positions': 'I', 'six-needs': 'I', 'calibrated-questions': 'I', 'decode-tactic': 'I',
  'midnight-voice': 'I', 'assertive-voice': 'I',
  'transparent-assertiveness': 'T', 'confront-without-confrontation': 'T',
  'commitment-yes': 'T', 'separate-people-problem': 'T', 'generate-options': 'T', 'objective-criteria': 'T',
  'loss-aversion': 'T', anchoring: 'T', 'fairness-play': 'T', 'illusion-of-choice': 'T', reciprocity: 'T',
}

// Letters of each Arena skill (src/coach/scoring.js). Display only: the rubric and scores are unchanged.
export const SKILL_LETTERS = {
  empathy: ['H', 'I'],
  questions: ['I'],
  interests: ['I', 'T'],
  leverage: ['H', 'T'],
  closing: ['T', 'H'],
}

export const letterWord = (l) => LETTERS[l]?.word || ''
