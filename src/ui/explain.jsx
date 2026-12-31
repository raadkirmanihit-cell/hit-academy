// Answer explanations (Raad, 2026-12-04): no "Correct." or "Right:" at the start, just "Explanation:"
// followed by the reason. The colours and ticks already show whether the answer was right.
const VERDICT = /^(Correct|Right|Exactly|Not quite|Incorrect|Wrong|Richtig|Genau|Nicht ganz|Falsch)[.:!]\s+/

export function explanationText(fb) {
  const t = String(fb || '').trim().replace(VERDICT, '')
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : ''
}

export function Explanation({ fb }) {
  const t = explanationText(fb)
  return t ? <><b>Explanation:</b> {t}</> : null
}
