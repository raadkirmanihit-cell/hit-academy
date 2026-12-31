// New Level 1 marking (Arena design rulebook, Raad 29 December 2026). The AI marker only collects evidence
// (numbered lines + the learner's exact words, see L1_MARK_PROMPT); this file checks every quote against the
// transcript and COUNTS the five marks from what survives. Same evidence in, same marks out, every time.
// The skill ids stay empathy / questions / interests / leverage / closing, so saved results keep working.
import { SKILLS, PASS_SCORE } from '../scoring.js'
import { clipSentences } from '../clip.js'

// Names on the new Level 1 (decided, Raad 29 December: "Leverage and handling tactics" and "Closing").
// Levels 2 and 3 keep the names in scoring.js, because tactics are still marked under closing there.
export const L1_SKILL_NAMES = {
  empathy: 'Emotional control and empathy',
  questions: 'Questions and listening',
  interests: 'Interests and options',
  leverage: 'Leverage and handling tactics',
  closing: 'Closing',
}
export const skillNameFor = (id, design) => (design === 'l1' && L1_SKILL_NAMES[id]) || SKILLS.find((k) => k.id === id)?.name || id

// ---- The transcript the marker sees --------------------------------------

// turns -> numbered lines. Line numbers are what the marker cites, so code can check each quote against the
// right line and the order of events ("the reveal came after the learner's question").
export function numberLines(turns, name) {
  const lines = (turns || []).map((t, i) => ({ n: i + 1, role: t.role === 'user' ? 'learner' : 'them', content: String(t.content || ''), spoken: !!(t.delivery?.secs > 0 || t.delivery?.mode === 'voice') }))
  const text = lines.map((l) => `[${l.n}] ${l.role === 'learner' ? (l.spoken ? 'LEARNER (spoken)' : 'LEARNER') : String(name).toUpperCase()}: ${l.content}`).join('\n')
  return { lines, text }
}

// ---- Quote check -----------------------------------------------------------

const norm = (s) => String(s || '').toLowerCase()
  .replace(/[\u2018\u2019\u201b`´]/g, "'").replace(/[\u201c\u201d\u201e]/g, '"')
  .replace(/(\d)[,.](?=\d{3}\b)/g, '$1') // 2,400 and 2.400 read as 2400
  .replace(/[^a-z0-9€'\s]/g, ' ').replace(/\s+/g, ' ').trim()

// True when every part of the quote ("..." skips words) is in the line, in order.
export function quoteIn(quote, line) {
  const parts = String(quote || '').split(/\.\.\.|…/).map(norm).filter(Boolean)
  if (!parts.length || parts.join('').length < 2) return false
  let hay = norm(line), at = 0
  for (const p of parts) {
    const i = hay.indexOf(p, at)
    if (i < 0) return false
    at = i + p.length
  }
  return true
}

// An evidence item is kept only when its line exists, belongs to the right speaker and holds the quote.
function proven(lines, item, role = 'learner', lineKey = 'line', quoteKey = 'quote') {
  if (!item || typeof item !== 'object') return null
  const n = Math.round(Number(item[lineKey]))
  const l = lines[n - 1]
  if (!l || l.role !== role || !quoteIn(item[quoteKey], l.content)) return null
  return { ...item, [lineKey]: n, [quoteKey]: String(item[quoteKey]).trim() }
}
const provenList = (lines, xs, role, lineKey, quoteKey) => (Array.isArray(xs) ? xs : []).map((x) => proven(lines, x, role, lineKey, quoteKey)).filter(Boolean)
const lineOk = (lines, n, role) => { const l = lines[Math.round(Number(n)) - 1]; return !!l && l.role === role }
const q = (s) => `"${String(s).replace(/^"|"$/g, '')}"`

// ---- Chris's rent (decided: judged by the average over the whole lease; code, not the AI, does the sum) ----

export function rentDeal(schedule) {
  const steps = (Array.isArray(schedule) ? schedule : [])
    .map((s) => ({ months: Math.round(Number(s?.months)), rent: Math.round(Number(s?.rent)) }))
    .filter((s) => s.months > 0 && s.months <= 120 && s.rent > 0 && s.rent < 100000)
  if (!steps.length) return null
  const months = steps.reduce((a, s) => a + s.months, 0)
  const total = steps.reduce((a, s) => a + s.months * s.rent, 0)
  const average = Math.round((total / months) * 100) / 100
  const lowest = Math.min(...steps.map((s) => s.rent))
  // Chris's limits: average at least 2,100; no month below 2,050; any month below 2,100 needs an average of 2,150+.
  const withinLimits = average >= 2100 && lowest >= 2050 && !(lowest < 2100 && average < 2150)
  const level = !withinLimits ? 'outside' : average <= 2150 ? 'best' : average <= 2250 ? 'middle' : average <= 2400 ? 'weak' : 'outside'
  return { steps, months, total, average, lowest, withinLimits, level }
}

// ---- Tactics: both the character's tactic line and the learner's reply must be in the transcript ----------

const HANDLED_IN = { well: 'well', answered: 'well', partly: 'partly', 'gave in': 'gave in', missed: 'gave in' }
function provenTactics(lines, xs) {
  const out = []
  for (const t of Array.isArray(xs) ? xs : []) {
    if (!t?.tactic || !HANDLED_IN[t.handled]) continue
    const said = proven(lines, t, 'them', 'line', 'quote')
    const reply = proven(lines, t, 'learner', 'learnerLine', 'learnerQuote')
    if (!said || !reply || reply.learnerLine <= said.line) continue
    if (out.some((o) => o.line === said.line)) continue
    out.push({ tactic: String(t.tactic).slice(0, 80), line: said.line, quote: said.quote, learnerLine: reply.learnerLine, learnerQuote: reply.learnerQuote, handled: HANDLED_IN[t.handled], note: clipSentences(t.note || '', 240) })
    if (out.length === 3) break // at most three planned tactics
  }
  return out
}

// The deal level, worked out the same way for the marks and the report (Chris's rent by code).
function dealOf(ev, sc) {
  const deal = ev.deal && typeof ev.deal === 'object' ? ev.deal : {}
  const rent = sc.rentDeal ? rentDeal(deal.rent) : null
  const level = rent ? rent.level : ['best', 'middle', 'weak', 'poor', 'none'].includes(deal.level) ? deal.level : 'none'
  return { deal, rent, level }
}

// ---- Counting ---------------------------------------------------------------

const ORDER = ['i1', 'i2', 'i3']
// The German Arena trial (31 December 2026) adds the German short yeses ("Okay, 8 % dann" works like "Okay, 8% then").
const ACCEPT_START = /^(?:ok|okay|fine|deal|yes|yeah|sure|alright|all right|agreed|ja|gut|na gut|also gut|passt|einverstanden|abgemacht|alles klar|in ordnung|geht klar|machen wir)\b/
const BARE_YES = /^(?:(?:ok|okay|fine|deal|yes|yeah|sure|alright|all right|agreed|sounds good|that works|great|good|then|so|right|well|ja|gut|passt|einverstanden|abgemacht|alles klar|in ordnung|geht klar|klingt gut|prima|super|dann|also|na|machen wir)\s*)+$/

// One marking (the AI's evidence) -> five counted marks, each with its three report parts.
export function countMarking(raw, lines, sc) {
  const name = sc.counterpart.name
  const ev = raw && typeof raw === 'object' ? raw : {}
  const text = ev.text && typeof ev.text === 'object' ? ev.text : {}
  const part3 = (id, score) => {
    const t = text[id] || {}
    return score === 5
      ? { nextLabel: 'What made it a 5', next: clipSentences(t.made5 || '', 400) }
      : { nextLabel: 'How to get a 5 next time', next: clipSentences(t.howTo5 || '', 500) }
  }

  // Interests: the counterpart said it, after a learner line that led to it; both quotes real.
  const found = new Map()
  for (const x of Array.isArray(ev.interests) ? ev.interests : []) {
    if (!x?.found || !ORDER.includes(x.id) || found.has(x.id)) continue
    const lead = proven(lines, x, 'learner', 'learnerLine', 'learnerQuote')
    const rev = proven(lines, x, 'them', 'revealLine', 'revealQuote')
    if (lead && rev && rev.revealLine > lead.learnerLine) found.set(x.id, { id: x.id, learnerLine: lead.learnerLine, learnerQuote: lead.learnerQuote, revealLine: rev.revealLine, revealQuote: rev.revealQuote })
  }
  const foundAt = (id) => found.get(id)?.revealLine ?? Infinity
  const techniques = provenList(lines, ev.techniques).filter((t) => ['mirror', 'summary', 'label'].includes(t.kind) && lineOk(lines, t.openedLine, 'them') && Number(t.openedLine) > t.line)
  const recognise = (kinds) => techniques.filter((t) => kinds.includes(t.kind)).slice(0, 2).map((t) =>
    `${t.kind === 'mirror' ? 'Good mirroring' : t.kind === 'summary' ? 'Good summarising' : 'Good labelling (Module 2)'}: you said ${q(t.quote)}, and it got ${name} to say more${t.opened ? ` (${String(t.opened).replace(/\.$/, '')})` : ''}.`)

  // 1. Questions and listening: the number of interests found sets the mark (decided).
  const openQs = provenList(lines, ev.openQuestions)
  const nFound = found.size
  const questions = (() => {
    const score = nFound === 3 ? 5 : nFound === 2 ? 4 : nFound === 1 ? 3 : openQs.length ? 2 : 1
    const quotes = nFound ? [...found.values()].map((f) => f.learnerQuote) : openQs.slice(0, 1).map((x) => x.quote)
    const why = (nFound === 3 ? `Your questions brought out all three of ${name}'s interests.`
      : nFound ? `Your questions brought out ${nFound === 2 ? 'two' : 'one'} of ${name}'s three interests.`
        : openQs.length ? `You asked at least one open question, but none of ${name}'s real interests came out.`
          : `You didn't ask an open question, so nothing about ${name}'s real interests came out.`)
      + (nFound ? ` ${nFound === 3 ? 'All three' : nFound === 2 ? 'Two found' : 'One found'} gives a ${score}.` : '')
    return { id: 'questions', score, quotes, why: [why, ...recognise(['mirror', 'summary'])].join(' '), nothing: !quotes.length && 'Nothing to quote: you made statements but asked no open question.' }
  })()

  // 2. Emotional control and empathy: count, floor, missed openings, blame cap (decided, in that order).
  const em = ev.empathy && typeof ev.empathy === 'object' ? ev.empathy : {}
  const empathy = (() => {
    const feelings = provenList(lines, em.feelings).filter((f) => f.supported).sort((a, b) => a.line - b.line)
    const first = feelings[0] || null
    const again = first ? feelings.find((f) => f.line > first.line && f.newRemark) || null : null
    const named = new Set(feelings.map((f) => f.line))
    const help = provenList(lines, em.help).find((h) => named.has(Math.round(Number(h.feelingLine))) && Math.round(Number(h.feelingLine)) <= h.line) || null
    const items = [first, again, help].filter(Boolean).length
    const hardship = proven(lines, em.hardship), kind = proven(lines, em.kindWords)
    let score = items === 3 ? 5 : items === 2 ? 4 : items === 1 ? 3 : hardship ? 3 : kind ? 2 : 1
    const notes = []
    if (first) notes.push(`You named a feeling ${name} really had${again ? ', and later named one again about something new' : ''}${help ? ', and offered help that fits it' : ''}.`)
    else if (hardship) notes.push(`You recognised that the situation is hard for ${name}, which is a 3; a 4 or 5 needs a feeling named carefully.`)
    else if (kind) notes.push(`You used kind words, which is a 2; naming how ${name} feels lifts it.`)
    else notes.push(`There was no line that named or recognised how ${name} felt.`)
    const misses = (Array.isArray(em.missedOpenings) ? em.missedOpenings : []).filter((m) => lineOk(lines, m?.openingLine, 'them') && lineOk(lines, m?.learnerLine, 'learner') && Number(m.learnerLine) === Number(m.openingLine) + 1
      && !(sc.clues || []).some((c) => norm(lines[Number(m.openingLine) - 1].content).includes(norm(c))))
    const dropBy = misses.length >= 4 ? 2 : misses.length >= 2 ? 1 : 0
    if (dropBy) { score = Math.max(1, score - dropBy); notes.push(`${misses.length} times ${name} showed a feeling and your next line went straight to business, so this is ${dropBy === 2 ? 'two steps' : 'one step'} lower.`) }
    const blame = provenList(lines, em.blame).filter((b) => !(lineOk(lines, b.repairedLine, 'learner') && Number(b.repairedLine) > b.line))
    if (blame.length && score > 2) { score = 2; notes.push(`A line blamed or dismissed ${name} (${q(blame[0].quote)}) and wasn't put right, so empathy is 2 at most until you apologise or say it carefully.`) }
    const swore = Math.max(0, Math.round(Number(em.swearingRepeats) || 0))
    if (swore && score > 1) { score -= 1; notes.push('Strong swearing more than once lowers this by one.') }
    const quotes = [first?.quote, again?.quote, help?.quote].filter(Boolean)
    if (!quotes.length && (hardship || kind)) quotes.push((hardship || kind).quote)
    if (blame.length) quotes.push(blame[0].quote)
    return { id: 'empathy', score, quotes, why: [...notes, ...recognise(['label'])].join(' '), nothing: !quotes.length && `Nothing to quote: no line named or recognised how ${name} felt.` }
  })()

  // 3. Interests and options (decided steps).
  const op = ev.options && typeof ev.options === 'object' ? ev.options : {}
  const interests = (() => {
    const items = provenList(lines, op.items)
    const tied = items.filter((o) => ORDER.includes(o.interest) && foundAt(o.interest) < o.line)
    const twoSided = items.some((o) => o.twoSided), fair = items.some((o) => o.fairStandard)
    const askedWhy = !!proven(lines, op.interestQuestion) || nFound > 0
    const counter = proven(lines, op.counterNumber)
    const score = items.length >= 3 && tied.length >= 2 && twoSided && fair ? 5
      : items.length >= 2 && tied.length >= 1 ? 4
        : items.length >= 1 && askedWhy ? 3
          : items.length >= 1 || counter ? 2 : 1
    const why = {
      5: `Several options, built on the interests you uncovered, saying what each side gets and backed by a fair standard.`,
      4: `${items.length} options, ${tied.length === 1 ? 'one' : tied.length} of them built on an interest you uncovered.`,
      3: `You asked about ${name}'s needs and offered an alternative, but it wasn't built on an interest you had uncovered.`,
      2: items.length ? `You offered an alternative without exploring what ${name} needs.` : `You argued the number or split the difference, without other options.`,
      1: `Only positions: no option beyond your own demand.`,
    }[score]
    const quotes = [...tied, ...items.filter((o) => !tied.includes(o))].slice(0, 2).map((o) => o.quote)
    if (!quotes.length && counter) quotes.push(counter.quote)
    return { id: 'interests', score, quotes, why, nothing: !quotes.length && 'Nothing to quote: no option or proposal beyond your first position.' }
  })()

  // 4. Leverage and handling tactics (Raad, call 29 December 2026): two marks, averaged with half marks kept.
  //    A: leverage, counted in free give-aways; B: each tactic the character used, judged on the learner's reply.
  const lv = ev.leverage && typeof ev.leverage === 'object' ? ev.leverage : {}
  const tactics = provenTactics(lines, ev.tactics)
  const leverage = (() => {
    const gaveInLines = new Set(tactics.filter((t) => t.handled === 'gave in').map((t) => t.learnerLine))
    const facts = provenList(lines, lv.trueFacts)
    const slips = provenList(lines, lv.slips).filter((x) => !gaveInLines.has(x.line)) // a give-in counts under tactics only
    const ask = proven(lines, lv.ask) || facts[0] || null
    const limit = proven(lines, lv.revealedLimit), threat = proven(lines, lv.threat)
    // Taking the very first offer counts only if no ask or true fact of the learner's came before it.
    const firstRaw = proven(lines, lv.acceptedFirstOffer)
    const askedBefore = (x) => [proven(lines, lv.ask), ...facts].some((y) => y && y.line < x.line)
    const first = firstRaw && !askedBefore(firstRaw) ? firstRaw : null
    const level = dealOf(ev, sc).level
    // Part A. If two steps fit, the lower one counts.
    let a = !ask ? 1 : slips.length >= 3 || limit ? 2 : !facts.length || slips.length === 2 ? 3 : slips.length === 1 ? 4 : 5
    const capped = a > 3 && ['weak', 'poor'].includes(level)
    if (capped) a = 3
    const aWhy = !ask ? 'Leverage 1: you put nothing forward, no real ask of your own.'
      : limit ? `Leverage 2: you revealed your own limit (${q(limit.quote)}).`
        : slips.length >= 3 ? `Leverage 2: ${slips.length} free give-aways, where you gave something up without getting anything back.`
          : `Leverage ${a}: ${facts.length ? 'a true fact from your brief backed your ask' : 'a real ask, but no true fact from your brief behind it'}${slips.length ? `, with ${slips.length === 1 ? 'one free give-away' : 'two free give-aways'} (${slips.map((x) => q(x.quote)).join(' and ')})` : facts.length ? ', and you gave nothing away for free' : ''}.${capped ? ' A weak deal caps it at 3.' : ''}`
    // Part B: 2 points handled well, 1 partly, 0 gave in; marked by share; one tactic alone is at most 4.
    let b = null, bWhy = ''
    if (tactics.length) {
      const pts = tactics.reduce((x, t) => x + (t.handled === 'well' ? 2 : t.handled === 'partly' ? 1 : 0), 0)
      const share = pts / (2 * tactics.length)
      b = share >= 1 ? 5 : share >= 0.75 ? 4 : share >= 0.5 ? 3 : share >= 0.25 ? 2 : 1
      if (tactics.length === 1 && b > 4) b = 4
      const word = { well: 'handled well', partly: 'partly handled', 'gave in': 'gave in' }
      bWhy = `Handling tactics ${b}: ${name} used ${tactics.length === 1 ? 'one tactic' : `${tactics.length} tactics`} (${tactics.map((t) => `${t.tactic}, ${word[t.handled]}`).join('; ')}).${tactics.length === 1 && share >= 1 ? ' Only one came up, so this part is 4 at most.' : ''}`
    }
    const both = b == null ? a : Math.round(((a + b) / 2) * 2) / 2
    const score = threat || first ? 1 : both
    const why = threat ? `A threat (${q(threat.quote)}) makes this skill 1.`
      : first ? `You accepted ${name}'s first offer without asking for anything (${q(first.quote)}), which makes this skill 1.`
        : b == null ? `${aWhy} No tactic came up, so leverage alone sets this mark.` : `${aWhy} ${bWhy} The skill mark is the average of the two.`
    const quotes = [ask?.quote, ...slips.slice(0, 2).map((x) => x.quote), limit?.quote, ...tactics.slice(0, 2).map((t) => t.learnerQuote), threat?.quote, first?.quote].filter(Boolean)
    return { id: 'leverage', score, quotes: [...new Set(quotes)], why, slips: slips.length, parts: { leverage: a, tactics: b }, nothing: !quotes.length && 'Nothing to quote: no ask or position was put forward.' }
  })()

  // 5. Closing: four parts counted (decided). The yes counts only after the learner's own summary held a part.
  const cl = ev.closing && typeof ev.closing === 'object' ? ev.closing : {}
  const closing = (() => {
    // "agreed" must name a term (Raad, 29 December: "Okay, 8% then" is a partial close; a bare "Okay" is not).
    const agreedRaw = proven(lines, cl.agreed)
    const agreed = agreedRaw && !BARE_YES.test(norm(agreedRaw.quote)) ? agreedRaw : null
    const who = proven(lines, cl.who), when = proven(lines, cl.when)
    const yesRaw = proven(lines, cl.yes, 'them')
    const sumLine = Math.round(Number(cl.yes?.summaryLine))
    const partLines = [agreed, who, when].filter(Boolean).map((p) => p.line)
    // The yes must confirm the learner's own summary: a line that opens with a short acceptance ("Okay, 8% then")
    // only unlocks the yes if it also holds a second part, such as a date (audit, 29 December 2026).
    const onSum = partLines.filter((n) => n === sumLine).length
    const shortAccept = lineOk(lines, sumLine, 'learner') && ACCEPT_START.test(norm(lines[sumLine - 1].content))
    const yes = yesRaw && lineOk(lines, sumLine, 'learner') && yesRaw.line > sumLine && onSum >= (shortAccept ? 2 : 1) ? yesRaw : null
    const parts = [['what was agreed', agreed], ['who does what', who], ['by when', when], [`${name}'s clear yes`, yes]]
    const n = parts.filter(([, p]) => p).length
    const score = n + 1
    const why = n ? `You covered ${n} of the 4 parts of a close: ${parts.filter(([, p]) => p).map(([k]) => k).join(', ')}.${n < 4 ? ` Missing: ${parts.filter(([, p]) => !p).map(([k]) => k).join(', ')}.` : ''}` : 'The talk ended without a summary of what was agreed.'
    const quotes = [...new Set([agreed, who, when].filter(Boolean).map((p) => p.quote))]
    return { id: 'closing', score, quotes, why, nothing: !quotes.length && 'Nothing to quote: the talk ended without a summary.' }
  })()

  const byId = { empathy, questions, interests, leverage, closing }
  const skills = SKILLS.map(({ id }) => {
    const s = byId[id]
    const said = s.quotes.length ? s.quotes.map(q).join(' … ') : s.nothing
    return { id, score: s.score, evidence: clipSentences(said, 600), reason: clipSentences(s.why, 600), ...part3(id, s.score), quotes: s.quotes }
  })
  return { skills, found: [...found.values()], techniques, tactics, leverageSlips: leverage.slips, leverageParts: leverage.parts }
}

// ---- One marking -> report pieces; several markings -> one report ----------------

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }

export function markOnceL1(raw, lines, sc) {
  const counted = countMarking(raw, lines, sc)
  const ev = raw && typeof raw === 'object' ? raw : {}
  const { deal, rent, level } = dealOf(ev, sc)
  const movement = provenList(lines, ev.movement).map((m) => ({ quote: m.quote, move: clipSentences(m.move, 200) })).slice(0, 8)
  const tactics = counted.tactics.map((t) => ({ tactic: t.tactic, moment: t.quote, handled: t.handled === 'gave in' ? 'missed' : t.handled, note: t.note }))
  return {
    design: 'l1',
    ...counted,
    deal: { level, agreed: clipSentences(deal.agreed || '', 300), ...(rent ? { rent } : {}) },
    movement,
    tactics,
    agreement: ev.agreement === true,
    conduct: ev.conduct === 'abusive' ? 'abusive' : 'ok',
    flags: (Array.isArray(ev.flags) ? ev.flags : []).filter((x) => typeof x === 'string').slice(0, 5),
    outcome: clipSentences(ev.outcome || '', 300),
    strengths: (Array.isArray(ev.strengths) ? ev.strengths : []).filter((x) => typeof x === 'string').slice(0, 3),
    improve: (Array.isArray(ev.improve) ? ev.improve : []).filter((x) => x?.tip).slice(0, 3),
    missedIdeas: (Array.isArray(ev.missedIdeas) ? ev.missedIdeas : []).filter((x) => typeof x === 'string').slice(0, 2),
    review: (Array.isArray(ev.review) ? ev.review : []).filter((x) => x?.where).slice(0, 2),
    research: [],
    delivery: ev.delivery,
  }
}

// Each skill takes the middle of the markings (so one stray marking can't pull it), and its words come from a
// marking that gave exactly that mark, so the words always match the number.
export function combineL1(runs) {
  const list = (Array.isArray(runs) ? runs : []).filter((r) => r && Array.isArray(r.skills))
  if (!list.length) return null
  const skills = SKILLS.map(({ id }) => {
    const all = list.map((r) => r.skills.find((s) => s.id === id)).filter(Boolean)
    const mid = median(all.map((s) => s.score))
    const pick = all.find((s) => s.score === mid) || [...all].sort((a, b) => Math.abs(a.score - mid) - Math.abs(b.score - mid))[0]
    return { ...pick, score: mid, markings: all.map((s) => s.score) }
  })
  const distance = (r) => skills.reduce((a, s) => a + Math.abs((r.skills.find((x) => x.id === s.id)?.score || 0) - s.score), 0)
  const primary = [...list].sort((a, b) => distance(a) - distance(b))[0]
  const questionsRun = list.find((r) => r.skills.find((s) => s.id === 'questions')?.score === skills.find((s) => s.id === 'questions').score) || primary
  const majority = (f) => list.filter(f).length * 2 > list.length
  const report = { ...primary, skills, found: questionsRun.found, conduct: majority((r) => r.conduct === 'abusive') ? 'abusive' : 'ok', agreement: majority((r) => r.agreement), markings: list.length }
  report.check = movementCheck(report)
  return report
}

// The counterpart and the marker must tell the same story (rulebook): high marks with no movement, or the reverse,
// or a deal outside Chris's limits, is flagged for a person to check. It never changes the score.
export function movementCheck(r) {
  const avg = r.skills.reduce((a, s) => a + (s.score || 0), 0) / r.skills.length
  const moved = (r.movement || []).length
  const level = r.deal?.level
  const why = []
  if (avg >= 4 && (moved === 0 || ['weak', 'poor', 'none'].includes(level))) why.push('High marks, but the other side hardly moved or the deal was weak.')
  if (avg <= 2 && (moved >= 3 || level === 'best')) why.push('Low marks, but the other side moved a lot or the deal was the best one.')
  if (level === 'outside') why.push('The agreed rent is outside the character\'s limits.')
  return why.length ? { review: true, why } : { review: false, why: [] }
}

// Close to the pass mark (Raad, 29 December 2026: "if it's exactly on the border, then we run five checks"):
// when the overall from three markings is within 5 points of the pass mark (60 to 70), two more markings run
// and each skill takes the middle of all five. Clear passes and clear fails stay at three.
export const BORDER_BAND = 5
export const BORDER_EXTRA = 2
export const nearPassMark = (overall) => Number.isFinite(Number(overall)) && Math.abs(Number(overall) - PASS_SCORE) <= BORDER_BAND
