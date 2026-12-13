// Company edition overlay for Module 1 (see apply.js).
// The pay rise conversation becomes a moved launch date: same people (Alex and Riley), same lessons.
// Audio: acted AI voices (OpenAI gpt-4o-mini-tts, American: Alex = cedar, Riley = marin, tone directed per
// behaviour), made from the lines below by scripts/voice/deadline-clips-openai.py. Files: public/audio/m1/deadline-*.mp4.
// If the lines change, regenerate the clips so they still match the text.
const AUDIO = true
const A = 'Alex', R = 'Riley'
const audio = (k) => (AUDIO ? { audio: `audio/m1/deadline-${k}.mp4` } : { audio: undefined })

export const deadline = {
  aggressive: {
    label: 'Aggressive', color: 'var(--b-aggressive)', ...audio('aggressive'),
    gauge: { outcome: 55, relationship: 15 },
    lines: [
      [A, 'Riley, quick one. Leadership wants the launch three weeks earlier, so we\'re moving it forward. Same team, same scope.'],
      [R, 'Three weeks? That\'s ridiculous. We\'re already stretched to breaking point, and now you want us to do the impossible.', 'Opens by rejecting, before any discussion.'],
      [A, 'I know it\'s tight, but this came from above. Everyone has to pull their weight.'],
      [R, 'We are pulling our weight. My team has worked late for a month, we still have three open defects, and testing alone takes two weeks. If you want it earlier, give me two more people or cut the scope. Those are your options.', 'Good evidence, delivered as an ultimatum.'],
      [A, 'Riley, I don\'t appreciate being told what my options are.'],
      [R, 'I\'m just being realistic. I\'m not putting my name on a launch that breaks on day one. If leadership wants it early, they can explain the bugs to the customers.'],
      [A, 'I\'ll raise it with leadership, but I can\'t defend you with that attitude.', 'The tone has become the topic, not the deadline.'],
      [R, 'Then you\'d better raise it soon. My team won\'t keep working weekends for this.'],
    ],
    note: 'Riley may get some relief through pressure, but Alex is now defensive and less willing to argue the team\'s case upwards.',
  },
  passive: {
    label: 'Passive', color: 'var(--b-passive)', ...audio('passive'),
    gauge: { outcome: 10, relationship: 70 },
    lines: [
      [A, 'Riley, a quick heads-up. Leadership wants the launch three weeks earlier. Same team, same scope. Can you make that work?'],
      [R, 'Oh. Okay. Yes, I\'m sure we can manage.'],
      [A, 'Great. I knew you\'d pull it off.'],
      [R, 'It\'s just that the team\'s already quite stretched, and testing usually takes a while. But maybe I\'m worrying too much.', 'Raises the risk, then withdraws it in the same breath.'],
      [A, 'If there\'s a real problem, tell me now. I\'d rather know.', 'Alex opens the door…'],
      [R, 'No, no, it\'s fine. I don\'t want to cause any trouble. We\'ll find a way.', '…and Riley closes it.'],
      [A, 'Perfect. Let\'s check in next week.'],
      [R, 'Sounds good. Thanks.'],
    ],
    note: 'The conversation stays pleasant, but Riley has signed the team up for late nights and a risky launch, and leaves with an unspoken grievance.',
  },
  manipulative: {
    label: 'Manipulative', color: 'var(--b-manipulative)', ...audio('manipulative'),
    gauge: { outcome: 40, relationship: 25 },
    lines: [
      [A, 'Riley, thanks for making time. Leadership wants the launch three weeks earlier. Same team, same scope.'],
      [R, 'Oh, of course, Alex. Whatever leadership needs. I\'d never want to make things difficult for you.', 'Says "of course" while signalling it is not.'],
      [A, 'I appreciate that. I knew I could count on you.'],
      [R, 'Absolutely. I mean, sure, my team has basically given up its evenings this month, and we always seem to be the ones asked to absorb this kind of thing, but I don\'t expect that to count for anything.', 'A complaint disguised as loyalty.'],
      [A, 'That\'s not quite fair, Riley. Other teams have deadlines too.'],
      [R, 'Oh, I know, I know. It\'s just that Sam from the data team mentioned they\'d love to have me on their new project. Much calmer hours. But don\'t worry, I said no. I\'m loyal to this team.', 'Leverage revealed indirectly, wrapped in loyalty.'],
      [A, 'Sam asked you to move?'],
      [R, 'It doesn\'t matter. I\'m here. And if anything goes wrong with the launch, at least everyone will know we tried. Please don\'t feel bad about it.'],
      [A, 'I see. Maybe I need to look at this again.'],
      [R, 'No rush. I trust you\'ll do what\'s best for the company, and for the people who quietly go the extra mile.', 'Guilt as a closing move.'],
    ],
    note: 'Alex may push back on the date, but now wonders what else Riley isn\'t saying directly.',
  },
  assertive: {
    label: 'Assertive', color: 'var(--b-assertive)', ...audio('assertive'),
    gauge: { outcome: 75, relationship: 85 },
    lines: [
      [A, 'Riley, your work on this launch has been excellent. Leadership now wants it three weeks earlier, so I need it ready by the end of next month.'],
      [R, 'Thanks, Alex, I appreciate that. I want this launch to land well too. Before I commit to a new date, can I show you where we are?', 'Acknowledges, then asks to look at the facts before agreeing.'],
      [A, 'Go ahead, but leadership is pretty set on the date.'],
      [R, 'Understood. The team of four is at full capacity, we have three open defects, and testing takes two weeks. Can you help me understand what\'s driving the new date?', 'Evidence, then a calibrated question.'],
      [A, 'A key client presentation. They want to demo the new features.'],
      [R, 'That helps. Then here\'s one option: we release the three features the client will see by the new date, and the rest follows on the original date. If all of it must go early, I\'d need one contractor for six weeks.', 'Two concrete options that meet the real need.'],
      [A, 'The smaller first release could work. I\'d need to check with leadership.'],
      [R, 'Great. I\'ll send you a one-page plan for both options by tomorrow, so you have something concrete to take to them.', 'Makes it easy for Alex to advocate.'],
      [A, 'That\'s perfect. Thanks for handling this so professionally.'],
    ],
    note: 'Alex becomes Riley\'s advocate. Both the outcome and the relationship move forward.',
  },
}

export const deadlineRolePlay = {
  id: 'a-roleplay-deadline', // its own id: saved paths from the salary version do not fit these nodes
  kind: 'branching',
  title: 'Role-play: the deadline squeeze',
  intro: 'You are Riley. You lead a team of four on the product launch. The team is already booked at full capacity, three defects are still open, and testing needs two weeks. Leadership has just told your manager, Alex, to bring the launch forward by three weeks. Alex is busy, under pressure and will not make this easy. Watch the two meters: the outcome you secure and the relationship you keep.',
  img: 'img/m1/sit-assertive.webp',
  counterpart: { name: 'Alex', initials: 'AL', role: 'Your manager' },
  start: { outcome: 25, relationship: 60 },
  nodes: {
    start: {
      say: '(Glancing at the clock) Riley, I\'ve only got about ten minutes, so let\'s keep this quick. Leadership wants the launch three weeks earlier. I\'ve already said we can do it, so I need you to make it work with the team you have. All good?',
      choices: [
        { t: '"Three weeks earlier? You said yes without even asking me? Honestly, that\'s reckless. My team has worked late all month, and now we\'re expected to work miracles on top of it?"', tag: 'Aggressive', d: [0, -20], next: 'bristle', fb: 'Your frustration is understandable, but Alex now has to defend themselves instead of looking at the plan.' },
        { t: '"Oh. Yes, of course. I understand, leadership has its reasons. Thanks for letting me know so quickly, I really do appreciate that. I\'ll tell the team tonight and we\'ll find a way."', tag: 'Passive', d: [-15, 5], next: 'endPassive', fb: 'The rush and the "I\'ve already said yes" framing closed the conversation before you opened it.' },
        { t: '"Sure, I suppose… although the data team keeps asking me to join their project. Calmer deadlines over there. I\'m just saying, other managers seem to plan things differently."', tag: 'Manipulative', d: [5, -15], next: 'suspicious', fb: 'A veiled threat. Alex now wonders whether you are bluffing, and whether they can trust you.' },
        { t: '"Thanks for telling me straight away. I want this launch to land well too. I see the risks a bit differently, though. Can we look at the plan now, or book thirty minutes today?"', tag: 'Assertive', d: [10, 10], next: 'wall', fb: 'You acknowledged Alex\'s position, signalled a different view without attacking, and refused to be rushed.' },
      ],
    },
    wall: {
      say: '(Sighs and sits back) Fine, let\'s do it now. But I\'ll be straight with you: the date is set. Leadership decided it, not me. My hands are tied.',
      choices: [
        { t: '"Okay. If leadership has decided and your hands are tied, there\'s not much point in pushing it, is there? We\'ll work the weekends and just hope the testing holds up somehow."', tag: 'Passive', d: [-15, 0], next: 'endPassive', fb: '"My hands are tied" is often a first position, not a final answer. You accepted it without testing it.' },
        { t: '"I get it, I really do. I suppose I\'ll just have to think about whether this team is still the right place for me long term, if this is how planning works here. It\'s not a threat, just honesty."', tag: 'Manipulative', d: [0, -15], next: 'suspicious', fb: 'Guilt plus a hidden threat. It puts Alex on guard instead of on your side.' },
        { t: '"It sounds like you\'re under pressure from above too, and I don\'t want to put you in a bad spot. Help me understand: is it the date itself that\'s fixed, or what has to be ready on it?"', tag: 'Assertive', d: [10, 10], next: 'probe', fb: 'You named Alex\'s pressure, then asked a question that separates what is truly fixed from what is not. That moves the talk from "no" to "what exactly".' },
        { t: '"Then untie them. That\'s literally your job as my manager. If you can\'t push back on leadership for your own team, what exactly are you doing in all those planning meetings?"', tag: 'Aggressive', d: [0, -20], next: 'bristle', fb: 'Blaming Alex turns a possible ally into a defender of the decision.' },
      ],
    },
    bristle: {
      say: '(Arms crossed) Reckless? Riley, I\'m the one who has to answer to leadership. I don\'t appreciate that tone.',
      choices: [
        { t: '"You\'re right, that came out wrong, and I know you\'re under pressure too. Let me reset: I\'m not questioning your judgement. I\'m asking us to look at what\'s realistic. Can I show you?"', tag: 'Assertive', d: [5, 20], next: 'probe', fb: 'Owning the tone without dropping the request repairs the relationship and brings the talk back to substance.' },
        { t: '"With respect, you\'re answering to leadership because you agreed a date without checking with the people doing the work. I\'m not going to pretend three weeks is a small ask."', tag: 'Aggressive', d: [-5, -25], next: 'endBreakdown', fb: 'Escalation. This is now about pride and blame, not the plan.' },
        { t: '"Sorry. You\'re right, that was out of line, and I know you\'re under pressure. Forget I said anything. We\'ll make the new date work, and I\'m grateful you told me so early."', tag: 'Passive', d: [-15, 5], next: 'endPassive', fb: 'You apologised for the tone and abandoned the request with it. Adjust the tone, keep the goal.' },
      ],
    },
    suspicious: {
      say: '(Face tightens) If you want to move to the data team, Riley, just say so. I don\'t like being played. Are you staying on this launch or not?',
      choices: [
        { t: '"Maybe. It really depends on what you do about this date. I\'m not saying I\'m leaving the team, but I\'m not saying I\'m staying either."', tag: 'Aggressive', d: [0, -25], next: 'endBreakdown', fb: 'An ultimatum on top of a hint. Alex now feels cornered.' },
        { t: '"No, I\'m not trying to play you, and that hint wasn\'t fair. I want to stay and deliver this launch. I\'d like a plan that can work. Can I walk you through it?"', tag: 'Assertive', d: [5, 15], next: 'probe', fb: 'Switching to transparency rebuilds trust. Clear intent beats hidden leverage.' },
        { t: '"I\'m just saying I have options, that\'s all. I\'d rather not go into details. You know what I bring, so you decide how much this team matters, and I\'ll decide what to do."', tag: 'Manipulative', d: [0, -15], next: 'endManipulative', fb: 'Staying vague keeps Alex guessing, and guessing erodes trust.' },
      ],
    },
    probe: {
      say: 'Go on, then. But I\'ll warn you: "the team is stretched" is what everyone says. What are your numbers?',
      choices: [
        { t: '"Just a feeling, mostly. Everyone seems tired, people have mentioned they\'re working late, and a few of them have said it feels like too much. It\'s fairly obvious, really, if you walk past our desks."', tag: 'Passive', d: [-10, 0], next: 'weak', fb: 'Vague evidence is easy to dismiss. Alex cannot take "people seem tired" to leadership.' },
        { t: '"Everyone knows this company overloads its people, Alex. Don\'t pretend otherwise. People burn out every year, and I\'m tired of my team being the one that always absorbs the extra work."', tag: 'Aggressive', d: [-5, -15], next: 'cold', fb: 'A sweeping accusation. Alex now defends the company instead of weighing your case.' },
        { t: '"Three facts: the four of us are booked at full capacity until the original date, three defects are still open, and testing takes two weeks. Three weeks earlier means cutting testing or cutting scope."', tag: 'Assertive', d: [15, 5], next: 'doubt', fb: 'Specific, checkable facts and a clear consequence. You gave Alex something to take upwards.' },
      ],
    },
    weak: {
      say: 'I can\'t take "people seem tired" to leadership, Riley. Without something concrete, the new date stands.',
      choices: [
        { t: '"Okay, I understand. I don\'t want to make this harder for you, and I know leadership needs hard numbers. Let\'s go with the new date, and I\'ll track the hours better next time."', tag: 'Passive', d: [-10, 0], next: 'endPassive', fb: 'You had strong evidence and did not use it.' },
        { t: '"Fair point. Let me be concrete: the four of us are fully booked until the original date, three defects are open, and testing takes two weeks. Three weeks earlier means cutting testing or scope."', tag: 'Assertive', d: [10, 5], next: 'doubt', fb: 'Good recovery. Accepting the challenge and answering it with facts restores your credibility.' },
      ],
    },
    doubt: {
      say: 'The team\'s done well, I\'ll give you that. But let\'s not forget the last release slipped by a week, and leadership noticed. That\'s part of why they want a buffer now.',
      choices: [
        { t: '"Funny, nobody mentioned the last slip when they were all praising the team at the town hall last month. It seems it only matters now that I\'m finally asking for something."', tag: 'Manipulative', d: [-5, -15], next: 'cold', fb: 'Sarcasm dodges the point and implies bad faith.' },
        { t: '"That\'s fair. The last release slipped, and I own my part in it. We changed how we test because of it, which is exactly why I don\'t want to cut testing now. Full scope three weeks earlier still isn\'t realistic."', tag: 'Assertive', d: [15, 10], next: 'options', fb: 'You acknowledged the weakness, showed what you learned, and held your position. That is credibility under pressure.' },
        { t: '"That wasn\'t my fault, though. The client kept changing the brief, and half the team was off sick that month. If anything, it\'s impressive we only slipped a week. Honestly, I\'d rather we focused on this launch."', tag: 'Aggressive', d: [-5, -10], next: 'cold', fb: 'Defensiveness makes the slip the topic and your case the footnote.' },
        { t: '"True, the last release did slip, and leadership did notice it. Maybe I\'m being too cautious after all. Let\'s go with the new date, and I\'ll try to make this release a cleaner one."', tag: 'Passive', d: [-15, 0], next: 'endSoft', fb: 'One counterpoint and you discounted your whole case.' },
      ],
    },
    cold: {
      say: '(Closing the laptop) Look, I\'m not here to argue. The date is the date. Let\'s just get on with it.',
      choices: [
        { t: '"I don\'t want to argue either, and I\'m sorry I got defensive. The risk is real, though. Could we agree what has to be ready on the new date, and look at the rest together tomorrow?"', tag: 'Assertive', d: [10, 15], next: 'options', fb: 'You de-escalated, owned your part and still asked for a concrete step.' },
        { t: '"No, sorry. I\'ve given you the facts, and I won\'t sign off on something I know will break. I want a decision on scope today, before we leave this room, or I\'ll take it to leadership myself."', tag: 'Aggressive', d: [-5, -15], next: 'endHard', fb: 'Demanding an answer from someone who has just shut down rarely gets a yes.' },
        { t: '"Okay, if that\'s where we are, we\'ll get on with it. I don\'t want to argue about it either, and I can see you\'ve had enough of this conversation. I\'ll tell the team tonight."', tag: 'Passive', d: [-10, 0], next: 'endPassive', fb: 'You let the frustration end the conversation.' },
      ],
    },
    options: {
      say: '(Leans back, quieter) Okay. You\'ve made a better case than most. The real reason is a client demo on the new date, and I can\'t move that. What I could do is find you some help along the way, and we\'ll see. Is that alright?',
      choices: [
        { t: '"I appreciate that, and I\'d like to make it concrete. Could we release the features the client will see on the new date, and the rest on the original date? If all of it must go early, I\'d need one contractor, agreed this week."', tag: 'Assertive', d: [20, 10], next: 'endAssertive', fb: 'You used what you learned (the client demo) to offer a smaller first release, a fallback and a deadline, without pushing Alex into a corner.' },
        { t: '"Sure, some help along the way sounds fine. Thanks for hearing me out, Alex. I know it hasn\'t been an easy conversation for either of us, and I\'m glad you see the risks. We\'ll see how it goes."', tag: 'Passive', d: [-15, 5], next: 'endSoft', fb: '"Help along the way, we\'ll see" is a vague promise with no scope change and no date. You built the case, then let it dissolve.' },
        { t: '"Help along the way? With respect, that sounds like a brush-off. I\'ve shown you the capacity, the defects and the testing time. Either we cut the scope today, or I escalate this myself."', tag: 'Aggressive', d: [-5, -20], next: 'endHard', fb: 'An ultimatum at the finish line turns your advocate back into an opponent.' },
        { t: '"I\'ll take your word for it, then. I\'m sure you\'ll remember who stayed late every night this month and who covered for everyone else. I trust you\'ll do the right thing, and I\'ll be patient until then."', tag: 'Manipulative', d: [0, -15], next: 'endManipulative', fb: 'Guilt as a closing move. It might work once, at the cost of trust.' },
      ],
    },
    endAssertive: { end: true, verdict: 'Strong, balanced result', say: 'Alright. That\'s reasonable, and it gives me something I can actually take to leadership. Send me a one-page plan today and I\'ll come back to you by Friday.', summary: 'Alex rushed you, hid behind leadership, challenged your evidence and raised a past slip. You stayed calm and kept your goal: acknowledge their pressure, back your case with facts, own what is fair, find out what really drives the date, then turn a vague promise into concrete options and a date.' },
    endPassive: { end: true, verdict: 'Pleasant, but you left value on the table', say: 'Great. Thanks for being flexible, Riley. Let\'s check in next week.', summary: 'The relationship is intact, but the first push-back ended the conversation, and your team pays for it with late nights and a risky launch. Real managers often open with "it\'s already decided" or "my hands are tied". Treat these as positions to explore, not final answers.' },
    endSoft: { end: true, verdict: 'Good case, weak close', say: 'Good. Let\'s see how things look in a couple of weeks.', summary: 'You made progress, then accepted a vague promise with no scope change, no help agreed and no date. Assertive negotiators stay open to options without dropping what matters most, and they close with a concrete next step.' },
    endHard: { end: true, verdict: 'Deal at risk', say: 'Then I can\'t promise you anything. I\'ll tell leadership there\'s a problem.', summary: 'Your case had merit, but the ultimatum made Alex defensive. Firm on the goal, flexible on the route, and calm in tone.' },
    endBreakdown: { end: true, verdict: 'Breakdown', say: 'I think we should stop here. I\'ll let leadership know you have concerns.', summary: 'Aggression turned a planning discussion into a power struggle. At best you get a grudging concession, at worst a damaged relationship with the person who decides your next project.' },
    endManipulative: { end: true, verdict: 'Uncertain result, eroded trust', say: 'I see. I\'ll look into it.', summary: 'Hints and guilt might move Alex once, but now they are wondering what else you are not saying. Manipulative tactics buy short-term leverage with long-term distrust.' },
  },
}

export default {
  swaps: [
    ['("15% or I leave")', '("two more people or I escalate it")'],
    ['just like Riley mentioning the outside offer in the manipulative salary example.', 'just like Riley mentioning the other team\'s offer in the manipulative deadline example.'],
  ],
  byId: {
    'l2-salary': (lesson) => ({
      ...lesson,
      blocks: lesson.blocks.map((b) => {
        if (b.t === 'compareDialogues') return { ...b, dialogues: deadline }
        if (b.t === 'p' && b.text.startsWith('Alex, a manager, offers Riley')) return { ...b, text: 'Alex, a manager, tells Riley that the product launch must move three weeks earlier, with the same team. Riley\'s team is already at full capacity. Switch between the four versions of the same conversation and notice how Riley\'s behaviour changes Alex\'s response.' }
        if (b.t === 'callout' && b.title === 'What changed?') return { ...b, text: 'Riley\'s facts were the same in every version. Only the behaviour changed, and with it Alex\'s willingness to help. In the assertive version, Alex ends up taking Riley\'s plan to leadership.' }
        return b
      }),
    }),
    'l6-roleplay': { title: 'Role-play: the deadline squeeze' },
    'a-roleplay-salary-v2': deadlineRolePlay,
    'a-moscow': {
      title: 'Prioritise a supplier contract renewal (MoSCoW)',
      prompt: 'You are renewing the contract with your main IT support supplier and have one meeting to negotiate it. Sort the issues into Must, Should, Could and Won\'t. There is no single right answer; afterwards, compare with a common way to rank them.',
      items: [
        { id: 'm1', text: 'Annual price', answer: 'must', why: 'It hits your budget every year and anchors the next renewal.' },
        { id: 'm2', text: 'Response time for urgent problems', answer: 'should', why: 'Often high value to you and cheap for a good supplier to promise.' },
        { id: 'm3', text: 'Start date of the new terms', answer: 'should', why: 'Matters if the old contract runs out soon; usually easy to agree.' },
        { id: 'm4', text: 'A one-off discount for signing early', answer: 'could', why: 'A useful trade if the annual price is capped.' },
        { id: 'm5', text: 'Free training for your team', answer: 'could', why: 'Valuable, and easy for suppliers to say yes to.' },
        { id: 'm6', text: 'Contract length', answer: 'should', why: 'Affects your flexibility next year, depending on your plans.' },
        { id: 'm7', text: 'Branded merchandise', answer: 'wont', why: 'Low impact. Spending capital here costs goodwill.' },
        { id: 'm8', text: 'Where the review meetings are held', answer: 'wont', why: 'Rarely worth raising in the main conversation.' },
      ],
    },
  },
}
