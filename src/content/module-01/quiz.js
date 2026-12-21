// Graded quiz. Questions 1–9 come from Raad's module; `added: true` marks extra questions.
// Every option carries its own feedback (`fb`), shown after the learner answers.
export const quiz = {
  passMark: 0.8,
  questions: [
    {
      id: 'q1',
      q: 'Which of the following best explains why assertiveness is considered the most adaptable negotiation behaviour?',
      options: [
        { t: 'It allows for respect, boundary-setting, and collaboration across contexts', correct: true, fb: 'Correct. Assertiveness sets clear boundaries, communicates with respect and confidence, and enables both collaboration and control. That is why it works as a default anchor.' },
        { t: 'It removes the need to compromise, because you always state exactly what you want', fb: 'Assertive negotiators still compromise when it makes sense. Assertiveness is about how you communicate, not about refusing concessions.' },
        { t: 'It prioritises speed over long-term outcomes', fb: 'Speed at the expense of the relationship is closer to aggressive behaviour. Assertiveness protects long-term outcomes.' },
        { t: 'It guarantees a win-win solution, whoever is on the other side', fb: 'No behaviour guarantees a result. Assertiveness makes balanced agreements more likely, but the other side and the context still matter.' },
      ],
    },
    {
      id: 'q2',
      q: 'A negotiator who says, "I\'ll take the offer for now, but I did receive another higher offer recently" is most likely using:',
      options: [
        { t: 'Manipulative (Passive-Aggressive) behaviour', correct: true, fb: 'Correct. It looks cooperative on the surface while quietly applying pressure, just like Riley mentioning the outside offer in the manipulative salary example.' },
        { t: 'Passive (yielding to avoid conflict) behaviour', fb: 'A passive negotiator would accept without signalling leverage. This statement is applying pressure, just indirectly.' },
        { t: 'Aggressive (open pressure) behaviour', fb: 'Aggressive behaviour is open and forceful ("15% or I leave"). This statement hides the pressure behind apparent acceptance.' },
        { t: 'Assertive (direct and respectful) behaviour', fb: 'An assertive negotiator would state the outside offer and the request directly, with reasons, instead of hinting.' },
      ],
    },
    {
      id: 'q3',
      q: 'In which situation would aggressive negotiation behaviour potentially be more effective than assertive negotiation behaviour?',
      options: [
        { t: 'When the relationship is critical for future deals', fb: 'Aggression harms relationships and fosters resentment, so it is a poor fit when future deals depend on goodwill.' },
        { t: 'When trust-building is the top priority', fb: 'Trust-building calls for assertive behaviour. Aggression sacrifices long-term goodwill.' },
        { t: 'When the outcome matters more than long-term goodwill', correct: true, fb: 'Correct. The module lists high-stakes, one-time negotiations with significant leverage as the situations where aggressive behaviour can produce quick results.' },
        { t: 'When both parties have equal stakes and need cooperation', fb: 'Equal stakes and a need to cooperate point to assertive behaviour and a collaborative or compromise strategy.' },
      ],
    },
    {
      id: 'q4',
      q: 'Which risk is shared by both passive negotiating behaviour and the accommodating negotiation strategy?',
      options: [
        { t: 'Damaging long-term trust with the other side', fb: 'Both passive behaviour and accommodating usually protect the relationship in the short term. Damaged trust is the typical risk of manipulative behaviour.' },
        { t: 'Escalating conflicts unnecessarily', fb: 'Escalation is a risk of aggressive behaviour and competing, not of yielding.' },
        { t: 'Forcing premature agreements before the facts are clear', fb: 'Forcing agreement is a competitive move. Passive and accommodating negotiators tend to give way rather than force.' },
        { t: 'Being exploited or overlooked by the other party', correct: true, fb: 'Correct. Both put the other side first, so your own needs can be ignored, and repeated use invites the other party to take advantage.' },
      ],
    },
    {
      id: 'q5',
      q: 'If a negotiator avoids conflict due to time pressure and emotional intensity, which strategy are they most likely using?',
      options: [
        { t: 'Compromising', fb: 'Compromising still settles the issue by meeting in the middle. Here the negotiator is postponing it.' },
        { t: 'Accommodating', fb: 'Accommodating means giving the other side what they want. Here nobody gets anything yet; the issue is deferred.' },
        { t: 'Avoiding', correct: true, fb: 'Correct. Avoiding fits when emotions are running high and a cooling-off period is needed, or when timing is poor.' },
        { t: 'Competing', fb: 'Competing pushes for your outcome now. Stepping back from the conflict is the opposite.' },
      ],
    },
    {
      id: 'q6',
      q: 'Which combination of behaviour and strategy is most likely to create distrust in negotiations?',
      options: [
        { t: 'Assertive + Collaborative', fb: 'This is the combination most likely to build trust and lead to win-win outcomes.' },
        { t: 'Manipulative + Accommodating', correct: true, fb: 'Correct. The module notes that an accommodating strategy used with manipulative behaviour may seem helpful but can create distrust, because the help comes with hidden strings.' },
        { t: 'Aggressive + Competing', fb: 'This might win a deal but harm the relationship. It is open about its intent, so it creates resentment more than distrust.' },
        { t: 'Passive + Compromising', fb: 'This risks a weak deal for you, but it does not usually create distrust.' },
      ],
    },
    {
      id: 'q7',
      q: 'What is the main difference between competing and collaborating strategies?',
      options: [
        { t: 'Competing seeks win-win, collaborating is winner-take-all', fb: 'This is reversed. Competing is the winner-take-all mindset; collaborating is win-win.' },
        { t: 'Competing is time-consuming, collaborating is always efficient', fb: 'Also reversed. Collaborating is the time-consuming one, because it needs in-depth discussion and trust.' },
        { t: 'Competing balances concessions, collaborating avoids concessions', fb: 'Balancing concessions describes compromising. Neither competing nor collaborating is defined by that.' },
        { t: 'Competing focuses on quick fixes, collaborating on long-term trust', correct: true, fb: 'Correct. Competing is used when quick decisions are needed and the outcome outweighs the relationship. Collaborating takes time and builds trust for the long term.' },
      ],
    },
    {
      id: 'q8',
      q: 'Which scenario best demonstrates the compromise approach?',
      options: [
        { t: "A consultant demanding their full rate despite the client's budget", fb: 'That is the competing example from the module: firm, outcome-first, relationship secondary.' },
        { t: 'A negotiator walking away from a low-priority issue to focus on bigger ones', fb: 'Walking away from a low-value issue is avoiding.' },
        { t: 'A manager offering full concessions to preserve goodwill', fb: 'Giving everything to protect goodwill is accommodating.' },
        { t: 'Two team members co-hosting a client meeting after disagreeing on ownership', correct: true, fb: 'Correct. Both give a little ("co-host this one, you take full lead next time") to reach a quick, balanced solution.' },
      ],
    },
    {
      id: 'q9',
      q: 'A negotiator prioritises the relationship over the outcome in a minor issue. Which style are they applying?',
      options: [
        { t: 'Avoiding', fb: 'Avoiding is low on both concerns. Here the negotiator clearly cares about the relationship.' },
        { t: 'Accommodating', correct: true, fb: 'Correct. Accommodating is low assertiveness and high cooperativeness: you yield on a minor issue because the relationship matters more.' },
        { t: 'Compromising', fb: 'Compromising means both sides concede part of their demands. Here one side simply yields.' },
        { t: 'Competing', fb: 'Competing puts the outcome first, which is the opposite of this situation.' },
      ],
    },
    {
      id: 'q10', added: true,
      q: 'Your counterpart says: "I thought you cared about this team. I can\'t believe you\'d say no to this." Which response best fits the recommended adaptation?',
      options: [
        { t: '"I do care about the team. That\'s why I want our decision to rest on facts and fairness, not pressure."', correct: true, fb: 'Correct. This is transparent assertiveness: it names your commitment, refuses the guilt frame, and moves the conversation back to facts.' },
        { t: '"You\'re right, I\'m sorry. I\'ll do it."', fb: 'This rewards the guilt tactic. You give up your position because of pressure, not because of the merits.' },
        { t: '"Don\'t lecture me about caring. I\'ve done more for this team than you have, and everyone in this room knows it."', fb: 'This matches manipulation with aggression and escalates the conflict.' },
        { t: '"I can tell this matters to you. Let\'s just talk about it some other time, when we both have more space."', fb: 'Postponing can be useful when emotions run high, but here it leaves the manipulative tactic unaddressed and likely to return.' },
      ],
    },
    {
      id: 'q11', added: true,
      q: 'According to Fisher, Ury & Patton, a negotiation method should be judged on which three criteria?',
      options: [
        { t: 'Speed, leverage and final price', fb: 'Price and leverage matter in practice, but they are not the three criteria quoted in the module.' },
        { t: 'Winning the main points, saving face for both sides, and avoiding open conflict where possible', fb: 'These describe common instincts in a negotiation, not the evaluation criteria.' },
        { t: 'A wise agreement (if one is possible), efficiency, and improving or at least preserving the relationship', correct: true, fb: 'Correct. These are the three tests from Getting to Yes, quoted at the start of the module.' },
        { t: 'Assertiveness, cooperativeness and timing, measured at each stage of the negotiation', fb: 'Assertiveness and cooperativeness are the two axes for choosing a strategy, not criteria for judging a method.' },
      ],
    },
    {
      id: 'q12', added: true,
      q: 'Which of these describes a negotiation STRATEGY rather than a negotiation BEHAVIOUR?',
      options: [
        { t: 'Speaking calmly and holding steady eye contact throughout', fb: 'Tone and body language are part of behavior: how you show up and communicate.' },
        { t: 'Raising your voice and interrupting', fb: 'This is aggressive behaviour, part of how you communicate.' },
        { t: 'Deciding to look for a solution where both sides gain', correct: true, fb: 'Correct. Choosing a win-win approach is a strategy (collaborating). It is about the method you use to reach your goals.' },
        { t: 'Hinting at problems instead of stating them openly', fb: 'Indirect communication is manipulative behaviour, part of how you express yourself.' },
      ],
    },
    {
      id: 'q13', added: true,
      q: 'You are a freelancer quoting a one-time project. The client offers well below your rate and you are unlikely to work together again. Which strategy fits best?',
      options: [
        { t: 'Accommodating: accept their budget to keep them happy and get the work', fb: 'Accommodating fits when the relationship matters more than the outcome. Here the opposite is true.' },
        { t: 'Competing: hold firm on your rate, and adjust scope instead of price', correct: true, fb: 'Correct. High stakes for you and a short-term relationship point to competing, delivered assertively, like the $4,500 consultant example.' },
        { t: 'Avoiding: stop replying and see if they come back', fb: 'Avoiding wastes a valuable opportunity and may look like disinterest.' },
        { t: 'Collaborating: run several workshops to explore both sides\' shared interests', fb: 'Collaborating takes time and pays off in long-term relationships. For a one-off project it is usually more effort than the situation needs.' },
      ],
    },
    {
      id: 'q14', added: true,
      q: 'On the assertiveness and cooperativeness grid, where does compromising sit?',
      options: [
        { t: 'Moderate assertiveness, moderate cooperativeness', correct: true, fb: 'Correct. Neither side fully pursues its interests, and both are willing to make concessions.' },
        { t: 'High assertiveness, low cooperativeness', fb: 'That is competing.' },
        { t: 'Low assertiveness, high cooperativeness', fb: 'That is accommodating.' },
        { t: 'High assertiveness, high cooperativeness', fb: 'That is collaborating.' },
      ],
    },
    {
      id: 'q15', added: true,
      q: 'A supplier must close a deal before their quarter ends in two weeks. You have no deadline of your own. Why might you deliberately hold off on a decision?',
      options: [
        { t: 'Because avoiding the talk is always safer than negotiating under any kind of time pressure', fb: 'Avoiding is a choice for specific situations, not a safe default. Here it is useful only because the deadline is theirs, not yours.' },
        { t: 'Because waiting shows the supplier that you are not really interested in working with them', fb: 'A tactical delay is about timing, not about signalling disinterest. If it reads as disinterest, it can cost you the relationship.' },
        { t: 'Because their deadline builds pressure on them, so they may be readier to move later', correct: true, fb: 'Avoiding can be a tactical delay: time is on your side, so pressure builds on theirs. It backfires if they spot it and lose trust, or if their deadline is softer than yours.' },
        { t: 'Because delaying always forces the other side to accept the very first offer you make', fb: 'A delay can shift pressure, but it never guarantees acceptance. They can still walk away or find another buyer.' },
      ],
    },
    {
      id: 'q16', added: true,
      q: 'The H.I.T. Method says Inquire comes before you propose. What does that mean for making the first offer?',
      options: [
        { t: 'You should always wait for the other side to name the first number', fb: 'That is the misunderstanding the module warns about. Inquiring first is not the same as letting them go first.' },
        { t: 'You should only make an offer once the other side asks you for one', fb: 'Waiting to be asked hands them control of the timing. Inquiring is about learning, not waiting.' },
        { t: 'You should open with a number straight away, to set the frame early on', fb: 'Opening before you know enough risks a number you can\'t defend. Inquire first, then anchor.' },
        { t: 'Ask or research first; once confident, you can set the first number', correct: true, fb: 'Correct. Inquire before you propose. Asking questions and researching show you where you stand, and once you are confident you can still set the first number yourself (Module 6).' },
      ],
    },
    {
      id: 'q17', added: true,
      q: 'Why does the H.I.T. route start with Hold, before any technique?',
      options: [
        { t: 'Because the other side always makes the first move in a negotiation', fb: 'Who moves first varies. Hold is about you, not about the order of moves.' },
        { t: 'Because staying silent is the strongest tactic in every negotiation', fb: 'Silence is one tool (Module 3). Hold is about managing your own reaction to pressure.' },
        { t: 'Because pressure changes what you do before technique can help', correct: true, fb: 'Correct. In the research, anxious negotiators expected less, made lower first offers, answered faster, left earlier and got worse outcomes.' },
        { t: 'Because holding back information always gives you the upper hand', fb: 'Hold is not about hiding information. It is about not letting pressure decide for you.' },
      ],
    },
    {
      id: 'q18', added: true,
      q: 'Your counterpart cuts in: "Look, we\'ve been over this. My approach is clearly the better one, so let\'s just go with it." Which reply fits the module\'s advice?',
      options: [
        { t: '"Fine, let\'s just do it your way, then. I really don\'t want this to turn into a long and tiring argument between the two of us."', fb: 'That is passive. You give up your view to make the pressure stop.' },
        { t: '"Honestly, you\'re the one who isn\'t listening here. Let me finish what I was saying before you jump in again."', fb: 'Matching aggression with aggression escalates the conflict.' },
        { t: '"Let\'s leave it there for now. We\'re clearly not getting anywhere today, so we can pick this up again another time."', fb: 'Avoiding can help on a bad day, but here it leaves the issue open and lets aggression win.' },
        { t: '"I see you\'re passionate about this, and I respect that. Let me share my view fully, then we weigh both objectively."', correct: true, fb: 'Correct. You acknowledge their energy sincerely, keep your boundary and move to an objective comparison. That is calm assertiveness: strength without aggression.' },
      ],
    },
    {
      id: 'q19', added: true,
      q: 'You planned a collaborative negotiation. Halfway through, the other side suddenly takes a hard line: they mention a strong alternative and a tight deadline. What is the best next step?',
      options: [
        { t: 'Hold, ask what is driving the change, then steer back to collaborating', correct: true, fb: 'Correct. Hold your reaction, then inquire: why the sudden change, what is driving it, and what they now need. Once you understand that, try to bring the talk back to working together before you change your own approach.' },
        { t: 'Carry on with your plan exactly as if nothing had changed on their side', fb: 'Ignoring the shift means you never learn what is behind it, and the hard line will keep coming back.' },
        { t: 'Switch at once to competing, because they have now shown their power', fb: 'Matching their hard line straight away can turn a workable deal into a contest. Find out what is driving it first.' },
        { t: 'End the talks, because the plan you prepared no longer fits the situation', fb: 'A sudden change calls for questions, not necessarily an exit.' },
      ],
    },
    {
      id: 'q20', added: true,
      q: 'A review of 28 studies looked at which negotiators reached the best joint outcomes. Which combination did best?',
      options: [
        { t: 'Cooperative negotiators who were quick to yield to keep the peace', fb: 'Cooperative but yielding negotiators did worse: they gave away their own interests.' },
        { t: 'Cooperative negotiators who stayed firm on their own interests', correct: true, fb: 'Correct. Caring about the other side while holding firm on your interests is the assertive and collaborative combination.' },
        { t: 'Firm negotiators who focused only on getting the most for themselves', fb: 'Firm but selfish negotiators also did worse. They missed the value a joint solution creates.' },
        { t: 'Negotiators who kept all of their goals hidden until the end', fb: 'The review compared motives and firmness. Hiding your goals makes collaboration harder.' },
      ],
    },
  ],
}
