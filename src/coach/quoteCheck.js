// Every quote must be something that was really said (Raad, 28 December 2026: "it has to be the quotes that
// people say. It cannot just make up stuff."). Used by the course Arena (api/practice.js) and the
// scholarship challenge (api/_challenge.js) after the AI marking, so nothing in a report puts words in
// someone's mouth. Pure functions: node scripts/arena-eval/quote-check-test.mjs
//
// 1. Marks: a skill marked 3 or more needs the learner's own words as evidence. Every quoted part of the
//    evidence must be in the talk, and at least one must be the learner's. Otherwise the mark is capped
//    at 2 (credit needs proof; a low mark for what was missing needs only a reason).
// 2. Written feedback: any words in double quotes in the parts of the report that describe what happened
//    (the outcome, each skill's evidence and reason, strengths, the "worth reviewing" notes, the tactic
//    moments, the delivery note) must be in the talk. A sentence with a quote that isn't found is removed,
//    and an item left empty is dropped. Suggested wording for next time (the "say" lines, and sentences
//    with "try", "next time", "could", "instead" and the like) is advice, not a quote, so it is left alone.
//    Quotes of one or two words (course terms such as "strawman") are not checked.
import { SKILLS } from './scoring.js'

export const QUOTE_CHECK_VERSION = '2026-12-28'
export const PROOF_MIN = 3 // skill marks from here up need a verified quote

// Lower case, curly quotes made plain, punctuation dropped, spaces collapsed.
export const norm = (s) => String(s || '').toLowerCase()
  .replace(/[\u2018\u2019\u201B`´]/g, "'").replace(/[\u201C\u201D]/g, '"')
  .replace(/[^a-z0-9'\s]/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim()
const words = (s) => norm(s).split(' ').filter(Boolean)

// The parts of a text inside double quotes ("..." or “...”).
export const quotedParts = (text) => [...String(text || '').matchAll(/["\u201C]([^"\u201D]{2,})["\u201D]/g)].map((m) => m[1])
// The quoted parts, or the whole text when nothing is quoted (for evidence written without quote marks).
export function quotesIn(evidence) {
  const found = quotedParts(evidence)
  return found.length ? found : [String(evidence || '')]
}
// Quotes this short are course terms or single words, not quotes of the talk.
export const checkable = (q) => words(q).length >= 3

// True when the quote (3+ words) is in one of the lines: word for word, or with at least 85% of its words
// appearing in order in a single line (speech-to-text and the marker may tidy a word or two). An ellipsis
// joins parts that must each be found.
export function quoteFound(quote, lines) {
  const parts = String(quote || '').split(/\.\.\.|\u2026/).map(norm).filter((p) => p.split(' ').length >= 2)
  if (!parts.length || parts.join(' ').split(' ').length < 3) return false
  const ls = lines.map(norm)
  return parts.every((p) => ls.some((l) => l.includes(p) || inOrderShare(p.split(' '), l.split(' ')) >= 0.85))
}
function inOrderShare(ws, line) {
  let i = 0, hit = 0
  for (const w of ws) { const j = line.indexOf(w, i); if (j >= 0) { hit++; i = j + 1 } }
  return hit / ws.length
}
export const proven = (evidence, lines) => quotesIn(evidence).some((q) => quoteFound(q, lines))

const linesOf = (turns) => {
  const t = Array.isArray(turns) ? turns : []
  return { mine: t.filter((x) => x.role === 'user').map((x) => x.content), all: t.map((x) => x.content) }
}

// Evidence for a mark of 3+: every quoted part is in the talk, and at least one is the learner's.
export function evidenceProven(evidence, turns) {
  const { mine, all } = linesOf(turns)
  const qs = quotesIn(evidence)
  return qs.some((q) => quoteFound(q, mine)) && qs.filter(checkable).every((q) => quoteFound(q, all))
}

// One marking's skills, checked against the talk: marks of 3+ without proof are capped at 2.
export function proveSkills(marking, turns) {
  if (!marking || !Array.isArray(marking.skills)) return marking
  const skills = marking.skills.map((x) => {
    const n = Number(x?.score)
    if (!(n >= PROOF_MIN) || evidenceProven(x.evidence, turns)) return x
    return { ...x, score: 2, given: n, unproven: true }
  })
  return { ...marking, skills }
}

// Advice words: a sentence with one of these may quote wording to use next time.
const ADVICE = /\b(try|trying|next time|could|would|might|instead|such as|for example|for instance|e\.g\.|consider|perhaps|maybe|something like|a line like|words like|phrase like|you can say|say something)\b/i
const sentences = (text) => String(text || '').match(/[^.!?]+(?:[.!?]+["\u201D')\]]*|$)/g)?.map((s) => s.trim()).filter(Boolean) || []

// A text with every sentence whose quote isn't in the talk taken out. Returns { text, dropped }.
export function cleanQuotes(text, allLines) {
  const dropped = []
  if (!quotedParts(text).some(checkable)) return { text, dropped }
  const kept = sentences(text).filter((s) => {
    const bad = quotedParts(s).filter(checkable).filter((q) => !quoteFound(q, allLines))
    if (!bad.length || ADVICE.test(s.replace(/["\u201C][^"\u201D]*["\u201D]/g, ' '))) return true
    dropped.push(s)
    return false
  })
  return { text: kept.join(' '), dropped }
}

// The whole report checked: describing fields cleaned, items left empty dropped. Adds report.quoteCheck.
export function cleanFeedback(report, turns) {
  if (!report || typeof report !== 'object') return report
  const { all } = linesOf(turns)
  const dropped = []
  const fix = (field, text) => {
    if (typeof text !== 'string') return text
    const r = cleanQuotes(text, all)
    r.dropped.forEach((s) => dropped.push({ field, text: s.slice(0, 300) }))
    return r.text
  }
  const out = { ...report }
  if (typeof out.outcome === 'string') out.outcome = fix('outcome', out.outcome)
  if (Array.isArray(out.skills)) out.skills = out.skills.map((s) => (s ? { ...s, evidence: fix(`skills.${s.id}.evidence`, s.evidence), reason: fix(`skills.${s.id}.reason`, s.reason) } : s))
  if (Array.isArray(out.strengths)) out.strengths = out.strengths.map((s) => fix('strengths', s)).filter((s) => typeof s !== 'string' || s.trim())
  if (Array.isArray(out.review)) out.review = out.review.map((r) => (r ? { ...r, observed: fix('review.observed', r.observed) } : r)).filter((r) => !r || r.observed == null || String(r.observed).trim())
  if (Array.isArray(out.tactics)) out.tactics = out.tactics.map((t) => (t ? { ...t, moment: fix('tactics.moment', t.moment) } : t)).filter((t) => !t || t.moment == null || String(t.moment).trim())
  if (out.delivery && typeof out.delivery.reason === 'string') out.delivery = { ...out.delivery, reason: fix('delivery.reason', out.delivery.reason) }
  // A skill whose evidence was emptied has no proof any more: same cap as above.
  if (Array.isArray(out.skills)) out.skills = out.skills.map((s) => (s && s.score >= PROOF_MIN && !String(s.evidence || '').trim() ? { ...s, score: 2, given: s.score, unproven: true } : s))
  out.quoteCheck = { version: QUOTE_CHECK_VERSION, dropped }
  return out
}

// The marker's part, added to every marking prompt (Arena and challenge).
export const QUOTE_RULES = `

QUOTES (checked by the server). Words in double quotes anywhere in your report must be copied EXACTLY from the transcript, and only from it. For any skill you score 3 or higher, "evidence" must contain the learner's own words from a LEARNER line, inside double quotes: a 3 or more without such a quote is lowered to 2. Never put words in quotes that nobody said, and never shorten or reword a quote. Wording you suggest for next time goes in "say", or after "try" or "next time". Any sentence with a quote that is not in the transcript is removed from the report.`
