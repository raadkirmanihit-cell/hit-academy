// Graded quiz. Questions 1–12 come from Raad's module quiz, with the answers Raad marked.
// `added: true` marks extra questions. Every option carries its own feedback (`fb`).
export const quiz = {
  passMark: 0.8,
  questions: [
    {
      id: 'q1',
      q: 'What is the central idea behind The Psychology of Perception in negotiation?',
      options: [
        { t: 'Decisions are based purely on logic and facts.', fb: 'Facts matter, but decisions are rarely driven by facts alone.' },
        { t: 'Decisions are influenced more by perception than by facts.', correct: true, fb: 'Correct. How a fact is perceived often matters more than the fact itself, so shaping perception with integrity is a core skill.' },
        { t: 'Negotiation success depends on aggressive persuasion.', fb: 'This module is about guiding perception ethically, not about pressure.' },
        { t: 'Emotional appeal has no real role in influencing perception.', fb: 'Emotion plays a large role: loss aversion and fairness are both emotional responses.' },
      ],
    },
    {
      id: 'q2',
      q: 'According to the chapter, which psychological principle suggests people fear losses more than they value gains?',
      options: [
        { t: 'Reciprocity Bias', fb: 'Reciprocity is the urge to return favours.' },
        { t: 'Strategic Anchoring', fb: 'Anchoring is about the first reference point.' },
        { t: 'Fairness Play', fb: 'Fairness Play taps the desire for equitable outcomes.' },
        { t: 'Loss Aversion', correct: true, fb: 'Correct. People feel about twice as much pain from a loss as pleasure from an equal gain.' },
      ],
    },
    {
      id: 'q3',
      q: 'Which of the following best applies the Loss Aversion principle in negotiation?',
      options: [
        { t: 'Emphasising all the benefits of accepting the offer now', fb: 'That is a gain frame. Loss aversion works through what they would lose.' },
        { t: 'Focusing on the potential loss if the offer is declined', correct: true, fb: 'Correct. Highlighting what they stand to lose makes the proposal feel more valuable and urgent.' },
        { t: 'Offering extra bonuses to motivate agreement', fb: 'Bonuses are gains, and gains motivate less than avoided losses.' },
        { t: 'Avoiding any mention of risk or loss', fb: 'This gives up the most powerful frame available.' },
      ],
    },
    {
      id: 'q4',
      q: 'What is the purpose of Strategic Anchoring?',
      options: [
        { t: 'To avoid setting any initial expectations', fb: 'Anchoring is precisely about setting the first expectation.' },
        { t: 'To establish the first reference point that shapes all future negotiation discussions', correct: true, fb: 'Correct. Later judgements adjust around the first number, so whoever sets it gains an advantage.' },
        { t: 'To make random offers that confuse the other party', fb: 'A good anchor is justified with data, not random.' },
        { t: 'To wait for the other party to present their offer first, so you can respond to it calmly', fb: 'Waiting hands the anchor to them. If they go first, counter-anchor quickly.' },
      ],
    },
    {
      id: 'q5',
      q: 'Why are precise numbers effective when setting an anchor?',
      options: [
        { t: 'They make negotiations less flexible.', fb: 'Precision signals research, not rigidity.' },
        { t: 'They signal emotional commitment.', fb: 'They signal careful analysis, not emotion.' },
        { t: 'They create an impression of accuracy and credibility.', correct: true, fb: 'Correct. A number like €47,850 suggests careful calculation, so it is harder to dismiss.' },
        { t: 'They distract the counterpart from the main points of the deal.', fb: 'The aim is credibility, not distraction.' },
      ],
    },
    {
      id: 'q6',
      q: 'What does the Fairness Play principle leverage?',
      options: [
        { t: 'The tendency to conform to authority and status', fb: 'Authority is a different influence principle.' },
        { t: 'The fear of losing control', fb: 'That relates more to the Illusion of Choice.' },
        { t: 'The innate human desire for equitable outcomes', correct: true, fb: 'Correct. People reject deals they see as unfair, even when the deal would benefit them.' },
        { t: 'The drive for personal gain over shared value', fb: 'Fairness is about what is equitable for both sides.' },
      ],
    },
    {
      id: 'q7',
      q: 'Which strategy supports using the Illusion of Choice effectively?',
      options: [
        { t: 'Offer two or more options that all benefit your position', correct: true, fb: 'Correct. The other party gains a sense of autonomy, and any option they choose works for you.' },
        { t: 'Give unlimited options, to show how flexible and open you are', fb: 'Too many options overwhelm people and stall decisions.' },
        { t: 'Force a yes or no decision early on', fb: 'A yes/no question invites a "no". Offer a choice instead.' },
        { t: 'Hide your preferred option completely', fb: 'Your preferred option should be there, structured to look the most reasonable.' },
      ],
    },
    {
      id: 'q8',
      q: 'The goal of Calibrated Questions is to:',
      options: [
        { t: 'Pressure the other party into agreement', fb: 'Calibrated questions guide without direct confrontation.' },
        { t: 'Test how much the other party knows', fb: 'The aim is collaboration, not a test.' },
        { t: 'Confuse the counterpart with open-ended and deliberately vague language', fb: 'They are open-ended to invite information, not to confuse.' },
        { t: 'Shift the other party from defensiveness to problem-solving', correct: true, fb: 'Correct. "What" and "How" questions invite them to help solve the problem.' },
      ],
    },
    {
      id: 'q9',
      q: 'Which of the following is a well-structured calibrated question?',
      options: [
        { t: '"Why are you rejecting this offer?"', fb: '"Why" often sounds like an accusation and triggers defensiveness.' },
        { t: '"How can we make this proposal work better for you?"', correct: true, fb: 'Correct. It starts with "How", is open-ended and invites problem-solving.' },
        { t: '"Are you sure you can\'t agree to this today, after all we\'ve discussed?"', fb: 'A closed yes/no question, with a hint of pressure.' },
        { t: '"Don\'t you think this is fair?"', fb: 'A leading yes/no question. It pushes instead of inviting.' },
      ],
    },
    {
      id: 'q10',
      q: 'The Reciprocity Bias relies on which psychological principle?',
      options: [
        { t: 'People feel obligated to return favours or kindnesses.', correct: true, fb: 'Correct. Even a small, unrequested favour creates a sense of obligation.' },
        { t: 'People tend to mirror emotions unconsciously.', fb: 'That is emotional contagion, not reciprocity.' },
        { t: 'People respond best to firm authority.', fb: 'Authority is a different principle.' },
        { t: 'People ignore small gestures in negotiations altogether.', fb: 'The opposite: small gestures can trigger large concessions.' },
      ],
    },
    {
      id: 'q11',
      q: 'What is a key guideline for using Reciprocity Bias ethically?',
      options: [
        { t: 'Make gestures manipulative to gain quick results.', fb: 'Obvious manipulation backfires and damages trust.' },
        { t: 'Only give when you expect something immediately in return.', fb: 'Give first and ask later. An instant demand feels like a transaction.' },
        { t: 'Offer genuine, personalised value before making a request.', correct: true, fb: 'Correct. Tailor the gesture to their needs. Authenticity amplifies the effect.' },
        { t: 'Focus on large gestures for maximum impact.', fb: 'Small courtesies are often enough.' },
      ],
    },
    {
      id: 'q12',
      q: 'What is the overall objective of mastering these six psychological principles (loss aversion, anchoring, fairness, choice illusion, calibrated questions, and reciprocity)?',
      options: [
        { t: 'To manipulate outcomes regardless of ethics', fb: 'The module is clear: shape perceptions with integrity.' },
        { t: 'To dominate conversations through persuasive tactics and steady pressure on the other side', fb: 'Domination damages trust and relationships.' },
        { t: 'To replace logic entirely with emotion', fb: 'Perception works alongside logic; it does not replace it.' },
        { t: 'To shape perceptions ethically and guide decisions with clarity and trust', correct: true, fb: 'Correct. Used with integrity, the six principles help your message land with clarity, credibility and impact.' },
      ],
    },
    {
      id: 'q13', added: true,
      q: '"Switching to this bulb saves you €60 a year" and "Every year you stay with the old bulbs costs you €60" describe the same fact. What is changing?',
      options: [
        { t: 'The frame, and with it the perception', correct: true, fb: 'Correct. Reframing value presents the same fact as a loss to avoid, which weighs more than an equal gain.' },
        { t: 'The facts themselves', fb: 'The facts are identical. Only the frame changes.' },
        { t: 'The anchor that is set for the discussion', fb: 'No first number is being set here; the same fact is being framed two ways.' },
        { t: 'The reciprocity', fb: 'Nothing is being given or returned.' },
      ],
    },
    {
      id: 'q14', added: true,
      q: 'The other side opens with a number far below the market rate. What does the module recommend?',
      options: [
        { t: 'Split the difference straight away', fb: 'Splitting the difference accepts their anchor as a valid starting point.' },
        { t: 'Stay silent until they raise it', fb: 'Silence can be powerful, but here the anchor keeps working on both of you.' },
        { t: 'Counter-anchor quickly, with data on market value', correct: true, fb: 'Correct. Re-anchor immediately and support your number with market rates or standards.' },
        { t: 'Make a slightly higher offer, to show your goodwill', fb: 'A small move from their number confirms their anchor.' },
      ],
    },
    {
      id: 'q15', added: true,
      q: 'Which use of time-based urgency keeps your integrity?',
      options: [
        { t: 'Inventing a deadline to rush their decision', fb: 'A false deadline is manipulation. If discovered, it destroys trust.' },
        { t: 'Repeating "now or never" in every meeting, so they always feel the urgency to decide', fb: 'Constant pressure loses credibility and feels like a tactic.' },
        { t: 'Hiding the deadline until it has passed', fb: 'That removes their chance to decide, and it is unfair.' },
        { t: 'Pointing to a real deadline, such as a quote that genuinely expires on Friday', correct: true, fb: 'Correct. Loss aversion is ethical when the loss is real and you state it honestly.' },
      ],
    },
    {
      id: 'q16', added: true,
      q: 'Why can adding a clearly worse option make one of the other options more popular?',
      options: [
        { t: 'Because people always choose the middle option', fb: 'The middle option is often popular, but the finding is about the clearly worse option.' },
        { t: 'It makes the similar, better option look stronger', correct: true, fb: 'Correct. This is the decoy effect: next to a clearly worse option, the similar better one looks more attractive.' },
        { t: 'Because more options always make people decide faster', fb: 'Too many options often slow decisions down.' },
        { t: 'Because people feel guilty choosing the cheapest option', fb: 'Guilt is not part of the decoy effect.' },
      ],
    },
    {
      id: 'q17', added: true,
      q: 'The other side offers a number well below the industry norm. Which reply challenges it without confrontation?',
      options: [
        { t: '"That looks low next to the norm. What would feel fair to you?"', correct: true, fb: 'Correct. You acknowledge their offer, point to the norm and invite them to define what is fair.' },
        { t: '"That\'s an insulting offer. Come back when you\'re being serious."', fb: 'This is confrontation. It puts them on the defensive.' },
        { t: '"Fine. If that\'s your number, I suppose we\'ll have to accept it."', fb: 'Accepting an unfair number gives away value without testing it.' },
        { t: '"Our lawyers will have to look at whether that offer is even legal."', fb: 'A veiled threat raises the heat instead of the standard.' },
      ],
    },
    {
      id: 'q18', added: true,
      q: 'What keeps the illusion of choice honest?',
      options: [
        { t: 'Offering as many options as possible', fb: 'Too many options overwhelm people and delay the decision.' },
        { t: 'Hiding the option that you would prefer them to pick', fb: 'Honesty is about what the options do for them, not about hiding your preference.' },
        { t: 'Options that genuinely serve the other side too', correct: true, fb: 'Correct. If they later feel steered into a bad choice, you lose the relationship, and the next deal.' },
        { t: 'Only giving options that all cost the same', fb: 'Equal prices are not the point. Each option should work for them.' },
      ],
    },
    {
      id: 'q19', added: true,
      q: 'A new client asks for your day rate. The market range is €1,100 to €1,400 and your target is €1,250. Which reply uses anchoring best?',
      options: [
        { t: '"Rates run €1,100 to €1,400. For this scope, mine is €1,380."', correct: true, fb: 'Correct. You set the first number, start high so any reduction feels like a concession, and support it with data.' },
        { t: '"What sort of budget did you have in mind for this project?"', fb: 'You hand them the anchor, and their number will shape the whole talk.' },
        { t: '"Around a thousand a day, but I\'m very flexible on that number."', fb: 'A low, soft number anchors the talk below your own target.' },
        { t: '"My rate is €1,250, which sits right in the middle of the market."', fb: 'Opening at your target leaves no room to move, and gives no reason for the number.' },
      ],
    },
    {
      id: 'q20', added: true,
      q: 'You need a supplier to deliver faster. Which question is calibrated?',
      options: [
        { t: '"Can you get this done by Friday?"', fb: 'A yes or no question makes "no" an easy answer.' },
        { t: '"Why can\'t you deliver any faster?"', fb: '"Why" sounds like an accusation and puts them on the defensive.' },
        { t: '"Will you commit to Friday or not?"', fb: 'This forces a yes or no and adds pressure.' },
        { t: '"What would it take to hit Friday?"', correct: true, fb: 'Correct. A "what" question gets them looking for a way, instead of answering yes or no.' },
      ],
    },
  ],
}
