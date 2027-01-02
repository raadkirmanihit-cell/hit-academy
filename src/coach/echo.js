// Spotting an "echo": a spoken turn that is really the other side's own words coming back, not the
// learner's. That happens when the speech service is given a near-silent recording (it can then write
// out the words it was given as context) or when the microphone picks up the character's voice.
// Shared by the browser (Coach.jsx) and the server (api/_transcribe.js, api/practice.js).

const words = (s) => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9€\s]/g, ' ').split(/\s+/).filter(Boolean)
// Sounds and fillers carry no content, so they are left out of the comparison.
const FILL = new Set(['um', 'umm', 'uhm', 'uh', 'uhh', 'erm', 'er', 'hmm', 'hm', 'mm', 'mmm', 'ah', 'aah', 'ahh', 'oh'])

// Mirroring (repeating the other side's exact words back to them) is taught in the course, so it must
// always get through (Raad, 2 January 2027: a word-for-word mirror of Alex was held back as an echo).
// The microphone only opens once the character has finished speaking, so a real echo is the whole line
// coming back (or the speech service writing back what it was given), never a part of it.
//
// isEcho(text, line): true only when text is, word for word, practically all of the character's line:
// at least 8 words, at least 80 % of the turn copied from the line in the same order, and the copied part
// covering at least 90 % of the line. Mirroring a few words, a phrase or a whole sentence always passes.
//
// { part: true }: for text the learner never says (the speech service's own example sentences): 80 %
// of at least 8 words copied from it is enough.
export function isEcho(text, source, { part = false } = {}) {
  const t = words(text).filter((w) => !FILL.has(w)), s = words(source).filter((w) => !FILL.has(w))
  if (t.length < 8 || s.length < 4) return false
  const grams = new Set()
  for (let i = 0; i + 3 < s.length; i++) grams.add(s.slice(i, i + 4).join(' '))
  let hit = 0, all = 0
  const copied = new Array(t.length).fill(false)
  for (let i = 0; i + 3 < t.length; i++) {
    all++
    if (grams.has(t.slice(i, i + 4).join(' '))) { hit++; for (let k = i; k < i + 4; k++) copied[k] = true }
  }
  if (!all || hit / all < 0.8) return false
  if (part) return true
  return copied.filter(Boolean).length >= Math.max(8, Math.ceil(s.length * 0.9))
}
