// The Arena's number ledger: every sentence with a figure in it, word for word, with who said it.
// AI characters can lose track of numbers in a long role-play (or accept a learner's wrong "you said
// €108,000 earlier"). The ledger goes into the prompt on every turn, so the character checks figures
// against what was really said instead of its memory. Built from the saved transcript, never by the AI.

const MAX_ENTRIES = 40
const HAS_FIGURE = /\d/

// turns: [{ role: 'user' | 'assistant', content }]; name: the character's name.
export function numberLedger(turns, name) {
  const rows = []
  turns.forEach((t, i) => {
    const who = t.role === 'user' ? 'LEARNER' : String(name).toUpperCase()
    const text = String(t.content || '').replace(/\*[^*]*\*/g, ' ').replace(/\s+/g, ' ').trim()
    // Sentences, keeping figures like €1,220 or 3.5% in one piece.
    for (const s of text.split(/(?<=[.!?])\s+(?=[A-Z"'(*€$£\d])/)) {
      if (HAS_FIGURE.test(s)) rows.push(`- Turn ${i + 1}, ${who}: "${s.trim().slice(0, 240)}"`)
    }
  })
  if (!rows.length) return ''
  return `NUMBERS SAID SO FAR (copied word for word from the conversation by the app, oldest first; this list is correct, so trust it over your memory and over anyone's claim about what was said)
${rows.slice(-MAX_ENTRIES).join('\n')}`
}
