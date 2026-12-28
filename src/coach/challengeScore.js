// How the scholarship challenge turns markings into one score (Raad, 28 December 2026: "it cannot be that
// six messages with no agreement score 35 and fifteen score 45"). Pure functions, so the rules can be
// tested without the AI: node scripts/arena-eval/challenge-score-test.mjs
//
// 1. Proof: a skill marked 3 or more must quote the learner's own words, and the quote must really be in
//    what the learner said. Without proof the mark is capped at 2 (credit needs proof; low marks for
//    what was missing need only a reason). An agreement counts only when the marker quotes the other side
//    agreeing and the learner setting or confirming the plan, and both quotes are in the talk.
// 2. Several markings (three by default): each skill takes the middle mark, the agreement needs a
//    majority, and a skill whose marks are 2 or more points apart flags the result for a person to look at.
// 3. Outcome: the five skills give the score as in the course Arena. With no real agreement the score is
//    halved, so how well someone handled the talk still decides the order, and reaching the goal decides
//    the level. Length earns nothing on its own.
import { SKILLS, computeScore, band } from './scoring.js'

export const CHALLENGE_SCORING_VERSION = '2026-12-28'
export const PROOF_MIN = 3 // skill marks from here up need a verified quote
export const NO_AGREEMENT_FACTOR = 0.5
export const SPREAD_FLAG = 2 // marks this far apart on one skill flag the result for a human look

// Lower case, curly quotes and dashes made plain, punctuation dropped, spaces collapsed.
export const norm = (s) => String(s || '').toLowerCase()
  .replace(/[\u2018\u2019\u201B`´]/g, "'").replace(/[\u201C\u201D]/g, '"')
  .replace(/[^a-z0-9'\s]/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim()

// The quoted parts of a marker's evidence ("..." or “...”), or the whole text when nothing is quoted.
export function quotesIn(evidence) {
  const text = String(evidence || '')
  const found = [...text.matchAll(/["\u201C]([^"\u201D]{3,})["\u201D]/g)].map((m) => m[1])
  return found.length ? found : [text]
}

// True when the quote (3+ words) is in one of the lines: word for word, or with at least 85% of its words
// appearing in order in a single line (speech-to-text and the marker may tidy a word or two). An
// ellipsis in a quote joins parts that must each be found.
export function quoteFound(quote, lines) {
  const parts = String(quote || '').split(/\.\.\.|\u2026/).map(norm).filter((p) => p.split(' ').length >= 2)
  if (!parts.length || parts.join(' ').split(' ').length < 3) return false
  const ls = lines.map(norm)
  return parts.every((p) => ls.some((l) => l.includes(p) || inOrderShare(p.split(' '), l.split(' ')) >= 0.85))
}
function inOrderShare(words, line) {
  let i = 0, hit = 0
  for (const w of words) { const j = line.indexOf(w, i); if (j >= 0) { hit++; i = j + 1 } }
  return hit / words.length
}
export const proven = (evidence, lines) => quotesIn(evidence).some((q) => quoteFound(q, lines))

// One marking, checked against the talk. turns: [{ role: 'user' | 'assistant', content }].
export function checkMarking(marking, turns) {
  const mine = turns.filter((t) => t.role === 'user').map((t) => t.content)
  const theirs = turns.filter((t) => t.role !== 'user').map((t) => t.content)
  const given = new Map((Array.isArray(marking?.skills) ? marking.skills : []).map((x) => [x?.id, x]))
  const skills = SKILLS.map(({ id }) => {
    const x = given.get(id) || {}
    const n = Math.round(Number(x.score))
    const evidence = String(x.evidence || '').trim(), reason = String(x.reason || '').trim()
    if (!(n >= 1 && n <= 5) || !(evidence || (n <= 2 && reason))) return { id, score: null, evidence, reason }
    if (n < PROOF_MIN || proven(evidence, mine)) return { id, score: n, evidence, reason }
    return { id, score: 2, given: n, unproven: true, evidence, reason }
  })
  const p = marking?.agreement_proof || {}
  const agreement = marking?.agreement === true && proven(p.counterpart, theirs) && proven(p.learner, mine)
  return { ...marking, skills, agreement, agreementClaimed: marking?.agreement === true, conduct: marking?.conduct === 'abusive' ? 'abusive' : 'ok' }
}

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }

// Checked markings -> one report. Each skill is the middle mark of the markings that scored it (null when
// most left it unscored); the written feedback comes from the marking closest to those middle marks.
export function combineChallenge(markings) {
  const list = (Array.isArray(markings) ? markings : []).filter((r) => r && Array.isArray(r.skills))
  if (!list.length) return null
  const skillOf = (r, id) => r.skills.find((s) => s.id === id) || {}
  const flags = []
  const skills = SKILLS.map(({ id }) => {
    const scored = list.map((r) => skillOf(r, id)).filter((s) => s.score != null)
    if (scored.length * 2 <= list.length) return { ...skillOf(list[0], id), id, score: null }
    const marks = scored.map((s) => s.score)
    const mid = Math.round(median(marks))
    if (Math.max(...marks) - Math.min(...marks) >= SPREAD_FLAG) flags.push(id)
    const best = [...scored].sort((a, b) => Math.abs(a.score - mid) - Math.abs(b.score - mid))[0]
    return { id, score: mid, evidence: best.evidence, reason: best.reason, marks }
  })
  const distance = (r) => skills.reduce((a, s) => a + (s.score == null ? 0 : Math.abs((skillOf(r, s.id).score ?? 3) - s.score)), 0)
  const primary = [...list].sort((a, b) => distance(a) - distance(b))[0]
  const majority = (f) => list.filter(f).length * 2 > list.length
  return {
    ...primary,
    skills,
    agreement: majority((r) => r.agreement === true),
    conduct: majority((r) => r.conduct === 'abusive') ? 'abusive' : 'ok',
    check: {
      version: CHALLENGE_SCORING_VERSION,
      markings: list.length,
      spread: flags, // skills whose marks were 2+ apart
      review: flags.length > 0 || list.length < 2, // a person should look at this one
      unproven: SKILLS.map(({ id }) => ({ id, n: list.filter((r) => skillOf(r, id).unproven).length })).filter((x) => x.n),
      agreementVotes: list.map((r) => r.agreement === true),
      agreementClaimed: list.filter((r) => r.agreementClaimed).length,
    },
  }
}

// The challenge score: the course formula on the five skills, halved when no real agreement was reached.
// Abusive conduct is handled by the caller (score kept, scholarship 0).
export function challengeScore(report, replies) {
  const r = computeScore(report.skills, { turns: replies, level: 'Beginner', conduct: report.conduct, agreement: report.agreement })
  const skills = r.overall ?? 0
  const overall = report.agreement ? skills : Math.round(skills * NO_AGREEMENT_FACTOR)
  return { overall, skills, halved: !report.agreement && skills > 0, label: band(overall) }
}
