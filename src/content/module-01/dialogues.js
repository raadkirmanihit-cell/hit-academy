// Dialogues from Raad's module, with short coaching notes (`note`) on Riley's lines.
const A = 'Alex', R = 'Riley'
// Spoken lines in `salary` match the recordings word for word, so they say "raise" (Raad, 20 Dec 2026: the only exception to British English). Notes stay British.
export const cast = { Alex: { initials: 'AL', role: 'Manager' }, Riley: { initials: 'RI', role: 'Employee', side: 'right' } }

export const salary = {
  aggressive: {
    label: 'Aggressive', color: 'var(--b-aggressive)',
    audio: 'audio/m1/salary-aggressive.mp4',
    gauge: { outcome: 55, relationship: 15 },
    lines: [
      [A, 'Riley, thanks for your hard work this year. We\'re offering a 5% raise based on company policy and performance.'],
      [R, 'Honestly, Alex, that\'s not acceptable. I\'ve carried even more than my share this year, and 5% just doesn\'t reflect what I deserve.', 'Opens by rejecting, before any discussion.'],
      [A, 'I understand you\'ve contributed a lot, but this is in line with what we\'re offering across the board.'],
      [R, 'Well, that might be fine for others, but not for me. I\'ve led major projects and covered for the team, and I need at least a 15% raise if you want to keep me.', 'Good evidence, delivered as an ultimatum.'],
      [A, 'Riley, I hear you, but threatening to walk away really isn\'t the best way to approach this.', 'The tone has become the topic, not the pay rise.'],
      [R, 'I\'m just being honest. I know my worth, and I\'m not going to stay somewhere I\'m undervalued. If this isn\'t addressed, I\'ll have to look at other options.'],
      [A, 'I\'ll bring your concerns to HR, but I can\'t make any promises.'],
      [R, 'Well, I suggest you move quickly on that, because I won\'t wait around.'],
    ],
    note: 'Riley may win something through pressure, but Alex is now defensive and less willing to advocate.',
  },
  passive: {
    label: 'Passive', color: 'var(--b-passive)',
    audio: 'audio/m1/salary-passive.mp4',
    gauge: { outcome: 10, relationship: 70 },
    lines: [
      [A, 'Riley, thanks again for a solid year. We\'re offering you a 5% raise based on your performance and company standards.'],
      [R, 'Oh, okay. Thank you. I appreciate the raise.'],
      [A, 'Of course. You\'ve been doing great work.'],
      [R, 'I was… kind of hoping for a little more, I guess. I\'ve taken on a few extra tasks lately, but maybe it\'s just not the right time to ask.', 'Raises the need, then withdraws it in the same breath.'],
      [A, 'I see. Well, the 5% is standard, but if you have any concerns, I\'m happy to hear them.', 'Alex opens the door…'],
      [R, 'It\'s fine, really. I don\'t want to make a fuss or seem ungrateful. I\'m just glad to be here.', '…and Riley closes it.'],
      [A, 'All right. That\'s totally fine. Let\'s check in again during your next review.'],
      [R, 'Sounds good. Thanks again.'],
    ],
    note: 'The conversation stays pleasant, but Riley leaves with 5% and an unspoken grievance.',
  },
  manipulative: {
    label: 'Manipulative', color: 'var(--b-manipulative)',
    audio: 'audio/m1/salary-manipulative.mp4',
    gauge: { outcome: 40, relationship: 25 },
    lines: [
      [A, 'Thanks again for your contributions this year. We\'re offering you a 5% raise, which reflects your performance and aligns with our policy.'],
      [R, 'Oh, thank you, Alex. I mean, 5% is totally fine. I wouldn\'t want to make things difficult for you at all. Of course, I\'ve taken on a lot more work, but I\'m not the type to fuss.', 'Says "fine" while signalling it is not.'],
      [A, 'I\'m glad you understand. We really do value you.'],
      [R, 'Oh, absolutely. I know you do. And I mean, sure, I basically kept the whole launch from falling apart, but I wouldn\'t want that to be a factor or anything.', 'A complaint disguised as modesty.'],
      [A, 'I don\'t think you\'re underpaid. We evaluate everyone fairly.'],
      [R, 'Oh, of course. I completely trust that. And it\'s not about the money for me at all. I mean, I did get a significantly higher offer last week, but I turned it down because, you know, loyalty is what really matters to me.', 'Leverage revealed indirectly, wrapped in loyalty.'],
      [A, 'You received an outside offer?'],
      [R, 'Yeah, I did, but honestly, I turned it down because I\'m really here for the team, not the paycheque. I mean, if down the line the company does see the extra effort, great, but no pressure at all.'],
      [A, 'I see. Well, I may need to revisit this with HR.'],
      [R, 'Oh, of course. Take your time. I totally trust you\'ll do what\'s best for everyone, especially those of us who just quietly go the extra mile.', 'Guilt as a closing move.'],
    ],
    note: 'Alex may revisit the pay rise, but now wonders what else Riley isn\'t saying directly.',
  },
  assertive: {
    label: 'Assertive', color: 'var(--b-assertive)',
    audio: 'audio/m1/salary-assertive.mp4',
    gauge: { outcome: 75, relationship: 85 },
    lines: [
      [A, 'Riley, your performance this past year has been excellent. Your leadership on the product launch really stood out. Based on our standard adjustment, we\'re offering a 5% raise.'],
      [R, 'Thanks, Alex. I really appreciate the positive feedback. I\'ve loved contributing to the team. That said, I\'d like to talk about that raise a bit more, because based on my added responsibilities, I believe something closer to 10% would really reflect the value I\'m bringing.', 'Acknowledges, then states a clear, reasoned request.'],
      [A, 'I understand where you\'re coming from. That 10% raise is above our usual range. Can you help me understand how you arrived at that number?'],
      [R, 'Absolutely. Over the past year, I\'ve taken on a lot of extra responsibilities, things like project management, mentoring new hires and even cutting down development time. I\'ve also looked at market rates, and typically someone in my role would see about an 8 to 12% increase. That\'s where I\'m coming from.', 'Evidence: contribution plus market data.'],
      [A, 'That\'s a strong case. I\'ll need to discuss it with HR, but I can advocate for a higher adjustment. If we can\'t meet 10% right away, would other forms of compensation interest you?'],
      [R, 'I\'d definitely be open to discussing that. My main priority is having a salary that reflects my contributions, but I\'m open to seeing what else might be on the table after you chat with HR. Thanks for being willing to advocate.', 'Open to options without dropping the priority.'],
      [A, 'Absolutely. I\'ll get back to you by next week. Thanks for bringing this up so professionally.'],
      [R, 'You\'re very welcome, and I appreciate you taking it seriously. Looking forward to hearing from you next week.'],
    ],
    note: 'Alex becomes Riley\'s advocate. Both the outcome and the relationship move forward.',
  },
}

const Y = 'You'
export const strategyScenes = {
  avoiding: {
    condition: 'Low stakes, and the relationship isn\'t a priority right now (or it\'s a bad time to engage).',
    scenario: 'The afternoon before a client deadline, a manager from another department you rarely work with wants to argue about whose team logo goes first on an internal slide.',
    lines: [['Manager', 'Before we wrap up, I want to settle the logo order on the internal slide. Our team did most of the data work, so ours should go first.'], [Y, '(calm) I don\'t think that\'s worth our time today. Let\'s leave the slide as it is and get the client deliverable out.'], ['Manager', 'It\'ll only take a minute. People do notice whose name comes first.'], [Y, '(friendly, firm) It\'s an internal slide, so it won\'t change anything for the client. I\'d rather keep everyone on the deadline.'], ['Manager', 'Fine. It can stay as it is.']],
    note: 'A trivial issue, with someone you rarely deal with, on the worst possible day. You step around it on purpose, so your time and energy go to what matters. Avoiding works only when the issue really is minor: an important issue you avoid usually comes back bigger.',
  },
  collaborating: {
    condition: 'High stakes for both sides, and maintaining a long-term relationship is crucial.',
    scenario: 'You\'re a team lead working with a colleague on a cross-functional product launch.',
    lines: [[Y, 'We need to finalise the user testing by next week, but my team is already maxed out.'], ['Colleague', 'Same here. We\'re racing to finish the UI designs.'], [Y, '(exploring options) What if we bring in two interns to handle documentation while we reassign staff for testing and design?'], ['Colleague', 'That could work. And if we adjust the internal milestones by three days, we can catch up without burning out the team.'], [Y, 'Perfect. Let\'s pitch the new timeline together.']],
    note: 'Shared problem, joint solution: trust and creativity deepen the working relationship.',
  },
  accommodating: {
    condition: 'Low personal stake in the issue, but the relationship is valuable or you\'re building goodwill.',
    scenario: 'A senior mentor asks for help organising a team event.',
    lines: [['Mentor', 'Can you take charge of organising the team offsite?'], [Y, 'Honestly, it\'s not my strong suit, but I\'d be happy to support however I can.'], ['Mentor', 'Really appreciate that. It\'s great to know I can count on you.'], [Y, 'No problem. I\'ll start planning and loop you in for final decisions.']],
    note: 'You yield because it\'s not a core concern for you, and the relationship matters more.',
  },
  compromising: {
    condition: 'Moderate importance of outcome and relationship. Or, time is limited.',
    scenario: 'You\'re negotiating meeting ownership with a peer.',
    lines: [[Y, 'I\'ve been running the client call for three months straight. It\'s your turn.'], ['Peer', 'I\'ve got a packed week. Can we swap next month instead?'], [Y, 'How about we co-host this one, and you take full lead next time?'], ['Peer', 'Deal.']],
    note: 'Quick, balanced solution: both sides give a little to maintain momentum and fairness.',
  },
  competing: {
    condition: 'High stakes for you, but the relationship is not critical or long-term.',
    scenario: 'You\'re a freelance consultant negotiating with a new client over a one-time project budget.',
    lines: [['Client', 'We want you to handle the data overhaul, but we can only pay $3,000.'], [Y, 'My rate for a project of that scope is $4,500. The value you\'ll gain in data efficiency will return far more than that.'], ['Client', 'That\'s above our budget.'], [Y, '(firm) Then I can remove analytics and automation from the package. Otherwise, we stick with the $4,500.'], ['Client', 'Alright, let\'s go with your full package.']],
    note: 'You win the deal through firmness, because the relationship isn\'t the priority: your value is.',
  },
}
