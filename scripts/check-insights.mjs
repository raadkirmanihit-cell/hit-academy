// Checks HIT Mentor's insight library (src/coach/insights.js) against the copyright and style rules.
//   node scripts/check-insights.mjs
// Fails (exit 1) on any problem, so it can run before every change to the cards.
import { CARDS as BOOK_CARDS, CULTURE_CARDS, SOURCES } from '../src/coach/insights.js'
const CARDS = [...BOOK_CARDS, ...CULTURE_CARDS]

// Authors' own branded names for techniques, and labels tied to one book. Cards use plain words or course terms.
const BANNED = [
  'accusation audit', 'tactical empathy', 'black swan', 'ackerman', 'late-night fm', 'fm dj', 'pre-suasion', 'presuasion',
  'privileged moment', 'system 1', 'system 2', 'wysiati', 'sticky eyes', 'epoxy eyes', 'flooding smile', 'hello old friend',
  'naked thank', 'word detective', 'click, whirr', 'click whirr', 'weapons of influence', 'never split the difference',
  'getting to yes', 'how to win friends', 'how to talk to anyone', 'thinking, fast and slow', 'kahneman', 'cialdini', 'voss',
  'carnegie', 'lowndes', 'fisher', 'ury', 'harvard negotiation', 'yesable', 'jujitsu', 'one-text',
  'culture map', 'when cultures collide', 'lewis', 'meyer', 'linear-active', 'multi-active', 'reactive',
]
const AMERICAN = /\b(color|behavior|organiz|recogniz|realiz|center|favor|honor|analyz|program\b|percent)\w*/i
const FIELDS = ['id', 'from', 'step', 'mod', 'ev', 'written', 'tags', 'idea', 'say', 'guard', 'fit']
const MAX_PER_BOOK = 15

const problems = []
const ids = new Set()
const perBook = {}
for (const c of CARDS) {
  const where = c.id || '(no id)'
  for (const f of FIELDS) if (!c[f]) problems.push(`${where}: missing ${f}`)
  if (ids.has(c.id)) problems.push(`${where}: duplicate id`)
  ids.add(c.id)
  if (!SOURCES[c.from]) problems.push(`${where}: unknown source ${c.from}`)
  if (!['H', 'I', 'T'].includes(c.step)) problems.push(`${where}: step must be H, I or T`)
  if (!/^M[1-7]$/.test(c.mod)) problems.push(`${where}: mod must be M1 to M7`)
  if (!['strong', 'mixed', 'practitioner'].includes(c.ev)) problems.push(`${where}: unknown evidence level ${c.ev}`)
  perBook[c.from] = (perBook[c.from] || 0) + 1
  // Everything the Mentor sees (the id, `from` and `study` fields stay internal or are research references).
  const text = [c.tags, c.idea, c.say, c.guard, c.fit].join(' ')
  const low = text.toLowerCase()
  for (const b of BANNED) if (new RegExp(`(^|[^a-z])${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(low)) problems.push(`${where}: uses "${b}"`)
  if (/[—–]/.test(text)) problems.push(`${where}: dash used as punctuation`)
  if (AMERICAN.test(text)) problems.push(`${where}: American spelling "${text.match(AMERICAN)[0]}"`)
  // Quotation marks in the idea are only for everyday phrases of a few words, never for passages.
  for (const q of c.idea.match(/"[^"]*"/g) || []) if (q.split(/\s+/).length > 4) problems.push(`${where}: quoted passage ${q}`)
  if (c.idea.length > 320) problems.push(`${where}: idea too long (${c.idea.length} characters); keep cards to one short idea`)
}
for (const [b, n] of Object.entries(perBook)) if (n > MAX_PER_BOOK) problems.push(`${b}: ${n} cards, more than ${MAX_PER_BOOK}`)

console.log(`${CARDS.length} cards: ${Object.entries(perBook).map(([b, n]) => `${b} ${n}`).join(', ')}`)
if (problems.length) {
  console.log(problems.map((p) => '- ' + p).join('\n'))
  process.exit(1)
}
console.log('All cards pass the copyright and style checks.')
