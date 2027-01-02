// "Suggested route" for each Arena role-play (Raad, 31 December 2026; reworked 2 January 2027: "very systematic",
// high level, not too much detail, and not mostly about calming the other person down).
// Every role-play follows the same five phases. Only the first phase (how to open) and the one-line situation
// change with the role-play, because not every talk starts with calming someone down.
// Rules for these texts (Arena design rulebook): never name a hidden interest, a clue, the hidden key or a deal;
// name moves only. Text only: no prompt, character or marking reads this file (the hint writer may, see api/_hint.js).

export const ROUTE_NOTE = 'A guide, not a script. Use your own words, and adapt if the talk goes somewhere else. A step only counts when it works.'

// The five phases, the same in every role-play. Each matches the skills the report marks.
export const PHASES = ['Open', 'Explore interests', 'Dig deeper', 'Build options and trade', 'Close']

const route = (start, open, name) => ({
  start,
  steps: [
    { t: PHASES[0], d: open },
    { t: PHASES[1], d: `Ask open questions about what matters to ${name}, and let ${name} finish.` },
    { t: PHASES[2], d: 'Pick up what is said in passing. Mirror it or ask about it.' },
    { t: PHASES[3], d: 'Offer options that meet both sides\u2019 needs. Trade, don\u2019t give things away.' },
    { t: PHASES[4], d: 'Agree who does what, by when. Say it yourself, then check for a yes.' },
  ],
})

export const ROUTES = {
  // Level 1
  'late-report': route('Alex is angry before you say a word.', 'Let him vent. Acknowledge how he feels before you mention the deadline.', 'Alex'),
  'office-lease': route('Chris is annoyed about your missed calls and wants an answer today.', 'Own the missed calls in one line. Don\u2019t let \u201ctoday\u201d rush you into a number.', 'Chris'),
  'website-extras': route('Robin is charming and calls the extras \u201ctiny\u201d.', 'Be warm, but say no quick yes until you know what the extras take.', 'Robin'),
  'pay-review': route('You asked for this meeting, and Taylor avoids difficult topics.', 'Say why you are here, backed by your results. Bring the talk back kindly when it drifts.', 'Taylor'),
  'urgent-analysis': route('Pat is in a hurry and drops a big request on you.', 'Show you want to help. Don\u2019t open with \u201cI can\u2019t\u201d, and stay calm when Pat cuts in.', 'Pat'),
  // Level 2
  'job-offer': route('Jamie opens with a salary for a job you want.', 'Show you are pleased about the role, without accepting or naming your own number yet.', 'Jamie'),
  'headcount': route('Dana is cold and has already said no to others.', 'Own the late timing in one line, without arguing about the process.', 'Dana'),
  'tough-feedback': route('Sasha is defensive before you start.', 'Set a calm, private tone and say why you asked to meet.', 'Sasha'),
  'service-price': route('Lee likes your work and wants a lower price.', 'Stay friendly, and don\u2019t match the other quote before you know what is behind it.', 'Lee'),
  'insurance-claim': route('Quinn is calm and procedural, with a Friday deadline.', 'Stay calm too. You don\u2019t have to sign or refuse today.', 'Quinn'),
  // Level 3
  'fleet-deal': route('Jordan opens with a price and a deadline.', 'Acknowledge the deadline without accepting it. Don\u2019t let it set your pace.', 'Jordan'),
  'quality-escalation': route('Morgan is angry, and has a right to be.', 'Take responsibility and acknowledge the impact, with no excuses and no blame.', 'Morgan'),
  'client-leaving': route('Avery gives you an ultimatum and then goes quiet.', 'Acknowledge it calmly. Don\u2019t fill the silence with a discount.', 'Avery'),
  'meeting-ambush': route('Drew attacks your plan in front of the room.', 'Stay composed. Answer the fair part in one line, then turn the attack into a question.', 'Drew'),
  'team-merger': route('Rowan starts with a worrying letter.', 'Answer the letter honestly before your own agenda.', 'Rowan'),
}

export const routeFor = (id) => ROUTES[id] || null
