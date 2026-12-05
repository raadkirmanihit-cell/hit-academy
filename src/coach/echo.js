// Spotting an "echo": a spoken turn that is really the other side's own words coming back, not the
// learner's. That happens when the speech service is given a near-silent recording (it can then write
// out the words it was given as context) or when the microphone picks up the character's voice.
// Shared by the browser (Coach.jsx) and the server (api/_transcribe.js, api/practice.js).

const words = (s) => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9€\s]/g, ' ').split(/\s+/).filter(Boolean)
// Sounds and fillers carry no content, so they are left out of the comparison.
const FILL = new Set(['um', 'umm', 'uhm', 'uh', 'uhh', 'erm', 'er', 'hmm', 'hm', 'mm', 'mmm', 'ah', 'aah', 'ahh', 'oh'])

// True when most of text (at least 6 words) is copied from source, word for word. A learner who mirrors
// a few words or quotes one phrase inside their own answer is never caught: at least 60 % of the turn
// has to be the other side's words, in the same order.
export function isEcho(text, source) {
  const t = words(text).filter((w) => !FILL.has(w)), s = words(source).filter((w) => !FILL.has(w))
  if (t.length < 6 || s.length < 4) return false
  const grams = new Set()
  for (let i = 0; i + 3 < s.length; i++) grams.add(s.slice(i, i + 4).join(' '))
  let hit = 0, all = 0
  for (let i = 0; i + 3 < t.length; i++) { all++; if (grams.has(t.slice(i, i + 4).join(' '))) hit++ }
  return all > 0 && hit / all >= 0.6
}
