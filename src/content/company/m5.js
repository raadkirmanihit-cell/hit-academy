// Company edition overlay for Module 5 (see apply.js).
// The job offer becomes an annual service contract: same numbers (€64,000 offer, €68,000 walk-away,
// €75,000 ideal, Lena's limit €72,000), so the ZOPA lesson, slider and quiz answers stay the same.
// The ZOPA slider's own wording follows the edition in src/activities/Zopa.jsx.

export const contractRoleplay = {
  id: 'a-roleplay-contract', // its own id: saved paths from the job offer version do not fit these nodes
  kind: 'branching',
  title: 'Role-play: negotiating the contract',
  intro: 'You sell IT support services, and a growing company has offered you an annual contract worth €64,000. You prepared: your ideal is €75,000, your walk-away point is €68,000, and payment within 30 days is a must-have. Your BATNA is moderate: two other prospects are in final talks, but nothing is signed yet. Today you meet Lena, the client\'s procurement lead. Watch the two meters.',
  img: 'img/m5/batna.webp',
  counterpart: { name: 'Lena', initials: 'LE', role: 'Procurement lead' },
  meterLabels: ['Progress towards a good deal', 'Relationship'],
  start: { outcome: 20, relationship: 40 },
  nodes: {
    start: {
      say: 'Thanks for coming in. We\'re really keen to work with you. So, what did you think of our offer?',
      choices: [
        { t: '"Thank you. Honestly, though, €64,000 is too low for this scope. I have other clients ready to sign, so I\'d need you to do quite a bit better than that."', tag: 'Bluff', d: [-5, -15], next: 'bluff', fb: 'Nothing is signed elsewhere, so this is a bluff, and you lead with it before any rapport.' },
        { t: '"Thank you, we\'re keen too. Could we agree how to use the time? I\'d like to understand your priorities for the service first, then talk about the price."', tag: 'Set the stage', d: [15, 15], next: 'explore', fb: 'Step 2: you open with a clear agenda and a cooperative tone.' },
        { t: '"It\'s great, thank you. Honestly, we\'re just happy to win a client like you. We accept, and we\'re ready to start whenever suits you!"', tag: 'Unprepared', d: [-15, 5], next: 'endAccept', fb: 'You abandon your preparation: the offer is below your walk-away point.' },
      ],
    },
    bluff: {
      say: 'Other clients? Which ones? We\'d need to see their terms to consider matching.',
      choices: [
        { t: '"To be accurate, we\'re in final talks with two other clients, nothing signed yet. I\'d rather understand what matters to you, and find terms that work."', tag: 'Recover', d: [10, 10], next: 'explore', fb: 'Honesty restores credibility. Signal market interest without bluffing, as the module advises for a moderate BATNA.' },
        { t: '"I\'m afraid I can\'t share that, it\'s confidential. But I can tell you it\'s a better offer. Match it, or I\'ll have to walk away."', tag: 'Ultimatum', d: [-15, -20], next: 'endBreak', fb: 'An ultimatum built on a bluff. If she calls it, you have nothing.' },
      ],
    },
    explore: {
      say: 'Of course. We\'re opening a second site in six months, and we need a supplier who can cover both. Budget is tight this year, though: this service has a fixed budget line.',
      choices: [
        { t: '"That helps. What does the budget line look like for this service, and how could it grow?"', tag: 'Explore interests', d: [15, 10], next: 'band', fb: 'Step 3: open questions uncover priorities, pressures and timing.' },
        { t: '"With respect, every client says budget is tight. I\'m sure there\'s more flexibility than that if you really want the right supplier."', tag: 'Dismissive', d: [-10, -15], next: 'cold', fb: 'You dismiss her constraint instead of exploring it.' },
      ],
    },
    cold: {
      say: 'Well, in our case it\'s true.',
      choices: [
        { t: '"Then we\'ll need €75,000, or I\'m afraid this won\'t work for us."', tag: 'Ultimatum', d: [-10, -15], next: 'endBreak', fb: 'An ultimatum with a moderate BATNA is a gamble you are likely to lose.' },
        { t: '"Sorry, that came out wrong. Help me understand how the budget is set."', tag: 'Recover', d: [10, 10], next: 'band', fb: 'You repair the relationship and return to exploring.' },
      ],
    },
    band: {
      say: 'The budget for this service is €62,000 to €72,000 a year. Going higher depends on covering more of the business.',
      choices: [
        { t: '"So the priority is a supplier who can cover the second site soon, within a fixed budget. We\'ve set up three similar sites. Given that, I\'d propose €71,000, with payment within 30 days."', tag: 'Shape and trade', d: [20, 5], next: 'counter', fb: 'Step 4: you summarise her interests, then present an offer linked to them, inside her own standard (the budget line).' },
        { t: '"Then we want the top of the budget, €72,000. We\'ve set up three similar sites, so I\'m sure we\'ll be worth it quickly. That\'s our final answer, and I\'d like it confirmed in writing today."', tag: 'Positional', d: [0, -10], next: 'counter', fb: 'Within the budget, but stated as a demand, not linked to her interests.' },
      ],
    },
    counter: {
      say: 'Payment within 30 days is fine. €71,000 is above what I can approve today. I could do €68,000.',
      choices: [
        { t: '"We\'re close now. Let\'s just split the difference at €69,500 and shake on it, so we can both move on."', tag: 'Compromise', d: [5, 0], next: 'endSplit', fb: 'Quick, but it ignores the trade that would have served you both better.' },
        { t: '"Okay. To be honest, €68,000 is our walk-away point, so that works. Fine, let\'s agree €68,000 and move on."', tag: 'Reveals limit', d: [0, 0], next: 'endSplit', fb: 'Never reveal your walk-away point as if it were your goal.' },
        { t: '"I appreciate that. If we take on the second site from month three, could we agree a review to €72,000 at six months, in writing?"', tag: 'Shape and trade', d: [20, 10], next: 'review', fb: '"If we do X, could you do Y?" You trade something she values (early cover of the second site) for something you value.' },
      ],
    },
    review: {
      say: 'I like that: it\'s tied to exactly what we need. I can get a six-month review approved. Shall we leave it there?',
      choices: [
        { t: '"Great, that all sounds perfect to me. Thank you so much for your time today, and for being so open about the budget. We\'re really looking forward to working with your team. See you soon!"', tag: 'Loose close', d: [0, 5], next: 'endLoose', fb: 'Without a summary and written confirmation, details can get lost.' },
        { t: '"Let me summarise: €68,000 now, payment within 30 days, cover of the second site from month three, and a written review to €72,000 at six months. Could you send that in writing by Thursday?"', tag: 'Close and confirm', d: [20, 15], next: 'endStrong', fb: 'Step 5: summarise, confirm next steps and timing, and end on respect.' },
      ],
    },
    endStrong: { end: true, verdict: 'Prepared, and it paid off', say: 'Absolutely. You\'ll have it on Thursday. We\'re looking forward to working together.', summary: 'You never went below your walk-away point, protected your must-have, used her own standard (the budget line) and traded early cover of the second site for a written review. That is the five-step framework at work: plan the path, set the stage, explore interests, shape and trade, close and confirm.' },
    endLoose: { end: true, verdict: 'Good deal, loose ending', say: 'See you soon!', summary: 'The terms are good, but nothing is confirmed in writing. Step 5 matters: summarise, confirm responsibilities and timing, and get it written down.' },
    endSplit: { end: true, verdict: 'Acceptable, but value left on the table', say: 'Fine, let\'s do that.', summary: 'You reached your walk-away point or a bit above, but missed the trade that served both sides better: early cover of the second site in exchange for a written review.' },
    endAccept: { end: true, verdict: 'Below your walk-away point', say: 'Wonderful! I\'ll send the contract.', summary: 'You accepted €64,000, below the €68,000 walk-away point you prepared, and never raised your must-have. Preparation only helps if you use it.' },
    endBreak: { end: true, verdict: 'The bluff was called', say: 'I\'m afraid we can\'t go further. Good luck with the other clients.', summary: 'An ultimatum built on a moderate BATNA backfired. Signal market interest without bluffing, and reference your BATNA only after rapport, as confidence, not a threat.' },
  },
}

export default {
  swaps: [
    // Goal range and ZOPA lessons
    ['Example: a job offer. You negotiate', 'Example: a service contract. You negotiate'],
    ['Example: Lena can\'t pay more than **€72,000**, the top of her salary band.', 'Example: Lena, the client\'s procurement lead, can\'t pay more than **€72,000**, the top of her budget for this service.'],
    ['Here, any salary from €68,000 to €72,000.', 'Here, any annual price from €68,000 to €72,000.'],
    ['What other deals, suppliers, employers or outcomes are available?', 'What other deals, suppliers, clients or outcomes are available?'],
    ['Reach out to potential partners, vendors or employers, even if', 'Reach out to potential partners, vendors or clients, even if'],
    // BATNA lesson
    ['Accepting a job with lower pay but better working conditions.', 'Moving to a cheaper office that is further from your clients.'],
    // Quick check and quiz
    ['to make sure you don\'t lose the offer and have to start the whole job search again from scratch.', 'to make sure you don\'t lose the deal and have to start looking for a new client from scratch.'],
    ['look for value beyond salary, or be ready', 'look for value beyond price, or be ready'],
    ['from a salary talk to a supplier renewal.', 'from a budget request to a supplier renewal.'],
    ['The most the employer can pay is €72,000.', 'The most the client can pay is €72,000.'],
    ['Any salary in this range is better', 'Any price in this range is better'],
    ['Above €72,000 the employer prefers their BATNA', 'Above €72,000 the client prefers their BATNA'],
  ],
  byId: {
    // Lesson 3: the BATNA example tables (no ids on tables: replaced inside the lesson).
    'l3-strength': (lesson) => ({
      ...lesson,
      blocks: lesson.blocks.map((b) => {
        if (b.t !== 'table') return b
        if (b.rows?.[0]?.[0] === 'Job offer negotiation') return { ...b, rows: [['Office lease renewal', 'Another office that is cheaper but further from your clients', 'Moderate', 'It\'s viable but may not fully meet your goals (e.g. location).'], ...b.rows.slice(1)] }
        if (b.reveal === '4 · A job offer negotiation') return { ...b, reveal: '4 · Agreeing a deadline with another department', rows: [
          ['Strong', 'An approved contractor is ready to start if the other department can\'t deliver in time.', 'It\'s concrete, available and valuable: immediate leverage.', 'Negotiate firmly on the date, scope or quality.'],
          ['Medium', 'You could move your own team onto the work, but your other projects would slip.', 'Possible but costly: some leverage, limited pressure.', 'Use cautiously: mention the option without threatening.'],
          ['Weak', 'Nobody else can do the work, and your project depends on it.', 'No fallback; dependent on one outcome.', 'Focus on shared goals and what a delay would cost both teams; avoid ultimatums.'],
        ] }
        return b
      }),
    }),
    'a-priority-tiers': {
      prompt: 'Sam, an operations manager, is buying a new customer database for the company. Sam has told you: "We can\'t pay more than €68,000 a year, and our customer data must be stored in the EU because of our contracts. I\'d really like training for the team and a named account manager. The start date, the contract length and branded reports don\'t matter much to me." Sort each item. On a phone, tap a card and then tap a box.',
      items: [
        { id: 'p1', text: 'A price of no more than €68,000 a year', answer: 'must', why: 'Above this, Sam would rather keep looking. It is Sam\'s walk-away point.' },
        { id: 'p2', text: 'Customer data stored in the EU', answer: 'must', why: 'Sam\'s contracts make this non-negotiable.' },
        { id: 'p3', text: 'A named account manager', answer: 'important', why: 'Sam would really like it, but could accept a review after six months.' },
        { id: 'p4', text: 'Training for the team', answer: 'important', why: 'Valuable to Sam, and worth pushing for, but not a deal-breaker.' },
        { id: 'p5', text: 'Start date in four weeks rather than two', answer: 'trade', why: 'Sam doesn\'t mind, so it is something Sam can offer in exchange.' },
        { id: 'p6', text: 'A three-year contract rather than one year', answer: 'trade', why: 'The length doesn\'t matter much to Sam, so Sam can concede it to win on something that matters more.' },
        { id: 'p7', text: 'Reports with the company logo on them', answer: 'trade', why: 'Branding doesn\'t matter much to Sam: an affordable concession.' },
      ],
    },
    'a-rate-batna': (a) => ({
      ...a,
      items: a.items.map((it) => (
        it.id === 'b1' ? { ...it, text: 'A team lead whose director has already agreed to lend two people if the request is turned down' }
          : it.id === 'b5' ? { ...it, text: 'An account manager in promising talks with other clients, but nothing signed yet' }
            : it)),
    }),
    'l5-roleplay': { title: 'Role-play: negotiating the contract' },
    'a-roleplay-offer': contractRoleplay,
  },
}
