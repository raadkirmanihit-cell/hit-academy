// German trial (admins only): the words on the lesson screens that come from the app itself rather than from
// the module's content (buttons, labels, the drawn diagrams, the H.I.T. Method page, the skill check).
// For the trial these are swapped on screen, text by text, from src/content/de/ui.json. A finished German
// version would put them in the screens' own code; this keeps the trial out of every screen's code.
import { useEffect } from 'react'

// Texts built from numbers or names.
const PATTERNS = [
  [/^(\d+) of (\d+) placed$/, '$1 von $2 platziert'],
  [/^(\d+) of (\d+) correct$/, '$1 von $2 richtig'],
  [/^(\d+) of (\d+) answered$/, '$1 von $2 beantwortet'],
  [/^Done: (\d+) of (\d+) best responses$/, 'Fertig: $1 von $2 besten Reaktionen'],
  [/^· (\d+) of (\d+)$/, '· $1 von $2'],
  [/^(\d+) of (\d+)$/, '$1 von $2'],
  [/^Relationship with (.+)$/, 'Beziehung zu $1'],
  [/^Not quite\. You need (\d+) correct to pass\.$/, 'Nicht ganz. Zum Bestehen brauchen Sie $1 richtige Antworten.'],
  [/^You need (\d+) correct answers to pass\. Review the feedback below, revisit the lessons, and try again\.$/, 'Zum Bestehen brauchen Sie $1 richtige Antworten. Lesen Sie das Feedback unten, wiederholen Sie die Lektionen und versuchen Sie es erneut.'],
  [/^Time pressure: (low|medium|high)\. If you had to decide now, (\w+) would fit better\.$/, (m, l, s) => `Zeitdruck: ${LEVEL[l]}. Müssten Sie jetzt entscheiden, würde ${STRAT[s] || s} besser passen.`],
  [/^Time pressure: high\. With more time, (\w+) would fit better\.$/, (m, s) => `Zeitdruck: hoch. Mit mehr Zeit würde ${STRAT[s] || s} besser passen.`],
  [/^Time pressure: (low|medium|high)\. It doesn't change the choice here(, but keep the talk short and focused)?\.$/, (m, l, k) => `Zeitdruck: ${LEVEL[l]}. An der Wahl ändert das hier nichts${k ? ', aber halten Sie das Gespräch kurz und fokussiert' : ''}.`],
]
const LEVEL = { low: 'gering', medium: 'mittel', high: 'hoch' }
const STRAT = { competing: 'Konkurrieren', collaborating: 'Kooperieren', compromising: 'Kompromisse schließen', avoiding: 'Vermeiden', accommodating: 'Entgegenkommen' }

let dict = null
const loadDict = () => (dict ? Promise.resolve(dict) : import('./ui.json').then((m) => (dict = m.default || m)))

function swap(node) {
  const raw = node.nodeValue
  const text = raw.trim()
  if (!text || !/[A-Za-z]/.test(text)) return
  let out = Object.prototype.hasOwnProperty.call(dict, text) ? dict[text] : null
  if (out == null) for (const [re, to] of PATTERNS) if (re.test(text)) { out = text.replace(re, to); break }
  if (out == null || out === text) return
  const lead = raw.match(/^\s*/)[0], tail = raw.match(/\s*$/)[0]
  node.nodeValue = lead + out + tail
}

function swapAll(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let n
  while ((n = w.nextNode())) swap(n)
  // Hints inside empty text boxes.
  const boxes = [...(root.matches?.('[placeholder]') ? [root] : []), ...root.querySelectorAll('[placeholder]')]
  for (const el of boxes) {
    const p = el.getAttribute('placeholder')
    if (Object.prototype.hasOwnProperty.call(dict, p)) el.setAttribute('placeholder', dict[p])
  }
}

// Swaps the app's own English words inside `ref` while `on` is true, including text that appears later.
export function useGermanDom(ref, on) {
  useEffect(() => {
    const root = ref.current
    if (!on || !root) return
    let obs = null, live = true
    loadDict().then(() => {
      if (!live) return
      swapAll(root)
      obs = new MutationObserver((list) => {
        for (const m of list) {
          if (m.type === 'characterData') swap(m.target)
          else m.addedNodes.forEach((n) => (n.nodeType === 3 ? swap(n) : n.nodeType === 1 && swapAll(n)))
        }
      })
      obs.observe(root, { subtree: true, childList: true, characterData: true })
    }, () => {})
    return () => { live = false; obs?.disconnect() }
  }, [ref, on])
}
