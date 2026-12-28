// Course words the Arena feedback may use, each with a short plain description and the module that teaches
// it. The scholarship challenge report shows the ones that appear in a visitor's feedback, because they
// haven't taken the course (Raad, 28 Dec 2026). British English, no dashes.
export const FEEDBACK_TERMS = [
  { term: 'Transparent assertiveness', match: /transparent(ly)? assertive(ness)?/i, m: 1, say: 'Saying openly what you think and need, calmly and without hiding your reasons.' },
  { term: 'Calm assertiveness', match: /calm assertive(ness)?/i, m: 1, say: 'Standing firm on what matters while keeping your tone steady and friendly.' },
  { term: 'Label', match: /\blabel(s|led|ling)?\b|labell?ing/i, m: 2, say: 'Naming the feeling you notice, such as "It sounds like you feel overlooked", so the other person feels understood.' },
  { term: 'Verbal mirror', match: /\bmirror(s|ed|ing)?\b/i, m: 2, say: 'Repeating the last few key words someone said, as a question, so they keep talking and explain more.' },
  { term: 'Strategic empathy', match: /strategic empathy/i, m: 2, say: 'Showing you understand how the other side sees things, without having to agree with them.' },
  { term: 'Allegation Assessment', match: /allegation assessment/i, m: 2, say: 'Saying the criticism they might have of you before they do, which takes the sting out of it.' },
  { term: 'Midnight voice', match: /midnight voice/i, m: 2, say: 'A slow, low, calm voice that lowers the tension in the room.' },
  { term: 'Self-regulation', match: /self-regulat/i, m: 2, say: 'Noticing your own rising emotions and calming yourself before you reply.' },
  { term: 'Counterfeit yes', match: /counterfeit yes/i, m: 3, say: 'A "yes" said just to end the pressure, with no real commitment behind it.' },
  { term: 'Commitment yes', match: /commitment yes/i, m: 3, say: 'A real "yes" with a clear what, who and when, so it actually happens.' },
  { term: 'No-oriented question', match: /no-oriented/i, m: 3, say: 'A question that is easy to answer with "no", such as "Is it a bad idea to...?", which makes people feel safe.' },
  { term: 'Strategic silence', match: /strategic (silence|pause)|\bpause\b|\bsilence\b/i, m: 3, say: 'Pausing on purpose after a key point, so the other person fills the gap and you hear more.' },
  { term: 'Interests behind positions', match: /\binterests?\b|\bpositions?\b/i, m: 4, say: 'A position is what someone demands; the interest is why they want it. Solutions come from the why.' },
  { term: 'Objective criteria', match: /objective criteria/i, m: 4, say: 'Using fair outside standards, such as market rates or rules, instead of a battle of wills.' },
  { term: 'BATNA', match: /\bBATNA\b|walk-away/i, m: 5, say: 'Your best alternative if there is no deal: your backup plan, which tells you when to walk away.' },
  { term: 'Anchoring', match: /\banchor(s|ed|ing)?\b/i, m: 6, say: 'The first number or idea on the table pulls the whole conversation towards it.' },
  { term: 'Calibrated question', match: /calibrated question/i, m: 6, say: 'An open "how" or "what" question that gets the other side solving your problem with you.' },
  { term: 'Red herring', match: /red herring/i, m: 7, say: 'Changing the subject to pull the talk away from the real issue.' },
  { term: 'Strawman', match: /straw ?man/i, m: 7, say: 'Twisting what you said into something more extreme, then arguing against that instead.' },
]
