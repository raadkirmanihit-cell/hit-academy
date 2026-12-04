// Module 3, Lesson 5: Yes, no and silence across cultures. Added beyond Raad's chapter (December 2026), from
// Richard Lewis's three communication styles and Erin Meyer's eight scales, written in H.I.T.'s own words.
// Copyright: ideas only, no copied charts, no country placements, no quotes from either book.
// Guard rails (Raad, 4 December 2026): ask, don't assume; describe behaviour, never nationality; never infer
// culture from a name. The scenario names are deliberately not tied to any culture.

const qc = (id, q, options) => ({ t: 'quickCheck', id, q, options })

export const cultureLesson = {
  id: 'l5', kind: 'lesson', title: '5 · Yes, no and silence across cultures',
  steps: [
    {
      id: 'l5-why', title: 'Why yes, no and silence get misread across cultures',
      blocks: [
        { t: 'lead', text: 'Everything in this module, the yes, the no and the pause, carries a different meaning in different cultures. A polite "we will look at it" can be a firm no. A long silence can be respect, not rejection.' },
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
        { t: 'p', text: 'The British cross-cultural trainer Richard Lewis grouped communication into three broad styles. Most people mix all three and lean towards one. Use them to **describe behaviour you can see**, not to put people in boxes.' },
        { t: 'cards', items: [
          { eyebrow: 'Task first', title: 'Linear-active', color: 'var(--navy-2)', text: 'Plans step by step, handles one thing at a time, and keeps to facts and agendas.', list: ['**Yes** usually means yes; **no** is said plainly', 'Silence feels awkward, so they tend to fill it', 'Keeps business and social time apart', 'May misread long stories and warmth as a lack of focus'] },
          { eyebrow: 'People first', title: 'Multi-active', color: 'var(--orange)', text: 'Lively, expressive and relationship-driven, comfortable juggling several topics at once.', list: ['**Yes** can be enthusiasm in the moment', '**No** may come as an emotional push back, not a final answer', 'Talks over silence; interruptions show interest', 'May misread a strict agenda as cold or distrustful'] },
          { eyebrow: 'Listen first', title: 'Reactive', color: 'var(--b-assertive)', text: 'Listens closely, rarely interrupts, and responds to your proposal rather than opening.', list: ['**Yes** often means "I hear you"', '**No** is rarely said; it hides in "difficult" or "we will study it"', 'Silence is for thinking, and it is polite', 'May misread fast, blunt pushing as disrespect'] },
        ] },
        { t: 'p', text: 'Lewis drew the three styles as the corners of a triangle and placed national cultures along its sides, as averages. We leave the country placements out on purpose: knowing a country\'s average tells you far less than watching the person in front of you.' },
        { t: 'research', added: true, title: 'How solid is the three-style model?', text: 'Lewis built the model from decades of language teaching, training and consulting across many countries, and it is widely used in business. It has had **far less independent testing** than research-based frameworks, so treat it as a practical shorthand for noticing differences, not a scientific measurement of anyone.', cite: ['lewis2006'] },
        qc('qc-culture-styles', 'Your counterpart listens without interrupting, says little, and pauses for a long time after your offer. Which reading fits best?', [
          { t: 'They are unhappy with the offer and are using silence to push you lower.', fb: 'Possible, but it is only one reading. Lowering your offer now would answer a question nobody asked.' },
          { t: 'They have not understood the offer, so you should explain it again in detail.', fb: 'Filling the silence with more words often interrupts their thinking. Let the pause work.' },
          { t: 'They may simply be thinking it through, so wait and check before changing anything.', correct: true, fb: 'Right. In a listen-first style, silence is often careful thought. Hold the pause, as in Lesson 4.' },
        ]),
      ],
    },
    {
      id: 'l5-scales', title: 'Eight scales: how far apart are you?',
      blocks: [
        { t: 'p', text: 'Erin Meyer, a professor at INSEAD business school, breaks culture down further, into eight scales. Each scale runs between two ends. The useful question is not "where are they?" but **"how far apart are we, and on which scales?"**' },
        { t: 'table', head: ['Scale', 'One end', 'Other end', 'In a negotiation, watch for'], rows: [
          ['1. Communicating', 'What is said is what is meant', 'Meaning sits in the context; read between the lines', 'Whether "yes", "maybe" and "interesting" mean the same to both of you'],
          ['2. Giving negative feedback', 'Criticism given straight, even in front of others', 'Criticism softened, private, wrapped in positives', 'How serious an objection really is'],
          ['3. Persuading', 'Start from the principle, then apply it', 'Start from the practical example, then explain', 'Whether to open with your reasoning or with a real case'],
          ['4. Leading', 'Flat: the boss is one of the team', 'Hierarchical: status and titles matter', 'Who should be in the room, and who speaks first'],
          ['5. Deciding', 'By group agreement: slow to decide, quick to act', 'The boss decides: quick to decide, open to change later', 'Whether "we agreed" means the decision is final'],
          ['6. Trusting', 'Trust grows from reliable work', 'Trust grows from time together and the relationship', 'Whether to go straight to business or invest in the relationship first'],
          ['7. Disagreeing', 'Open debate is healthy and not personal', 'Open disagreement damages harmony', 'Whether a public "no" helps the talks or hurts them'],
          ['8. Scheduling', 'Fixed deadlines and agendas', 'Flexible time; plans adapt to people', 'What a deadline or a start time really commits them to'],
        ], caption: 'The eight scales, described in our own words. Scales 1, 2 and 7 shape how a yes, a no and a silence are meant.' },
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
