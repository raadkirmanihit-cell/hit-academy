// Keep report text short without ever stopping mid-sentence (Raad, 2026-12-13: an empathy
// explanation ended "...kept it from"). If the text is over the limit, cut at the last full
// sentence that fits. A single sentence longer than the limit is kept whole up to a hard ceiling,
// and only past that is it shortened at a word with an ellipsis.
const END = /[.!?](["'”’)\]]*)(?=\s|$)/g

export function clipSentences(text, max = 400, ceiling = 900) {
  const t = String(text || '').replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  let cut = 0
  for (const m of t.matchAll(END)) {
    const end = m.index + m[0].length
    if (end > max) break
    cut = end
  }
  if (cut) return t.slice(0, cut)
  if (t.length <= ceiling) return t
  return t.slice(0, t.lastIndexOf(' ', ceiling - 1)).replace(/[\s,;:]+$/, '') + '…'
}

// For reports saved before this fix: drop a dangling half sentence at the end, if the text
// has at least one full sentence before it.
export function dropFragment(text) {
  const t = String(text || '').trim()
  if (!t || /[.!?…]["'”’)\]]*$/.test(t)) return t
  let cut = 0
  for (const m of t.matchAll(END)) cut = m.index + m[0].length
  return cut ? t.slice(0, cut) : t
}
