// Company edition overlay for Module 7 (see apply.js).
// Salary and job offer scripts become supplier, client and contract scripts. The coaching notes
// (third element of a line) stay as they are wherever the move is the same.

// Replaces speakers and words line by line, keeping each line's coaching note.
const relines = (node, lines) => node.lines.map((l, i) => (lines[i] ? [lines[i][0], lines[i][1], ...(l[2] ? [l[2]] : [])] : l))
const you = { initials: 'YO', side: 'right' }

export default {
  swaps: [
    ['real-world scripts from salary talks, vendor deals, client meetings and the workplace', 'real-world scripts from budget talks, vendor deals, client meetings and the workplace'],
    ['An ultimatum in a salary negotiation, a threat from a long-term client', 'An ultimatum in a contract renewal, a threat from a long-term client'],
    // Practice questions
    ['The employer offers $58,000. You know the market range is $72,000 to $78,000.', 'A client offers €58,000 for a contract. You know the market range is €72,000 to €78,000.'],
    ['"How about $62,000?"', '"How about €62,000?"'],
    ['"That\'s insulting. With my experience, I\'m not even going to respond to a number like that, and frankly I\'m surprised you\'d open there."', '"That\'s insulting. With our track record, I\'m not even going to respond to a number like that, and frankly I\'m surprised you\'d open there."'],
    ['"Market benchmarks for this role run from $72,000 to $78,000. Can you walk me through how you arrived at $58,000?"', '"Market benchmarks for this kind of contract run from €72,000 to €78,000. Can you walk me through how you arrived at €58,000?"'],
    ['A "dealbreaker" job title that is suddenly fine once remote work is approved.', 'A "dealbreaker" demand for on-site support that is suddenly fine once a price freeze is approved.'],
    ['The HR manager is tough; the hiring manager is warm and promises to "explore options with HR".', 'The procurement manager is tough; the operations director is warm and promises to "explore options with procurement".'],
    ['"I appreciate both viewpoints. Could we review the approved compensation band, and get everyone needed for this decision in the room?"', '"I appreciate both viewpoints. Could we review the approved budget for this service, and get everyone needed for this decision in the room?"'],
  ],
  byLabel: {
    // Two scenes share this label: good cop / bad cop, and the lowball.
    'Example: salary negotiation (employer vs. candidate)': (n) => {
      if (n.lines[0][0] === 'HR Manager (bad cop)') {
        const B = 'Procurement manager (bad cop)', G = 'Operations director (good cop)'
        return { ...n, label: 'Example: a contract renewal (client vs. supplier)',
          cast: { [B]: { initials: 'PM' }, [G]: { initials: 'OD' }, You: you },
          lines: relines(n, [
            [B, 'Our budget is firm. €92,000 is the ceiling for the renewal.'],
            [G, 'I know that\'s tight, but we really want to keep working with you. Let\'s see what\'s possible.'],
            ['You', 'We were hoping for €100,000.'],
            [G, 'I\'ll speak with procurement and explore options.'],
            [B, 'We might allow a small one-off payment if you sign today, but the annual price won\'t change.'],
            [G, 'That could be a path.'],
            ['You', 'I appreciate the range of viewpoints you both bring to the process. To evaluate the offer properly, could we review the approved budget for this service? Working from the actual data rather than tone will help me understand the full picture.'],
          ]),
          note: 'You never react to the "nice" or the "tough" voice. The conversation moves to the facts.' }
      }
      if (n.lines[0][0] === 'Employer') {
        return { ...n, label: 'Example: a lowball from a client', cast: { Client: { initials: 'CL' }, You: you },
          lines: relines(n, [
            ['Client', 'We can offer you €58,000 for the contract.'],
            ['', 'You know the market rate is about €75,000.'],
            ['You', 'I appreciate the offer. I want to make sure we\'re both working from accurate data. According to current market benchmarks for this kind of contract, prices typically range from €72,000 to €78,000.'],
            ['You', 'Can you walk me through how you arrived at the €58,000 figure?'],
            ['Client', 'Well… budget constraints, mostly.'],
            ['You', 'Understood. Before we finalise anything, let\'s align on industry benchmarks so we\'re on the same page regarding fair market value.'],
          ]) }
      }
      return n
    },
    'Example 1: an ultimatum in a salary negotiation': (n) => ({ ...n, label: 'Example 1: an ultimatum in a contract renewal',
      cast: { Procurement: { initials: 'PR' }, You: you },
      lines: relines(n, [
        ['Procurement', 'The renewal is €95,000. That\'s our final number. Take it or leave it.'],
        ['You', 'I appreciate that you\'ve worked within your constraints. Just to be clear, is that truly your firm and final position, or is there flexibility based on volume or service levels?'],
        ['Procurement', 'No, that\'s it.'],
        ['You', 'Thank you. What happens if we can\'t accept that number? Is there an alternative structure (contract length, payment terms or a review date) that we could explore?'],
        ['Procurement', 'We might be able to adjust the payment terms.'],
        ['You', 'Understood. We do have other clients in the pipeline, so we\'re prepared to put our capacity there if the price needs to stay fixed. But if we can create a structure that reflects value more accurately, I\'m very open to continuing this discussion.'],
      ]),
      note: 'The "final" number turned out to have room around it: different payment terms.' }),
    'The bogey in action: a high-pressure job negotiation': (n) => {
      const S = 'Account manager'
      return { ...n, label: 'The bogey in action: a high-pressure supplier negotiation', cast: { [S]: { initials: 'AM' }, You: you },
        lines: relines(n, [
          ['', 'You\'re buying a service from a supplier. Your real priority is a 12-month price freeze. The service level is already acceptable. You introduce a bogey: on-site support.'],
          ['You', 'We need on-site support included. That\'s extremely important to us.'],
          [S, 'On-site support? We usually just offer remote support. Why is that a dealbreaker?'],
          ['You', 'It directly affects how quickly our teams can work. Without it, this contract doesn\'t make sense for us long-term.'],
          [S, 'On-site visits are tightly controlled here. That could be difficult.'],
          ['You', 'Then I\'m not sure this offer works. We\'ve turned down suppliers before over this exact issue.'],
          [S, 'What if we added extra training days instead?'],
          ['You', 'No. On-site support matters more than training in this case.'],
          ['', 'Silence. You let it sit.'],
          [S, 'Okay… hypothetically, if we could get close on on-site support, what else would need to work?'],
          ['You', 'If you froze the price for 12 months, we could be flexible on on-site support.'],
          [S, 'A price freeze is a bigger lift than on-site support.'],
          ['You', 'Understood. Then on-site support remains non-negotiable.'],
          [S, '…Let me check with my director.'],
          ['', 'Later.'],
          [S, 'We can approve a 12-month price freeze. Support will stay remote.'],
          ['You', 'That works for us.'],
        ]) }
    },
    'Example 2: a late condition in a job offer': (n) => ({ ...n, label: 'Example 2: a late condition in a supplier deal',
      cast: { Client: { initials: 'CL' }, You: you },
      lines: relines(n, [
        ['', 'You and a new client have agreed on price, scope and start date. The deal feels settled.'],
        ['Client', 'Before we send the contract, you\'ll need to agree to 90-day payment terms instead of 30.'],
        ['You', 'That\'s new.'],
        ['Client', 'It\'s standard for us. It shouldn\'t be a big deal.'],
        ['You', 'This changes what we agreed to. We need to talk through what it would really mean for us.'],
        ['Client', 'We\'ve already agreed on everything. Why are you backing out now?'],
        ['You', 'I\'m not backing out. I\'m saying I can\'t accept something this significant without reviewing it. If it\'s a requirement, we need to revisit the rest of the deal or rethink it.'],
        ['Client', '…Okay. Let\'s discuss it.'],
      ]) }),
    // The H.I.T. Method worked example follows Riley's deadline talk from the company Module 1.
    'The H.I.T. Method in action': (n) => (n.reveal !== 'See a worked example: Riley\'s pay review' ? n : { ...n,
      reveal: 'See a worked example: Riley\'s deadline talk',
      intro: 'Riley and Alex from Module 1, Lesson 2. Alex asks for the launch three weeks earlier, and Riley uses all three stops in one short conversation.',
      lines: [
        ['Alex', 'Riley, leadership wants the launch three weeks earlier. Same team. That\'s the decision.'],
        ['', 'Riley feels the pull to say "OK, we\'ll manage" and end the discomfort. That is the short cut.'],
        ['Riley', 'Thanks for telling me. Let me think about that for a second.', 'Hold: a pause and one slow breath. Riley already knows the team\'s capacity, the open defects and the two weeks testing needs, and keeps the fallback (a contractor) private for now.'],
        ['Riley', 'What has to be ready on the new date? And what is driving it?', 'Inquire: two calibrated questions, then silence. Riley asks before proposing anything.'],
        ['Alex', 'A client demo. They want to see the new features. The rest can wait, but the date can\'t move.'],
        ['Riley', 'That helps. The three features the client will see can be ready and tested by then. What would it take to release those first, and the rest on the original date?', 'Translate: a new option built on what Riley just learned, backed by evidence.'],
        ['Alex', 'I\'d have to make the case to leadership.'],
        ['Riley', 'Would it be unreasonable to agree that you take the two-stage plan to leadership by Wednesday, and we meet again on Thursday?', 'Translate: a no-oriented question that ends with what, by when and who: a real commitment, not a polite yes.'],
      ],
      note: 'The client demo was real. The short cut would have ended the conversation there. Holding, inquiring and translating found that only part of the launch had to move.' }),
  },
}
