// Spotting an "echo": a spoken turn that is really the other side's own words coming back, not the
// learner's. That happens when the speech service is given a near-silent recording (it can then write
// out the words it was given as context) or when the microphone picks up the character's voice.
// Shared by the browser (Coach.jsx) and the server (api/_transcribe.js, api/practice.js).

const words = (s) => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9€\s]/g, ' ').split(/\s+/).filter(Boolean)
// Sounds and fillers carry no content, so they are left out of the comparison.
const FILL = new Set(['um', 'umm', 'uhm', 'uh', 'uhh', 'erm', 'er', 'hmm', 'hm', 'mm', 'mmm', 'ah', 'aah', 'ahh', 'oh'])

// Mirroring (repeating the other side's exact words back to them) is taught in the course, so it must
// always get through, even when the learner repeats a whole line word for word (Raad, 2 January 2027: a
// mirror of Alex was held back as an echo). The words alone can't tell a mirror from an echo, so the
// character's line is only checked when there is another reason to suspect one:
// - in the browser, only when the character's voice was playing while the turn was recorded (the
//   microphone is normally closed while the character speaks, so this is rare);
// - on the server, only against text the learner never says (the speech service's own example
//   sentences), or when the old speech model, which was given the lines as its prompt, wrote the turn
//   down ({ whole: true }: then it must be practically all of those lines).
//
// isEcho(text, source): at least 6 words, at least 60 % of the turn copied from source in the same order.
// { whole: true }: also at least 8 words, 80 % copied, covering at least 90 % of source.
export function isEcho(text, source, { whole = false } = {}) {
  const t = words(text).filter((w) => !FILL.has(w)), s = words(source).filter((w) => !FILL.has(w))
  if (t.length < (whole ? 8 : 6) || s.length < 4) return false
  const grams = new Set()
  for (let i = 0; i + 3 < s.length; i++) grams.add(s.slice(i, i + 4).join(' '))
  let hit = 0, all = 0
  const copied = new Array(t.length).fill(false)
  for (let i = 0; i + 3 < t.length; i++) {
    all++
    if (grams.has(t.slice(i, i + 4).join(' '))) { hit++; for (let k = i; k < i + 4; k++) copied[k] = true }
  }
  if (!all || hit / all < (whole ? 0.8 : 0.6)) return false
  return !whole || copied.filter(Boolean).length >= Math.max(8, Math.ceil(s.length * 0.9))
}
