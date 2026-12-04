// Company edition overlay for Module 6 (see apply.js).
// Anchoring a salary becomes anchoring a project price with a client.
export default {
  swaps: [
    ['You are negotiating your salary. Before you can speak, the employer says: "We were thinking €72,000." You know the role pays €82,000 to €90,000 in this market.', 'You are pricing a project for a client. Before you can speak, the client says: "We were thinking €72,000." You know projects like this cost €82,000 to €90,000 in this market.'],
    ['Say nothing, and accept that in salary talks the first offer is usually the final one, so there is little point in pushing back.', 'Say nothing, and accept that in price talks the first offer is usually the final one, so there is little point in pushing back.'],
    ['"Based on market research and my experience, professionals in this role typically earn between €82,000 and €90,000. I\'d like to position myself within that range."', '"Based on comparable projects, work of this scope typically costs between €82,000 and €90,000. I\'d expect ours to sit within that range."'],
  ],
  byLabel: {
    'Example: anchoring a salary conversation': {
      label: 'Example: anchoring a project price',
      cast: { You: { initials: 'YO', side: 'right' }, Client: { initials: 'CL' } },
      lines: [
        ['', 'You are pricing a project for a new client. You would be happy with €100,000.'],
        ['Client', 'So, what would a project like this cost?'],
        ['You', 'Based on comparable projects and the scope we discussed, work like this typically costs between €110,000 and €120,000. I\'d expect ours to sit within that range.', 'Set the first number, and frame it as reasonable with data.'],
        ['Client', 'That\'s a bit above what we had planned. We could look at €108,500.'],
        ['', 'Their counter now starts near €110,000, not below €100,000. Your anchor set the frame.'],
      ],
      note: 'Instead of asking for €100,000, you anchored at the market range. The client now perceives €110,000+ as a reasonable starting point.',
    },
  },
}
