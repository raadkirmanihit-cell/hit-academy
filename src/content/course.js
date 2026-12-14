// Course catalogue. Each module listed here appears on the dashboard and sales page.
// A module becomes available as soon as its content file is registered in ./index.js.
export const course = {
  id: 'hit-negotiation',
  title: 'Negotiation & Conflict Resolution',
  displayName: 'Conflict Resolution & Negotiation', // the name shown on the student dashboard
  tagline: 'Master difficult conversations when the stakes are high',
  author: 'Human Interactions Translated',
  org: 'Human Interactions Translated',
  orgShort: 'H.I.T.',
  // Prices live in pricing.js (€340 for all 7 modules, €62 per module).
  product: { id: 'hit-negotiation-selfpaced', name: 'Self-paced course, lifetime access', price: 204, currency: 'EUR' },
  certificate: {
    // 'all' = every module below must be complete (use this in production).
    // 'all-published' = only modules released so far (useful while modules are still arriving).
    requires: 'all',
    // Also needed: one passed Arena role-play at each of these levels (pass mark in coach/scoring.js).
    practiceLevels: ['Beginner', 'Intermediate', 'Advanced'],
    signatory: 'Raad Kirmani',
    signatoryRole: 'Founder, Human Interactions Translated',
    // Course length printed on the certificate (same figure as the landing page). Not CPD hours.
    hours: 15,
    // Accreditation badge on the certificate. Keep null until the accreditation is granted in writing
    // (never claim it before). When granted, put the official logo file in public/img/brand/ and fill in:
    // { logo: 'img/brand/accreditation.webp', title: 'CPD accredited', detail: 'Provider no. 00000 · 15 CPD hours' }
    accreditation: null,
    // Address printed in every certificate's QR code, so it keeps working wherever the app is hosted.
    // Test and preview sites (localhost, vercel.app previews) use their own address instead.
    verifyDomain: 'https://academy.humaninteractionstranslated.com',
  },
  modules: [
    { id: 'm1', number: 1, title: "The Negotiator's Blueprint", subtitle: 'Behaviour, Style vs Strategies & Adaptability' },
    { id: 'm2', number: 2, title: 'The Voice of Influence', subtitle: 'Mastering Strategic Empathy Through Emotional Intelligence' },
    { id: 'm3', number: 3, title: 'The Silent Advantage', subtitle: 'Reading the Unspoken Yes, No and Pause' },
    { id: 'm4', number: 4, title: 'Break the Stalemate', subtitle: 'From Positional Power to Principled Progress' },
    { id: 'm5', number: 5, title: 'Win Before You Begin', subtitle: 'The Ultimate Preparation Framework' },
    { id: 'm6', number: 6, title: 'Shape Their Reality', subtitle: 'The Psychology of Perception' },
    { id: 'm7', number: 7, title: 'From Resistance to Resolution', subtitle: 'Mastering Objections with Integrity' },
  ],
}
