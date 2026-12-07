// Module 3, Lesson 5: Yes, no and silence across cultures. Added beyond Raad's chapter (December 2026), from
// Richard Lewis's three communication styles and Erin Meyer's eight scales, written in H.I.T.'s own words.
// Copyright: ideas only, no copied charts, no country placements, no quotes from either book.
// Guard rails (Raad, 4 December 2026): ask, don't assume; describe behaviour, never nationality; never infer
// culture from a name. The scenario names are deliberately not tied to any culture.

const img = (name) => `img/m3/${name}.webp`
const qc = (id, q, options) => ({ t: 'quickCheck', id, q, options })

export const cultureLesson = {
  id: 'l5', kind: 'lesson', title: '5 · Yes, no and silence across cultures',
  steps: [
    {
      id: 'l5-why', title: 'Why yes, no and silence get misread across cultures',
      blocks: [
        { t: 'lead', text: 'Everything in this module, the yes, the no and the pause, carries a different meaning in different cultures. A polite "we will look at it" can be a firm no. A long silence can be respect, not rejection.' },
        { t: 'img', src: img('culture-misread'), alt: 'Illustration: one colleague says "Yes, yes!", "A little difficult..." or nothing at all, while the colleague across the table wonders: a deal, or a polite no?', ratio: '1600/700' },
        { t: 'p', text: 'Most cross-cultural clashes are not about the deal itself. They are about **style**: how directly people say what they mean, whether trust comes from the work or from the relationship, and what silence is for. When styles differ, each side tends to read the other\'s behaviour as a message about intent, and gets it wrong.' },
        { t: 'table', head: ['What you notice', 'The easy misreading', 'A possible style reason'], rows: [
          ['A warm "yes, yes" that never turns into action', 'They agreed, so the deal is done', 'A yes that means "I hear you", said to keep the conversation pleasant'],
          ['"That could be a little difficult", then a change of subject', 'They are open to it and just need time', 'A polite no, said indirectly so nobody loses face'],
          ['A long silence after your offer', 'They are unhappy, or pushing you to drop your price', 'Careful thought before answering; silence as a sign of respect'],
          ['A blunt "no, that will not work" in front of the team', 'They are hostile or want to embarrass you', 'Open disagreement is normal and not personal'],
          ['Nothing can be agreed until the boss has seen it', 'A stalling tactic', 'Decisions are made at the top, or only once the whole group agrees'],
        ], caption: 'The same signal, two very different readings. The rest of this lesson shows how to tell them apart.' },
        { t: 'research', added: true, title: 'Mixed-culture negotiations leave value on the table', text: 'In a study of American and Japanese managers, pairs from **different** cultures reached lower joint gains than pairs from the **same** culture. One reason: across cultures, negotiators judged the other side\'s priorities less accurately. They were reading the signals through their own style.', cite: ['brett1998'] },
        { t: 'callout', tone: 'warn', title: 'Ask, don\'t assume', list: [
          'Culture describes **averages across large groups**. The person in front of you may be very different, shaped by their company, their job, their age or years spent abroad.',
          'Never guess someone\'s style from their name, accent or passport. Watch what they actually do and say.',
          'Treat every style idea in this lesson as **a guess to test with a question**, never as a verdict about a person.',
        ] },
        qc('qc-culture-why', 'A new client answers your proposal with "Yes, yes, we will think about it" and moves on. What does this lesson suggest?', [
          { t: 'Treat it as a likely commitment yes and send the contract the same afternoon.', fb: 'That is the expensive mistake from Lesson 1. In many styles this yes means "I hear you", not "I agree".' },
          { t: 'Read it as a possible polite yes or no, and test it with a specific question.', correct: true, fb: 'Right. You don\'t label the client; you test the yes, exactly as you would in Lesson 2.' },
          { t: 'Decide their culture must be indirect, and stop asking for a clear answer.', fb: 'That is guessing a culture, not reading a person. Test the behaviour you see with a question.' },
        ]),
      ],
    },
    {
      id: 'l5-styles', title: 'Three broad communication styles',
      blocks: [
        { t: 'p', text: 'The British cross-cultural trainer Richard Lewis grouped communication into three broad styles. Most people mix all three and lean towards one. Use them to **describe behaviour you can see**, not to put people in boxes. To make them easy to remember, we give each one a short nickname: **The Organiser**, **The Socialiser** and **The Harmoniser**. The next three pages give each style a full profile, so you can recognise it quickly.' },
        { t: 'cards', imgRatio: '3/2', items: [
          { img: img('style-linear'), eyebrow: 'Task first', title: 'Linear-active (The Organiser)', color: 'var(--navy-2)', text: 'Organised planners who take one thing at a time, keep to facts and agendas, and say plainly what they mean.' },
          { img: img('style-multi'), eyebrow: 'People first', title: 'Multi-active (The Socialiser)', color: 'var(--orange)', text: 'Lively, talkative and relationship-driven people who juggle several things at once and show their feelings openly.' },
          { img: img('style-reactive'), eyebrow: 'Listen first', title: 'Reactive (The Harmoniser)', color: 'var(--b-assertive)', text: 'Courteous, attentive listeners who protect harmony, think before they speak and respond to your proposal rather than opening.' },
        ] },
        { t: 'h', text: 'Quick spotter: the three styles side by side' },
        { t: 'table', head: ['What to watch', 'Linear-active (The Organiser)', 'Multi-active (The Socialiser)', 'Reactive (The Harmoniser)'], rows: [
          ['Talking and listening', 'Talks and listens in turns', 'Talks most of the time', 'Listens most of the time'],
          ['Interrupting', 'Rarely interrupts', 'Interrupts often, out of interest', 'Never interrupts'],
          ['Agenda and plans', 'Detailed plan, one step at a time', 'Broad outline, several things at once', 'Big picture first, details later'],
          ['Feelings and body language', 'Feelings partly hidden; few gestures', 'Feelings shown openly; big gestures', 'Feelings hidden; very subtle signals'],
          ['Time', 'Punctual; the schedule rules', 'Flexible; people come before the clock', 'Patient; takes the time a decision needs'],
          ['Trust comes from', 'Facts, documents and delivery', 'The personal relationship', 'Respect, harmony and a long-term bond'],
          ['Facts or diplomacy', 'Truth before diplomacy', 'Feelings before facts', 'Diplomacy before truth'],
          ['A "yes" usually means', 'Agreement', 'Enthusiasm right now', '"I hear you"'],
          ['A "no" sounds like', 'A plain no, with reasons', 'An emotional push back that may still move', '"Difficult", "we will study it", a change of subject'],
          ['Silence means', 'Something is wrong, so fill it', 'Rare; feels cold', 'Thinking, and respect'],
        ], caption: 'Spot two or three matching behaviours before you lean on a style, and then test your reading with a question.' },
        { t: 'p', text: 'Lewis drew the three styles as the corners of a triangle and placed national cultures along its sides, as averages. We keep them out of the lesson itself on purpose: knowing a country\'s average tells you far less than watching the person in front of you.' },
        { t: 'reveal', label: 'For reference: Lewis\'s triangle with country positions (optional)', blocks: [
          { t: 'p', text: 'If you are curious, this is where Lewis placed national cultures, as averages. Read it with the "Ask, don\'t assume" rule from the first page of this lesson: it says nothing reliable about any one person, and it is never a reason to guess someone\'s style from their nationality.' },
          { t: 'img', src: img('lewis-triangle'), alt: 'Triangle diagram with Linear-active, Multi-active and Reactive at the corners and national cultures placed along the sides as averages', ratio: '1400/1000' },
        ] },
        { t: 'research', added: true, title: 'How solid is the three-style model?', text: 'Lewis built the model from decades of language teaching, training and consulting across many countries, and it is widely used in business. It has had **far less independent testing** than research-based frameworks, so treat it as a practical shorthand for noticing differences, not a scientific measurement of anyone.', cite: ['lewis2006'] },
      ],
    },
    {
      id: 'l5-linear', title: 'Style 1: Linear-active (The Organiser)',
      blocks: [
        { t: 'person', img: img('style-linear'), ratio: '3/2', alt: 'Illustration: a presenter pointing at an agenda with ticked items, a clock on the wall and a tidy desk', eyebrow: 'Style 1 · Task first', name: 'Linear-active (The Organiser)', text: 'Structured, task-focused planners who like to get things done in order. They build arguments on logic and evidence, follow the agreed process, and expect what is said to be meant and what is agreed to be done.' },
        { t: 'cols2', items: [
          { title: 'How to spot them', list: [
            'Talks and listens in turns, and rarely interrupts',
            'Sticks to the agenda and handles one topic at a time',
            'Plans step by step and keeps to the schedule',
            'Arrives on time and expects you to as well',
            'Backs points with facts, figures and documents',
            'Polite but direct: says what they mean',
            'Keeps feelings and body language fairly restrained',
            'Keeps small talk short and separates work from private life',
            'Respects rules, procedures and written agreements',
            'Prefers an honest answer to a diplomatic one',
          ] },
          { title: 'Yes, no and silence', list: [
            '**Yes** usually means agreement, and they expect it to hold.',
            '**No** is said openly, with reasons. It is about the issue, not about you.',
            '**Silence** feels uncomfortable. They may fill it, or read your silence as doubt.',
          ], listTitle: 'What they mean' },
        ] },
        { t: 'cols2', items: [
          { title: 'How they may misread other styles', list: [
            'Long stories and warm-up time as a lack of focus',
            'Flexible timing as unreliability',
            'Vague or indirect answers as evasive or dishonest',
            'Strong emotion as unprofessional',
          ] },
          { title: 'How to work with them', list: [
            'Send a clear agenda and stick to it',
            'Lead with data, evidence and a logical case',
            'Be on time and keep to the time agreed',
            'Give a straight answer, even when it is no',
            'Confirm what was agreed in writing',
          ], listTitle: 'Translate' },
        ] },
        qc('qc-culture-linear', 'In your first meeting, a counterpart hands out an agenda, keeps the small talk to a minute and asks for your figures. Which style do these behaviours point to?', [
          { t: 'Multi-active (The Socialiser): they are just warming up before the real conversation.', fb: 'A multi-active counterpart would usually spend longer on the relationship before any figures.' },
          { t: 'Linear-active (The Organiser): task first, one step at a time, facts before feelings.', correct: true, fb: 'Right. Three matching behaviours: an agenda, short small talk and a request for data. Bring numbers and a clear answer.' },
          { t: 'Reactive (The Harmoniser): they are waiting for you to make the first proposal.', fb: 'Reactive counterparts tend to listen and respond. Driving the agenda like this points elsewhere.' },
        ]),
      ],
    },
    {
      id: 'l5-multi', title: 'Style 2: Multi-active (The Socialiser)',
      blocks: [
        { t: 'person', img: img('style-multi'), ratio: '3/2', alt: 'Illustration: two lively people at a café table, arms raised, surrounded by speech bubbles and a ringing phone', eyebrow: 'Style 2 · People first', name: 'Multi-active (The Socialiser)', text: 'Warm, expressive and talkative people for whom relationships and feelings come first. They juggle several things at once, adapt plans as they go, and trust the person before the paperwork.' },
        { t: 'cols2', items: [
          { title: 'How to spot them', list: [
            'Talks a lot, with energy and feeling',
            'Interrupts often, as a sign of interest',
            'Juggles several topics, calls or tasks at once',
            'Plans in broad outline and changes course as things move',
            'Treats timings as flexible; people come before the clock',
            'Uses expressive face, voice and hand gestures',
            'Shows emotions openly, the good and the bad',
            'Mixes business and social time; the long lunch is part of the deal',
            'Goes to the key person rather than through the formal process',
            'Persuades with warmth and story; feelings can outweigh facts',
          ] },
          { title: 'Yes, no and silence', list: [
            '**Yes** can be enthusiasm in the moment rather than a final commitment.',
            '**No** may come loud and emotional, yet still be open to discussion.',
            '**Silence** is rare and can feel cold or unfriendly to them.',
          ], listTitle: 'What they mean' },
        ] },
        { t: 'cols2', items: [
          { title: 'How they may misread other styles', list: [
            'A strict agenda as cold or distrustful',
            'A calm, restrained manner as lack of interest',
            'Quiet listening as disapproval',
            'Insisting on the written process as not trusting them',
          ] },
          { title: 'How to work with them', list: [
            'Invest time in the relationship before the numbers',
            'Show warmth and energy; meet in person or on video when you can',
            'Let the conversation wander, then bring it back to one next step',
            'Turn an enthusiastic yes into a commitment (Lesson 2)',
            'Send a friendly written summary of what was agreed',
          ], listTitle: 'Translate' },
        ] },
        qc('qc-culture-multi', 'A partner talks over you with obvious excitement, takes a call mid-meeting, and says "Yes, we will absolutely do this!" What should you do next?', [
          { t: 'Treat the enthusiasm as a firm yes and start the work straight away.', fb: 'Enthusiasm in the moment is not yet commitment. Test it before you invest.' },
          { t: 'Point out politely that interrupting and phone calls are unprofessional.', fb: 'That judges their style instead of reading it, and it costs you the relationship that drives trust here.' },
          { t: 'Share the energy, then pin down who does what by when before you leave.', correct: true, fb: 'Right. You match the warmth and still turn the yes into a commitment, as in Lesson 2.' },
        ]),
      ],
    },
    {
      id: 'l5-reactive', title: 'Style 3: Reactive (The Harmoniser)',
      blocks: [
        { t: 'person', img: img('style-reactive'), ratio: '3/2', alt: 'Illustration: one person talks while the other listens quietly, hand at chin, with a thinking bubble', eyebrow: 'Style 3 · Listen first', name: 'Reactive (The Harmoniser)', text: 'Courteous, attentive listeners who rarely start the discussion. They listen first, think carefully, and respond to your proposal. Harmony and saving face, theirs and yours, matter more than winning a point.' },
        { t: 'cols2', items: [
          { title: 'How to spot them', list: [
            'Listens far more than they talk',
            'Never interrupts, and waits for you to finish',
            'Waits for your proposal, then reacts to it',
            'Pauses before answering; silence is normal',
            'Speaks quietly, often indirectly',
            'Keeps facial expression and body language subtle',
            'Avoids open confrontation, especially in front of others',
            'Shows respect for seniority and for the long-term relationship',
            'Looks at the general principle before the details',
            'Is modest about their own strengths',
          ] },
          { title: 'Yes, no and silence', list: [
            '**Yes** often means "I hear you", not "I agree".',
            '**No** is rarely said outright. Listen for "difficult", "we will study it" or a change of subject.',
            '**Silence** is for thinking, and it is a sign of respect.',
          ], listTitle: 'What they mean' },
        ] },
        { t: 'cols2', items: [
          { title: 'How they may misread other styles', list: [
            'Fast, pushy proposals as aggression',
            'Interruptions as rude',
            'Blunt criticism, especially in public, as humiliating',
            'Pressure for an instant answer as disrespect',
          ] },
          { title: 'How to work with them', list: [
            'Send material ahead so they can study it',
            'Leave pauses and let the silence work (Lesson 4)',
            'Offer options instead of one take-it-or-leave-it proposal',
            'Raise concerns one to one, never in front of the group',
            'Make "no" safe with no-oriented questions (Lesson 3)',
          ], listTitle: 'Translate' },
        ] },
        qc('qc-culture-styles', 'Your counterpart listens without interrupting, says little, and pauses for a long time after your offer. Which reading fits best?', [
          { t: 'They are unhappy with the offer and are using silence to push you lower.', fb: 'Possible, but it is only one reading. Lowering your offer now would answer a question nobody asked.' },
          { t: 'They have not understood the offer, so you should explain it again in detail.', fb: 'Filling the silence with more words often interrupts their thinking. Let the pause work.' },
          { t: 'They may simply be thinking it through, so wait and check before changing anything.', correct: true, fb: 'Right. In a listen-first style, silence is often careful thought. Hold the pause, as in Lesson 4.' },
        ]),
      ],
    },
    {
      id: 'l5-deadline', title: 'One request, three styles: the Friday deadline',
      blocks: [
        { t: 'p', text: 'Here is one everyday work situation, seen through all three styles. You lead a project and need a report from three colleagues in other teams. You ask each of them the same question: **"Can you have your part ready by Friday?"**' },
        { t: 'p', text: 'For all three of them, the honest answer is the same: Friday is not realistic, and next Wednesday is. Notice how differently that one answer sounds.' },
        { t: 'img', src: img('deadline-ask'), alt: 'Illustration: a project lead holding a folder asks "By Friday?" next to a calendar with Friday circled. Three colleagues answer: one says "No. Wed.", one throws both arms up with a heart and an exclamation mark, and one stays quiet with a thought bubble of dots.', ratio: '3/2', caption: 'Same question, same real answer, three very different replies.' },
        { t: 'person', img: img('deadline-linear'), ratio: '3/2', alt: 'Illustration: a colleague points at a calendar where Friday is crossed out and next Wednesday circled, beside a progress bar showing 60 per cent done', eyebrow: 'Linear-active (The Organiser)', name: 'Sam says it straight', text: 'Sam answers at once, gives the reasons and offers a partial solution. The no is about the work, not about you.', quote: 'No, Friday will not work. We are about 60 per cent done and testing takes two days. Next Wednesday is realistic. I can send you the first two sections on Friday if that helps.' },
        { t: 'person', img: img('deadline-multi'), ratio: '3/2', alt: 'Illustration: a lively colleague with both arms raised, speech bubbles saying "Of course!" and a heart, a buzzing phone and a calendar with a question mark on Friday', eyebrow: 'Multi-active (The Socialiser)', name: 'Charlie says yes with feeling', text: 'Charlie wants to help you and shows it. The yes is real enthusiasm, but it is not yet a plan. The actual answer tends to arrive later, often on Thursday.', quote: 'Friday! This week is crazy, you would not believe what happened with the client on Monday... But for you, of course, we will make it happen! Call me on Thursday and we will see where we are.' },
        { t: 'person', img: img('deadline-reactive'), ratio: '3/2', alt: 'Illustration: a seated colleague, hand at chin, says "A little difficult..." beside a calendar with Friday faintly circled and a sign reading "a long pause"', eyebrow: 'Reactive (The Harmoniser)', name: 'Morgan goes quiet', text: 'Morgan listens to the end, pauses for a long moment, and answers softly so that neither of you loses face. Then the conversation moves on to something else.', quote: 'Friday... I understand this is very important for you. We will do our best. It could be a little difficult.' },
        { t: 'h', text: 'What each reply really means, and how to respond' },
        { t: 'table', head: ['', 'Sam (The Organiser)', 'Charlie (The Socialiser)', 'Morgan (The Harmoniser)'], rows: [
          ['What you heard', 'A plain no, with a new date', 'A warm "of course"', 'A pause, then "a little difficult"'],
          ['What it really means', 'Not Friday. Wednesday, and Sam means it.', '"I want to help you." Not yet a commitment to Friday.', 'A polite no. Friday will not happen.'],
          ['The easy misreading', 'Sam is unhelpful or rude', 'Charlie has agreed to Friday', 'Morgan will try, so Friday is still likely'],
          ['Hold', 'Don\'t take the bluntness personally', 'Enjoy the warmth, but don\'t plan on it yet', 'Hold the pause; don\'t rush to fill it'],
          ['Inquire', '"What would make Wednesday safe?"', '"What will you have by Friday, and what needs until next week?"', 'One to one: "Would it be unrealistic to have it all by Friday?"'],
          ['Translate', 'Thank Sam for the clarity and confirm the dates in writing', 'Keep the energy, then pin down who sends what, by when', 'Offer options, such as two sections on Friday and the rest on Wednesday'],
        ], caption: 'The words were "no", "of course" and "difficult". The real answer was the same each time.' },
        { t: 'callout', tone: 'key', title: 'Same answer, three packages', text: 'If you had planned on the **words** alone, you would have expected two of the three parts on Friday and received none of them. The style changes the packaging of a yes or a no, not its content. That is why you test every yes with a specific question (Lesson 2) and make "no" safe to say (Lesson 3).' },
        qc('qc-culture-deadline', 'After the three replies, which plan for your project is safest?', [
          { t: 'Plan on Friday from Charlie and Morgan, and Wednesday from Sam only.', fb: 'That plans on the words. Charlie\'s "of course" and Morgan\'s "difficult" both still need testing.' },
          { t: 'Report Sam to their manager, because the other two were much more helpful.', fb: 'Sam was the only one who gave you a reliable date. Direct is not the same as unhelpful.' },
          { t: 'Test Charlie\'s and Morgan\'s replies with a specific question first.', correct: true, fb: 'Right. Sam\'s answer is already clear. The other two need a calm, specific question before any date goes into your plan.' },
        ]),
      ],
    },
    {
      id: 'l5-spot', title: 'Practice: spot the style',
      blocks: [
        { t: 'activity',
          id: 'a-spot-style',
          kind: 'classify',
          title: 'Spot the style',
          prompt: 'Nine behaviours you might notice in a negotiation. Sort each one into the style it points to. On a phone, tap a card and then tap a box.',
          buckets: [
            { id: 'linear', label: 'Linear-active (The Organiser)', hint: 'Task first', color: 'var(--navy-2)' },
            { id: 'multi', label: 'Multi-active (The Socialiser)', hint: 'People first', color: 'var(--orange)' },
            { id: 'reactive', label: 'Reactive (The Harmoniser)', hint: 'Listen first', color: 'var(--b-assertive)' },
          ],
          items: [
            { id: 's1', text: 'Asks you to send the agenda and the figures before the meeting', answer: 'linear', why: 'Preparation, structure and data first: task first.' },
            { id: 's2', text: 'Answers your phone call while you are mid-sentence, then carries on happily', answer: 'multi', why: 'Doing several things at once, with people before the schedule.' },
            { id: 's3', text: 'Listens to your whole pitch without a word, then asks one careful question', answer: 'reactive', why: 'Listen first, think, then respond.' },
            { id: 's4', text: 'Says "we will study it" and moves on to the next topic', answer: 'reactive', why: 'An indirect, face-saving way of signalling doubt.' },
            { id: 's5', text: 'Invites you to a long dinner before discussing any terms', answer: 'multi', why: 'Trust comes from the relationship before the business.' },
            { id: 's6', text: 'Tells you plainly that your price is too high and explains why', answer: 'linear', why: 'Direct, fact-based and about the issue, not the person.' },
            { id: 's7', text: 'Gets visibly upset about a clause, then laughs and suggests a fix', answer: 'multi', why: 'Feelings shown openly, and a no that is still open to movement.' },
            { id: 's8', text: 'Checks with senior colleagues and asks for time before replying', answer: 'reactive', why: 'Respect for seniority and harmony, and time to think before committing.' },
            { id: 's9', text: 'Wants the deal confirmed in writing, point by point', answer: 'linear', why: 'Rules, procedures and written agreements build their trust.' },
          ],
        },
        { t: 'callout', tone: 'tip', title: 'One behaviour is not a style', text: 'Real people mix all three. Look for two or three behaviours that point the same way, and then test your reading with a question before you adapt.' },
      ],
    },
    {
      id: 'l5-scales', title: 'Eight scales: how far apart are you?',
      blocks: [
        { t: 'p', text: 'Erin Meyer, a professor at INSEAD business school, breaks culture down further, into eight scales. Each scale runs between two ends. The useful question is not "where are they?" but **"how far apart are we, and on which scales?"** Scales 1, 2 and 7 shape how a yes, a no and a silence are meant.' },
        { t: 'cultureScales', items: [
          { n: 1, title: 'Communicating', left: ['Says it plainly', 'What is said is what is meant'], right: ['Reads between the lines', 'Meaning sits in the context'], watch: 'Whether "yes", "maybe" and "interesting" mean the same to both of you.' },
          { n: 2, title: 'Giving negative feedback', left: ['Straight', 'Criticism given directly, even in front of others'], right: ['Softened', 'Criticism private, wrapped in positives'], watch: 'How serious an objection really is.' },
          { n: 3, title: 'Persuading', left: ['Principle first', 'Start from the theory, then apply it'], right: ['Example first', 'Start from a real case, then explain'], watch: 'Whether to open with your reasoning or with a real case.' },
          { n: 4, title: 'Leading', left: ['Flat', 'The boss is one of the team'], right: ['Hierarchical', 'Status and titles matter'], watch: 'Who should be in the room, and who speaks first.' },
          { n: 5, title: 'Deciding', left: ['Group agreement', 'Slow to decide, quick to act'], right: ['The boss decides', 'Quick to decide, open to change later'], watch: 'Whether "we agreed" means the decision is final.' },
          { n: 6, title: 'Trusting', left: ['Through the work', 'Trust grows from reliable delivery'], right: ['Through the relationship', 'Trust grows from time together'], watch: 'Whether to go straight to business or invest in the relationship first.' },
          { n: 7, title: 'Disagreeing', left: ['Open debate', 'Disagreement is healthy and not personal'], right: ['Avoids confrontation', 'Open disagreement damages harmony'], watch: 'Whether a public "no" helps the talks or hurts them.' },
          { n: 8, title: 'Scheduling', left: ['Fixed time', 'Deadlines and agendas hold'], right: ['Flexible time', 'Plans adapt to people'], watch: 'What a deadline or a start time really commits them to.' },
        ] },
        { t: 'callout', tone: 'key', title: 'Relative, not absolute', text: 'Where you sit on a scale only matters compared with the other person. To a very direct colleague you may seem vague; to a very indirect one, the same words may sound blunt. So start by placing **yourself** on the scales that matter for this conversation.' },
        { t: 'research', added: true, title: 'Where the eight scales come from', text: 'Meyer built the scales from earlier cross-cultural research, such as Edward Hall\'s work on **high-context** and **low-context** communication and Geert Hofstede\'s studies of attitudes to hierarchy, together with interviews with international managers. The scales are a practical summary of that research, not a test with fixed scores.', cite: ['meyer2014', 'hall1976', 'hofstede2001'] },
      ],
    },
    {
      id: 'l5-hit', title: 'Bridging a style gap with H.I.T.',
      blocks: [
        { t: 'p', text: 'You don\'t need to become someone else. You need to stop a style gap from being mistaken for a problem with the deal. The H.I.T. Method gives you the route.' },
        { t: 'steps', items: [
          { title: 'Hold: don\'t take the style personally', list: ['Notice the reaction in you ("they are wasting my time", "that was rude") before you act on it.', 'Remind yourself it may be style, not intent. Your goals and your limits stay exactly where they were.'] },
          { title: 'Inquire: test whether it is style or substance', list: ['Ask a calm, specific question that checks your reading instead of reacting to it.', 'With an indirect counterpart, make "no" safe: a no-oriented question (Lesson 3) works across almost every style.'] },
          { title: 'Translate: deliver your point in a style that lands', list: ['Change the packaging, not the position: more context or less, relationship first or data first, softer or plainer.', 'This is Module 1\'s rule in a new setting: adjust tone, not values.'] },
        ] },
        { t: 'table', head: ['When you notice', 'Inquire with', 'Translate by'], rows: [
          ['A vague "we will look at it"', '"What would need to change for this to work for you?"', 'Offering two or three options, so they can choose without a blunt no'],
          ['A blunt no in front of others', '"Which part is the real problem for you?"', 'Answering that point with facts, without matching the heat or backing down'],
          ['A long silence after your offer', 'Nothing at first: hold the pause (Lesson 4)', 'Giving them time, and agreeing when you will hear back'],
          ['Small talk long before any business', '"How has this year been for your team?"', 'Investing in the relationship first, then bringing in the numbers'],
          ['"I need to check with my director"', '"What will matter most to your director?"', 'Giving them a short written summary they can take upstairs'],
        ] },
        { t: 'research', added: true, title: 'Two routes to the same information', text: 'Researchers comparing negotiators from **low-context** cultures (meaning said plainly) and **high-context** cultures (meaning carried by context) found that both groups shared what they needed, by different routes. Low-context negotiators tended to state their priorities directly. High-context negotiators tended to signal them indirectly, through the pattern of their offers and counter-offers. If someone will not tell you their priorities, watch what they move on and what they hold.', cite: ['adair2005'] },
        qc('qc-culture-hit', 'A supplier\'s manager says your new timeline "could be challenging" and moves on to another topic. What is the best H.I.T. response?', [
          { t: 'Ask what would need to change for the timeline to work for them.', correct: true, fb: 'Right. You hold your reaction, inquire without forcing a public no, and keep your timeline on the table.' },
          { t: 'Take it as agreement, because they did not actually say no.', fb: 'That turns a possible polite no into a counterfeit yes, and it usually surfaces as a missed deadline.' },
          { t: 'Insist on a clear yes or no by Friday, in front of the whole team.', fb: 'Forcing a direct no in public can cost them face. You may get a yes that isn\'t real.' },
        ]),
      ],
    },
    {
      id: 'l5-practice', title: 'Practice: style or substance?',
      blocks: [
        { t: 'activity',
          id: 'a-style-substance',
          kind: 'scenarios',
          title: 'Style or substance?',
          prompt: 'Four moments where a style gap could be mistaken for a problem with the deal. Each time, choose the response that holds, inquires and translates.',
          items: [
            {
              who: 'Robin, potential client', type: 'Relationship first', scene: 'Your first video call was meant to agree the price. Robin spends twenty minutes asking about your team and your plans, then says warmly: "Yes, yes, we will talk numbers next time."',
              options: [
                { t: '"I\'ve enjoyed this too. Shall we put Thursday in the diary to go through the numbers together?"', correct: true, fb: 'The relationship may be how Robin builds trust before money. You respect that and still pin down the next step.' },
                { t: '"I appreciate the chat, but I really need the price agreed today, or we cannot hold the start date."', fb: 'Pushing for the number now may look efficient to you and cold to Robin, and you learn nothing about what matters to them.' },
                { t: '"No problem at all. There is honestly no rush on our side, so whenever suits you is fine."', fb: 'Going at Robin\'s pace is fine, but giving up all timing is passive. Keep a clear next step.' },
              ],
            },
            {
              who: 'Jo, procurement lead', type: 'Blunt no', scene: 'In front of her team, Jo says: "No. This price is too high and the timeline is unrealistic. It is not good enough."',
              options: [
                { t: '"I\'m sorry. We\'ll go away, rework the whole thing and come back with a much cheaper version."', fb: 'Caving to a blunt no gives away value before you know which point really matters to her.' },
                { t: '"Thank you for being direct. Which matters more to you, the price or the timeline? Let\'s start there."', correct: true, fb: 'Jo may be blunt by style, not hostile. You take the no as information and inquire which issue drives it.' },
                { t: '"With respect, I think you\'ve misread it. The price is fair and the timeline is perfectly realistic."', fb: 'Matching her bluntness with a counter-attack turns a debate into a fight about who is right.' },
              ],
            },
            {
              who: 'Kim, supplier\'s account manager', type: 'Indirect no', scene: 'You ask Kim to cut delivery from eight weeks to five. Kim smiles: "We will certainly study it. It may be a little difficult." Then Kim moves to the next topic.',
              options: [
                { t: '"Great, thank you. I\'ll tell my team we\'re moving to five weeks from the next order onwards."', fb: '"We will study it" is not a yes. Treating it as one sets up a counterfeit yes and a missed deadline.' },
                { t: '"Kim, I need a straight answer here. Is it yes or no on five weeks? We can\'t plan around maybe."', fb: 'Demanding a direct no can force Kim to lose face. You may get a yes that isn\'t real.' },
                { t: '"It sounds like five weeks could be hard. Would it be unreasonable to ask what stands in the way?"', correct: true, fb: 'You label the possible no and ask a no-oriented question, so Kim can name the real obstacle safely.' },
              ],
            },
            {
              who: 'Charlie, department head', type: 'Silence, then the boss', scene: 'You make your final offer. Charlie says nothing for a long moment, then: "I will need to take this to my director."',
              options: [
                { t: '"Of course. And to make it easier, I could take another 5% off if that helps you decide today."', fb: 'You negotiated against yourself during a silence that may only have been thinking time.' },
                { t: '"Of course. What will matter most to your director, so I can send you a short summary for them?"', correct: true, fb: 'You hold the pause, inquire who decides and what matters to them, and translate your offer into something easy to take upstairs.' },
                { t: '"Honestly, this feels like a stalling tactic. I thought you were the one who could decide here."', fb: 'It might be a tactic (Module 7 covers that), but it may simply be how decisions are made there. Accusing first closes the door.' },
              ],
            },
          ],
        },
        { t: 'reflect', id: 'r-l5', prompt: 'Think of someone you negotiate or work with whose style differs from yours. On which two of the eight scales do you sit furthest apart? Write one question you will ask to test your reading, and one way you will adjust your delivery without changing your position.' },
      ],
    },
  ],
}
