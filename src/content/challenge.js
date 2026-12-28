// The scholarship challenge on the main website (Raad, 27-28 December 2026). One spoken role-play with
// Alex; half the score is a scholarship on the complete course. See api/_challenge.js.
export const CHALLENGE = {
  scenarioId: 'colleague', // Beginner: "The frustrated colleague" (Alex)
  limit: 15,               // replies from the person (Raad: 15, no extra time)
  warnAt: 13,              // "2 replies left" from here
  minReplies: 5,
  minutes: 15,             // from the first reply, in one sitting; the clock runs on if the tab closes (Raad 28 Dec)           // fewer can't be marked fairly (the Beginner minimum in the course)
  maxPercent: 50,          // half of 100 points (Raad: max 50%)
  days: 7,                 // the scholarship can be used for 7 days
}
