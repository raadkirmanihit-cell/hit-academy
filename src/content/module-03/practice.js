// Extra practice for Module 3: quick checks, "your turn" scripts, say-it-out-loud and write-it practice,
// the interactive planner and the confidence check. Illustrative scenarios written for the course.
import { qc, scale, ta, tx, sel } from '../withPractice.js'

const Y = 'You'

const yourTurnYes = {
  t: 'yourTurn',
  id: 'yt-test-yes',
  title: 'Now you: turn a polite yes into a commitment',
  setup: 'You have just presented a pilot proposal to Marco, a procurement manager at a mid-sized client. He nods along and smiles. At each pause, choose what you would say, or write your own line.',
  cast: { Marco: { initials: 'MA', role: 'Procurement manager, client' } },
  you: Y,
  script: [
    ['Marco', 'Yes, yes, totally. This looks great. Let\'s definitely do something together.'],
    { pause: {
      prompt: 'His yes is quick, warm and vague. What do you say?',
      options: [
        { t: 'Fantastic! I\'ll tell my team we\'ve got the deal, and we\'ll start planning the pilot for next month straight away.', fb: 'You treat a possibly counterfeit yes as a commitment. If nothing happens, you have raised false expectations inside your own company.' },
        { t: 'Great to hear. Just so we\'re aligned, what would be the first step on your side to get the pilot started?', best: true, fb: 'You welcome the yes and test it with a specific, easy question. A real yes has an answer; a counterfeit one starts to wobble.' },
        { t: 'Are you sure? You don\'t sound convinced, to be honest. I\'d rather you told me now if you have doubts.', fb: 'You may be right, but challenging him directly puts him on the defensive. Test with specifics instead.' },
      ],
      expert: 'Great to hear. Just so we\'re aligned, what would be the first step on your side to get the pilot started?',
      why: 'A counterfeit yes is tested with specifics, not with confrontation. "What is the first step?" forces clarity without accusing anyone.',
    } },
    ['Marco', 'Well… I\'d need to run it past finance. And maybe legal. It\'s a busy quarter.'],
    { pause: {
      prompt: 'Hesitation has appeared. What do you do next?',
      options: [
        { t: 'Of course, no rush at all. Take the time you need, and just let me know when you\'re ready to go ahead.', fb: 'You let the hesitation go unexplored. The proposal will most likely sit in his inbox.' },
        { t: 'Finance always says that, honestly. Don\'t worry about it, they\'ll come round once they see the results of the pilot in a few weeks.', fb: 'Dismissing his concern does not make it disappear. It just stops him telling you about it.' },
        { t: 'It sounds like there may be a concern you\'d need to answer for finance. Would it be unreasonable to ask what they\'ll push back on?', best: true, fb: 'You label the hesitation and use a no-oriented question. It is safe for him to tell you the real objection.' },
      ],
      expert: 'It sounds like there may be a concern you\'d need to answer for finance. Would it be unreasonable to ask what they\'ll push back on?',
      why: 'Probe for hesitation: a label plus a question that invites "no" makes it easy for him to surface the hidden objection.',
    } },
    ['Marco', 'Honestly? They\'ll say the pilot cost isn\'t in this year\'s budget.'],
    { pause: {
      prompt: 'Now you know the real issue. How do you test the agreement?',
      options: [
        { t: 'What if we split the pilot, so the first phase falls in this year\'s budget? Could we take thirty minutes with your finance lead on Thursday to check that?', best: true, fb: 'You answer the real objection and ask for a small, immediate action: a meeting with a date and a person. If he agrees, the yes is becoming real.' },
        { t: 'Then let\'s just sign now and sort out the budget later. I\'m sure finance will find the money once they see the pilot is under way and the first results come in.', fb: 'Pushing for a signature when you know the budget is missing invites another counterfeit yes.' },
        { t: 'Okay, I understand. If the budget isn\'t there this year, maybe next year then. I\'ll check in with you again in January.', fb: 'You give up at the moment the real conversation started.' },
      ],
      expert: 'What if we split the pilot so the first phase falls in this year\'s budget? Could we take thirty minutes with your finance lead on Thursday to check whether that works?',
      why: 'Test the agreement with a small, specific action. Willingness to act now is the clearest signal of a commitment yes.',
    } },
    ['Marco', 'Thursday at two. I\'ll bring Sandra from finance.'],
  ],
  note: 'The first yes was polite and empty. Three questions later you have a real next step, a date and the person who decides.',
}

const yourTurnNo = {
  t: 'yourTurn',
  id: 'yt-handle-no',
  title: 'Now you: handle the "no" without defending',
  setup: 'You manage a team and have asked Elena, the head of another department, to lend you two of her analysts for six weeks. She has just replied. Use open questions, validation and a positive reframe.',
  cast: { Elena: { initials: 'EL', role: 'Head of Finance Operations' } },
  you: Y,
  script: [
    ['Elena', 'No. I can\'t give you two people for six weeks. That\'s not happening.'],
    { pause: {
      prompt: 'A firm no. What is your first move?',
      options: [
        { t: 'Okay. What would be the main problem for your team if they were away for six weeks?', best: true, fb: 'An open question that treats the no as information. You find out what is behind it.' },
        { t: 'But this project is a company priority. The leadership team signed it off last month, so it has to happen.', fb: 'You defend and escalate. She hears pressure, not interest, and digs in.' },
        { t: 'What if it\'s just one person from your team, and only for part of the six weeks?', fb: 'You sweeten the offer before you know what the problem is. You may be giving away something that wasn\'t the issue.' },
      ],
      expert: 'Okay. What would be the main problem for your team if they were away for six weeks?',
      why: 'Your first job after a no is to understand, not to defend, withdraw or sweeten the offer.',
    } },
    ['Elena', 'Quarter-end close. If I lose two analysts in March, we miss the reporting deadline and I\'m the one explaining it.'],
    { pause: {
      prompt: 'Now you know the concern. What do you say?',
      options: [
        { t: 'I\'m sure your team can cope for a few weeks. Everyone is busy at quarter-end, and they always manage somehow in the end.', fb: 'You dismiss the concern she has just shared. She will stop sharing.' },
        { t: 'Quarter-end isn\'t really my problem, though. We have deadlines too, and this project was agreed months ago.', fb: 'True, but it tells her you don\'t care about her problem, so why should she care about yours?' },
        { t: 'That makes sense. It sounds like you\'re worried about being exposed at quarter-end if your team is stretched.', best: true, fb: 'Validation followed by a label. She feels understood, which lowers her guard.' },
      ],
      expert: 'That makes sense. It sounds like you\'re worried about being exposed at quarter-end if your team is stretched.',
      why: 'Validation and strategic empathy (Module 2) come before any solution. People move when they feel understood.',
    } },
    ['Elena', 'Exactly. March is the worst possible month.'],
    { pause: {
      prompt: 'Reframe the no positively and move forward.',
      options: [
        { t: 'It sounds like we\'re getting closer to what matters to you. If the timing worked around your close, say from mid-April, would that be out of the question?', best: true, fb: 'A positive reframe plus a no-oriented question. You show progress and make it safe for her to say what would work.' },
        { t: 'So you\'re saying no to the whole thing, then. That\'s a real pity, after all the work both our teams have put into the plan over the last few months.', fb: 'You turn a specific objection into a total rejection. She only said no to March.' },
        { t: 'Then I\'ll take it to the leadership team and let them decide. They signed off the project, so it should be their call, not ours.', fb: 'Escalating now damages the relationship when a solution is within reach.' },
      ],
      expert: 'It sounds like we\'re getting closer to what matters to you. If the timing worked around your close, say from the second week of April, would that be out of the question?',
      why: 'The no was about March, not about you. Reframing turns it into a design brief for the next proposal.',
    } },
    ['Elena', 'April I could do. And one of them could start part-time at the end of March.'],
  ],
  note: 'Her no was the start of the conversation, not the end. It told you exactly what the deal needed.',
}

const sayAskForNo = {
  t: 'sayItAloud',
  id: 'say-ask-no',
  title: 'Say it out loud: invite a "no"',
  situation: 'You want your manager to approve a two-day external course for you. She is busy and protective of the training budget. You catch her after a team meeting.',
  task: 'Say your request out loud as a no-oriented question. Keep it relaxed and leave her a genuine choice. One or two sentences.',
  criteria: [
    'Frame the question so that "no" is the safe, easy answer.',
    'Use disarming language ("Would it be ridiculous…?", "Is it out of the question…?").',
    'Leave a genuine choice: no trap, no guilt.',
    'Pause after the question and let her answer.',
  ],
  modelLine: 'Have I caught you at a bad time? … Would it be out of the question for me to take two days in May for the negotiation course I mentioned? I\'ve drafted how the team would be covered.',
  modelNote: 'Notice the pause after the first question, and how covering her likely worry (the team) makes the no-question easy to answer honestly.',
}

const writeNoQuestions = {
  t: 'writeIt',
  id: 'wi-no-questions',
  title: 'Write your own no-oriented questions',
  intro: 'Three new situations. For each one, write the question you would ask so that "no" is the safe answer. Then check your line and compare it with one strong version.',
  items: [
    {
      situation: 'You need a busy colleague in another team to review your report by Thursday. They have already said their week is full.',
      task: 'Write the question you would ask.',
      criteria: ['"No" is the easy, safe answer.', 'It leaves a genuine choice: no guilt, no trap.', 'It uses disarming language ("Would it be…?", "Is it out of the question…?").', 'It is specific about what you are asking for.'],
      model: 'Would it be unreasonable to ask for twenty minutes on the report before Thursday, or is this week just impossible?',
      why: 'Saying "no, it\'s not unreasonable" feels like a small, safe step, and naming "impossible" shows you respect their week.',
    },
    {
      situation: 'A client went quiet after your proposal two weeks ago. You want to know where they stand without sounding pushy.',
      task: 'Write the short message or question you would send.',
      criteria: ['"No" is the easy, safe answer.', 'It gives them a sense of control.', 'It invites an honest answer, not a polite yes.', 'It contains no pressure or blame.'],
      model: 'Have you given up on this project for now?',
      why: 'It is easy to answer and often gets a reply, because "no, not at all" lets them restart the conversation without losing face.',
    },
    {
      situation: 'In a team meeting, you want to check whether anyone disagrees with the plan before you finalise it.',
      task: 'Write the question you would ask the room.',
      criteria: ['It makes disagreement feel safe.', 'It avoids "Does everyone agree?"', 'It invites real concerns, not a counterfeit yes.', 'It sounds collaborative, not defensive.'],
      model: 'Is there anything in this plan that would be a problem for your part of the work?',
      why: '"Does everyone agree?" invites automatic yeses. Asking about problems makes it safe to raise the real objections now, not later.',
    },
  ],
}

export const inserts = {
  'l1-counterfeit': [qc('qc3-counterfeit', 'Why does the module tell you to test a yes with specific questions, rather than judge it from body language?', [
    { t: 'Because body language never tells you anything useful about what someone means.', fb: 'Mismatched signals are worth noticing. They just aren\'t proof.' },
    { t: 'Because people spot lies only about half the time, so a specific question is more reliable than reading a face.', correct: true, fb: 'Right. Research puts lie detection at about 54%, barely better than chance. Questions about the next step reveal far more.' },
    { t: 'Because asking questions makes you look more confident and in control, which puts pressure on the other side to commit.', fb: 'It may, but the main reason is reliability: specifics expose an empty yes.' },
  ])],
  'l1-confirmation': [qc('qc3-confirmation', 'Your manager says, "Yes, I\'ve read your proposal." What has she committed to?', [
    { t: 'Nothing yet: she has confirmed a fact, which is a good bridge to ask what she thinks of it.', correct: true, fb: 'Right. A confirmation yes acknowledges, it doesn\'t decide. Use it to open the next question.' },
    { t: 'Approving the proposal as it stands.', fb: 'Reading is not approving. Treating it as approval could embarrass you later.' },
    { t: 'Funding it this quarter.', fb: 'Nothing in her words points to a decision or a budget.' },
  ])],
  'l1-commitment': [qc('qc3-commitment', 'A client says, "Absolutely. Send the contract." What is your job now?', [
    { t: 'Confirm and support execution: send the paperwork and agree the next steps.', correct: true, fb: 'Right. At this stage you reinforce the yes and make acting on it easy.' },
    { t: 'Keep probing for doubts, until you are completely sure that the yes is real.', fb: 'Over-testing a real commitment can create the doubts you were looking for.' },
    { t: 'Ask for a slightly better deal while they are positive.', fb: 'Re-opening terms after a real yes damages trust.' },
  ])],
  'l2-ensure': [yourTurnYes],
  'l3-reframe': [qc('qc3-reframe', 'Which of these no-oriented questions is a trap rather than a genuine invitation?', [
    { t: '"Would it be a bad idea to meet on Friday?"', fb: 'A genuine choice: either answer is easy to give.' },
    { t: '"Don\'t you want your team to succeed?"', correct: true, fb: 'Right. It is phrased for a no, but nobody can say no without looking bad. People feel the pressure.' },
    { t: '"Is it out of the question to start in May?"', fb: 'A genuine choice, with disarming language that makes no feel safe.' },
  ])],
  'l3-practice': [sayAskForNo, writeNoQuestions],
  'l3-handling': [
    qc('qc3-handling', 'You hear "no" to your proposal. What should you do first?', [
      { t: 'Explain your proposal again, more clearly and with better examples.', fb: 'That is defending. You still don\'t know why they said no.' },
      { t: 'Offer a discount straight away.', fb: 'Sweetening the deal before you understand the no gives away value.' },
      { t: 'Ask an open-ended question to understand the concern behind it.', correct: true, fb: 'Right. "What are your main concerns?" turns the no into information.' },
    ]),
    yourTurnNo,
  ],
  'l4-silence': [qc('qc3-silence', 'You ask a client a thoughtful question, and they go quiet for several seconds. What is the best reading?', [
    { t: 'They didn\'t understand: rephrase the question straight away.', fb: 'Rephrasing too early interrupts their thinking and often gets a shallower answer.' },
    { t: 'They are thinking: hold the silence and let them answer.', correct: true, fb: 'Right. The pause after a question is where the deeper answers come from.' },
    { t: 'They are offended: apologise.', fb: 'Silence after a question usually means thought, not offence.' },
  ])],
  'l4-pauses': [qc('qc3-pauses', 'A colleague says, "The deadline is just… unrealistic." Which pause helps most here?', [
    { t: 'Pause after you speak, to let your point land.', fb: 'Useful when you\'ve said something important, but here they have the information you need.' },
    { t: 'Pause to encourage elaboration, with a mirror: "Unrealistic?" and then silence.', correct: true, fb: 'Right. The mirror plus silence invites them to explain what is behind "unrealistic".' },
    { t: 'No pause: reply straight away with all the reasons why the deadline is actually fine.', fb: 'Arguing first means you never find out what makes it unrealistic for them.' },
  ])],
}

export const confidence = {
  id: 'conf-m3',
  items: [
    { id: 'c1', text: 'Telling a counterfeit yes from a real commitment' },
    { id: 'c2', text: 'Turning agreement into a specific next step' },
    { id: 'c3', text: 'Asking no-oriented questions that make honesty safe' },
    { id: 'c4', text: 'Responding to a "no" without defending or giving in' },
    { id: 'c5', text: 'Holding a silence or pause on purpose' },
  ],
}

export const planner = {
  id: 'planner-m3',
  title: 'Your yes, no and pause planner',
  intro: 'The module worksheet as an interactive planner. Fill it in for a real conversation you are preparing for: it takes 15–20 minutes. Answer the parts that help and skip the rest. Everything saves to your account as you type.',
  sections: [
    { id: 'p0', title: 'The conversation', fields: [
      tx('what', 'The conversation I\'m preparing for', 'e.g. Following up with a client who said yes to a pilot but hasn\'t signed'),
      tx('when', 'When it happens', 'e.g. Thursday 14:00, at their office'),
      tx('who', 'Who I\'ll be talking to', 'Name and role'),
    ] },
    { id: 'p1', title: 'Yes audit', hint: 'Look back at the yeses you already have. Which ones are real?', fields: [
      ta('yeses', 'The yeses I have received so far (one per line)', 'e.g. "Yes, let\'s do something together" (Marco, last week)'),
      sel('type', 'The most important one is most likely a…', ['Counterfeit yes', 'Confirmation yes', 'Commitment yes', 'Not sure yet']),
      ta('signals', 'The signals that tell me so', 'Tone, timing, follow-up, past behaviour', 2),
    ] },
    { id: 'p2', title: 'Commitment questions', hint: 'Prepare the three steps to a real yes.', fields: [
      ta('follow', 'Follow-up question', '"What specific actions are we agreeing to take?"', 2),
      ta('probe', 'Probe for hesitation', '"You seem unsure. Can we address any concerns?"', 2),
      ta('test', 'Small, immediate action that tests the agreement', '"Could you send a letter of intent by Friday?"', 2),
    ] },
    { id: 'p3', title: 'No-oriented question builder', hint: 'Rewrite your key requests so that "no" is the safe answer.', fields: [
      ta('yesq', 'The yes-questions I usually ask (one per line)', '"Does that make sense?"'),
      ta('noq', 'My no-oriented versions (one per line)', '"Is there anything here that doesn\'t work for you?"'),
      ta('trap', 'Check: does each one leave a genuine choice? Anything to fix?', '', 2),
    ] },
    { id: 'p4', title: 'Handling "no" script', hint: 'Prepare for the no you are most likely to hear.', fields: [
      ta('likely', 'The no I expect', 'e.g. "We can\'t do that this year."', 2),
      ta('open', 'My open-ended question', '"What would make this acceptable?"', 2),
      ta('validate', 'My validation and label', '"It makes sense that you\'d be cautious. It sounds like…"', 2),
      ta('reframe', 'My positive reframe', '"It sounds like we\'re getting closer to what matters to you…"', 2),
    ] },
    { id: 'p5', title: 'Pause plan and after-action review', hint: 'Choose your pauses before, then review after.', fields: [
      sel('pause', 'The pause I will practise deliberately', ['Before I speak', 'After I speak', 'After asking a question', 'To encourage elaboration', 'While listening', 'To shift tone or energy']),
      ta('moment', 'The moment I will use it', 'e.g. Right after I state the price', 2),
      ta('happened', 'After: what happened, in two sentences', '', 2),
      scale('r1', 'I tested the yes instead of assuming it.'),
      scale('r2', 'I invited a no and explored it calmly.'),
      scale('r3', 'I held at least one silence on purpose.'),
      ta('change', 'What I\'ll change next time', '', 2),
    ] },
  ],
}
