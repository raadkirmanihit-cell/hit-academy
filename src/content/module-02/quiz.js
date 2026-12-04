// Graded quiz. Questions 1–12 come from Raad's module quiz, with the answers Raad marked.
// `added: true` marks extra questions. Every option carries its own feedback (`fb`).
export const quiz = {
  passMark: 0.8,
  questions: [
    {
      id: 'q1',
      q: 'Dr. Antonio Damasio\'s research demonstrated that people primarily make decisions based on:',
      options: [
        { t: 'Logical reasoning and a careful cost-benefit analysis of the options', fb: 'Damasio\'s patients kept their logic and their IQ, yet struggled to decide. Logic alone was not enough to choose.' },
        { t: 'Cognitive shortcuts and heuristics', fb: 'Shortcuts do shape decisions, but Damasio\'s point was about emotion: without it, people could not decide at all.' },
        { t: 'Emotional processes that precede rationalisation', correct: true, fb: 'Correct. People decide based on emotion, then use logic to justify the decision afterwards.' },
        { t: 'Moral or ethical frameworks', fb: 'Values matter, but Damasio\'s research showed that emotion comes first and reasoning follows.' },
      ],
    },
    {
      id: 'q2',
      q: 'The "emotional layer" in negotiation primarily includes factors such as:',
      options: [
        { t: 'Deadlines, deliverables, pricing and payment terms', fb: 'These belong to the rational conversation: what is said.' },
        { t: 'Contracts, terms, and objectives', fb: 'These are the content of the deal, part of the rational conversation.' },
        { t: 'Planning, data, and preparation', fb: 'These support the rational conversation. The emotional layer is about how the issue feels.' },
        { t: 'Tone, status, trust, and perceived fairness', correct: true, fb: 'Correct. The emotional conversation is about trust, respect, status, fairness, control and fear, often carried by tone.' },
      ],
    },
    {
      id: 'q3',
      q: 'A negotiator who notices their pulse rising during an argument and chooses to pause before responding is demonstrating:',
      options: [
        { t: 'Social awareness', fb: 'Social awareness is reading other people and the room. Here the negotiator is managing their own reaction.' },
        { t: 'Cognitive empathy', fb: 'Empathy is about understanding the other person\'s feelings. This example is about controlling your own.' },
        { t: 'Self-regulation', correct: true, fb: 'Correct. Noticing the pulse is self-awareness; choosing to pause instead of reacting is self-regulation.' },
        { t: 'Strategic mirroring', fb: 'Verbal mirroring means repeating the other person\'s key words. Nothing is being repeated here.' },
      ],
    },
    {
      id: 'q4',
      q: 'The main function of social awareness is to:',
      options: [
        { t: 'Maintain your composure under stress and pressure', fb: 'Staying composed is self-regulation, which is about you, not the room.' },
        { t: 'Control emotional expression', fb: 'Controlling your own expression is self-regulation.' },
        { t: 'Memorise negotiation scripts', fb: 'Scripts can help preparation, but social awareness is about noticing what is happening live.' },
        { t: 'Detect unspoken emotions and shifts in group dynamics', correct: true, fb: 'Correct. Social awareness is reading the room: tone shifts, body language, energy and unspoken dynamics.' },
      ],
    },
    {
      id: 'q5',
      q: 'When a negotiator says, "It sounds like you\'re feeling pressured by your team," they are applying:',
      options: [
        { t: 'Emotional detachment', fb: 'Detachment would ignore the feeling. This sentence names it.' },
        { t: 'Logical reframing', fb: 'Nothing is being reframed. The negotiator is reflecting an emotion back.' },
        { t: 'Power mirroring', fb: 'Verbal mirroring repeats the other person\'s own words. This sentence names a feeling they did not state.' },
        { t: 'Strategic empathy', correct: true, fb: 'Correct. Naming the emotion you sense ("It sounds like…") is labelling, a core tool of strategic empathy.' },
      ],
    },
    {
      id: 'q6',
      q: 'Which breathing technique is recommended for managing stress during negotiation?',
      options: [
        { t: '4-7-8 breathing', correct: true, fb: 'Correct. Inhale for 4, hold for 7, exhale for 8, three to four times, to slow your heart rate and calm the body.' },
        { t: 'Box breathing (4-4-4-4)', fb: 'Box breathing is a real technique, but the module recommends the 4-7-8 method.' },
        { t: 'Ratio breathing (5-2-6)', fb: 'Not the method taught in this module. The module recommends 4-7-8.' },
        { t: 'Alternate nostril breathing', fb: 'Hard to do discreetly at a negotiating table, and not the method in this module.' },
      ],
    },
    {
      id: 'q7',
      q: 'Which of the following voice styles is best for building rapport and trust during tense discussions?',
      options: [
        { t: 'Assertive voice: firm, clear and commanding', fb: 'The assertive voice projects authority. In a tense moment it can feel cold or intimidating.' },
        { t: 'Midnight voice (FM RJ): calm, steady and low', correct: true, fb: 'Correct. The midnight voice is slow, low and soft. It signals "you\'re safe here", which builds trust and de-escalates.' },
        { t: 'Playful voice: fast and upbeat', fb: 'The playful voice builds energy, but in a tense discussion it can feel dismissive or unprofessional.' },
        { t: 'Authoritative voice: loud, direct and forceful', fb: 'Volume and force raise the temperature further.' },
      ],
    },
    {
      id: 'q8',
      q: 'What does an Allegation Assessment accomplish in negotiation?',
      options: [
        { t: 'Strengthens your logical arguments before you present them to the other side', fb: 'An Allegation Assessment works on emotions, not arguments.' },
        { t: 'Anticipates and names negative assumptions to reduce defensiveness', correct: true, fb: 'Correct. By naming the other side\'s likely fears first ("You might be thinking…"), you disarm resistance. If they say it, it\'s a problem; if you say it first, it\'s connection.' },
        { t: 'Forces the counterpart to admit guilt', fb: 'It is about naming their concerns about you. Nobody is asked to admit anything.' },
        { t: 'Encourages one-sided discussion of objections', fb: 'It opens a two-way dialogue: you name the concerns, then follow with a question or proposal.' },
      ],
    },
    {
      id: 'q9',
      q: 'The Assertive Voice is most effective when you need to:',
      options: [
        { t: 'Project confidence, leadership and clear intent', correct: true, fb: 'Correct. Use it to lead, set boundaries or pitch: clear, firm and steady, with a downward inflection.' },
        { t: 'Build calm and emotional safety', fb: 'That is the job of the midnight (FM RJ) voice.' },
        { t: 'Create humour and informality in the discussion, to relax the room', fb: 'That is the playful voice.' },
        { t: 'Encourage relaxation and empathy', fb: 'That is closer to the midnight voice.' },
      ],
    },
    {
      id: 'q10',
      q: 'The "Name & Reframe" technique helps negotiators by:',
      options: [
        { t: 'Avoiding emotional discussions altogether', fb: 'The technique does the opposite: it starts by naming the emotion.' },
        { t: 'Repeating key phrases back to gain thinking time when under pressure', fb: 'Repeating phrases describes anchor phrases or verbal mirroring, not Name & Reframe.' },
        { t: 'Naming their feelings, then redefining the meaning of the moment', correct: true, fb: 'Correct. "I\'m feeling defensive" (name), then "This is a high-pressure moment, but not a personal threat" (reframe).' },
        { t: 'Deflecting emotional responsibility', fb: 'Name & Reframe means taking ownership of your feeling, not deflecting it.' },
      ],
    },
    {
      id: 'q11',
      q: 'Which response best reflects emotional intelligence when facing defensiveness?',
      options: [
        { t: '"That\'s not true."', fb: 'Contradicting a defensive person usually makes them dig in.' },
        { t: '"That\'s not how I saw it, but I\'d like to understand your view."', correct: true, fb: 'Correct. You keep your own view and open the door to theirs, without attacking.' },
        { t: '"You\'re overreacting."', fb: 'Judging their reaction dismisses the feeling and escalates.' },
        { t: '"You\'re being uncooperative, and honestly, it\'s slowing all of us down."', fb: 'A label about their character turns the issue into a personal attack.' },
      ],
    },
    {
      id: 'q12',
      q: 'Overall, the goal of emotional intelligence in negotiation is to:',
      options: [
        { t: 'Avoid emotions entirely, so every decision stays logical and objective', fb: 'Emotions cannot be removed from decisions. Ignoring them is why many negotiations fail.' },
        { t: 'Focus on efficiency and decision speed', fb: 'EI often speeds things up, but that is a side effect, not the goal.' },
        { t: 'Leverage emotional awareness to foster trust and influence outcomes', correct: true, fb: 'Correct. EI is not about "feeling your way" through conflict, but about influencing it powerfully and constructively.' },
        { t: 'Control the other party\'s reactions', fb: 'You can only manage yourself and influence others. Trying to control people is closer to manipulation.' },
      ],
    },
    {
      id: 'q13', added: true,
      q: 'A colleague says, "I\'m not sure this contract is in our favour." Which reply is an example of verbal mirroring?',
      options: [
        { t: '"Not in your favour?"', correct: true, fb: 'Correct. Repeating the last few key words, with a curious tone, invites them to explain which parts worry them.' },
        { t: '"It sounds like you\'re worried about the terms."', fb: 'That is a label: it names an emotion. Verbal mirroring repeats their own key words.' },
        { t: '"The contract is standard. You\'ll be fine."', fb: 'This reassures and closes the topic instead of drawing them out.' },
        { t: '"Why would you think that?"', fb: '"Why" questions can sound accusatory and make people defend their position.' },
      ],
    },
    {
      id: 'q14', added: true,
      q: 'You are about to propose a budget cut to a team that has already had two cuts this year. Which opening is an Allegation Assessment?',
      options: [
        { t: '"You probably think we\'re targeting your team again, and that this feels unfair after this year."', correct: true, fb: 'Correct. You name their likely fear and resentment before they do, calmly, which lowers tension and opens dialogue.' },
        { t: '"Before you react, let me explain why this is necessary and why it\'s the fairest option for everyone."', fb: 'This asks them to hold their feelings, which tends to raise defensiveness.' },
        { t: '"Every team is being treated the same way."', fb: 'A fair point, but it argues against their feelings instead of naming them.' },
        { t: '"I know nobody likes this, so let\'s get it over with as quickly as we can."', fb: 'This skips over their concerns and signals you are not interested in hearing them.' },
      ],
    },
    {
      id: 'q15', added: true,
      q: 'A client says, "We\'ll need to think about it." What is the emotionally intelligent response?',
      options: [
        { t: '"This offer is only valid until Friday."', fb: 'Pressure may confirm the hidden worry instead of surfacing it.' },
        { t: '"Of course. What concerns do you think your team might raise that we could address now?"', correct: true, fb: 'Correct. You respect their process and surface hidden objections early, while you can still address them.' },
        { t: '"What is there to think about? It\'s a great deal, and you won\'t find a better price anywhere else."', fb: 'This dismisses their hesitation and sounds like pressure.' },
        { t: '"No problem. Let me know whenever."', fb: 'Polite, but you lose the chance to learn what is holding them back.' },
      ],
    },
    {
      id: 'q16', added: true,
      q: 'Which of these is one of the signs that de-escalation is needed?',
      options: [
        { t: 'The other side asks a lot of detailed questions about your offer', fb: 'Detailed questions show engagement, not escalation.' },
        { t: 'The other side pauses for a long moment before they answer you', fb: 'A pause can mean careful thought. On its own it is not a sign of escalation.' },
        { t: 'The other side asks for time to check the offer with their team', fb: 'Checking with the team is a normal part of the process.' },
        { t: 'The discussion moves from the issue to personal criticism', correct: true, fb: 'Correct. When the talk shifts from the issue to the person, emotions have overtaken logic.' },
      ],
    },
    {
      id: 'q17', added: true,
      q: 'You say, "It sounds like the timeline worries you." What should you do next?',
      options: [
        { t: 'Explain straight away why the timeline is realistic', fb: 'You jump back to logic before they can respond to the label.' },
        { t: 'Add two or three more labels to show you understand', fb: 'Stacking labels feels like a technique. One label, then listen.' },
        { t: 'Pause and let them confirm, correct or add to it', correct: true, fb: 'Correct. The silence after a label is where they tell you what is really going on.' },
        { t: 'Ask them to rate how worried they feel, from 1 to 10', fb: 'That turns empathy into a survey. Let them answer the label in their own words.' },
      ],
    },
    {
      id: 'q18', added: true,
      q: 'In the six-step flow for confronting without confrontation, when do you offer a solution?',
      options: [
        { t: 'First, so the other person knows straight away that you will fix it', fb: 'Fixing too early skips their need to feel heard, and the solution lands badly.' },
        { t: 'Last, once the other person feels heard and understood', correct: true, fb: 'Correct. You acknowledge, label, mirror and pause first. The solution comes after they feel heard.' },
        { t: 'Only if the other person asks you directly for one', fb: 'You still bring a solution. The point is when, not whether.' },
        { t: 'Straight after your first apology, while the mood is calm', fb: 'One apology is not enough. Labelling, mirroring and silence come before the solution.' },
      ],
    },
    {
      id: 'q19', added: true,
      q: 'A client shouts: "This is unacceptable! Do you have any idea what this delay has cost us?" Which reply fits best?',
      options: [
        { t: '"Calm down, please. Shouting at me like this won\'t help either of us solve anything at all here."', fb: '"Calm down" almost always has the opposite effect.' },
        { t: '"To be fair, the delay actually came from your own late approvals, not from anyone on our team."', fb: 'Even if it is accurate, it answers anger with blame and escalates.' },
        { t: '"Let\'s not worry about whose fault it was. What really matters right now is agreeing the next step."', fb: 'Better than arguing, but it skips past their need to feel heard.' },
        { t: '"It sounds like this delay has put you in a really difficult spot. Talk me through the impact."', correct: true, fb: 'Correct. You label the emotion ("It sounds like..."), which takes some of the heat out of it, then turn the intensity into information.' },
      ],
    },
    {
      id: 'q20', added: true,
      q: 'The four emotional intelligence skills come in two pairs. Which two are about the other person?',
      options: [
        { t: 'Social awareness and empathy', correct: true, fb: 'Correct. Self-awareness and self-regulation are about you; social awareness and empathy are about them.' },
        { t: 'Self-awareness and self-regulation', fb: 'These two are about you: noticing and managing your own reactions.' },
        { t: 'Self-regulation and social awareness', fb: 'Self-regulation is about managing your own reactions, so this mixes the two pairs.' },
        { t: 'Self-awareness and empathy', fb: 'Self-awareness is about you. The pair about them is social awareness and empathy.' },
      ],
    },
  ],
}
