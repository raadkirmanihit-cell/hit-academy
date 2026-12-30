// Save as PDF (Raad, 13 December 2026): one finished Arena role-play as a PDF file, made in the browser
// (no server request, no token): the conversation, then the full feedback report.
// jsPDF is loaded only when a learner asks for the file.
import { SKILLS, PASS_SCORE, PASS_MIN_SKILL, RANKS, rtGuide, fmtScore } from './scoring.js'
import { skillNameFor } from './level1/marking.js'
import { isRulebook } from './level1/switch.js'
import { combineVoice, readings, raisedVoice, raisedVoiceText, RAISED_NOTE } from '../activities/speechMetrics.js'

const NAVY = [11, 26, 68], INK = [27, 37, 71], MUTED = [93, 104, 136], ORANGE = [247, 134, 27], LINE = [219, 224, 236]
const SOFT = [243, 245, 250], GOOD = [23, 132, 90], BAD = [192, 58, 43], TEAL = [20, 138, 122]
const HANDLED = { well: ['Handled well', TEAL], partly: ['Partly handled', [169, 79, 0]], missed: ['Missed', BAD] }

// The built-in PDF fonts cover Western European letters only: straighten quotes and dashes, drop the rest.
const clean = (s) => String(s ?? '')
  .replace(/[‘’‛]/g, "'").replace(/[“”„]/g, '"').replace(/[–—]/g, '-')
  .replace(/…/g, '...').replace(/ /g, ' ').replace(/\*\*([^*]+)\*\*/g, '$1')
  .replace(/[^\x20-\x7E -ÿ€\n]/g, '')
const unquote = (s) => clean(s).replace(/^"|"$/g, '')

export async function saveRolePlayPdf({ sc, turns = [], report, score, at, name }) {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210, H = 297, M = 16, CW = W - 2 * M
  let y = M

  const font = (size, style = 'normal', color = INK) => { pdf.setFont('helvetica', style); pdf.setFontSize(size); pdf.setTextColor(...color) }
  const lh = (size) => size * 0.42
  const room = (h) => { if (y + h > H - 16) { pdf.addPage(); y = M } }
  // Wrapped text; returns its height. x and width are optional.
  function text(s, { size = 10, style = 'normal', color = INK, x = M, w = CW, gap = 1.6 } = {}) {
    const t = clean(s).trim()
    if (!t) return
    font(size, style, color)
    for (const line of pdf.splitTextToSize(t, w)) {
      room(lh(size) + 0.5)
      pdf.text(line, x, y + lh(size) * 0.8)
      y += lh(size)
    }
    y += gap
  }
  function heading(s) {
    room(16)
    y += 3
    font(12.5, 'bold', NAVY); pdf.text(clean(s), M, y + 4.5)
    y += 6.5
    pdf.setDrawColor(...ORANGE); pdf.setLineWidth(0.6); pdf.line(M, y, M + 14, y)
    y += 3.5
  }
  const sub = (s) => { room(10); y += 1; text(s, { size: 10.5, style: 'bold', color: NAVY, gap: 1 }) }
  const bullet = (s, extra) => {
    room(6)
    font(10, 'normal', ORANGE); pdf.text('•', M + 1, y + lh(10) * 0.8)
    text(s, { x: M + 5, w: CW - 5, gap: extra ? 0.6 : 1.8 })
    if (extra) text(extra, { x: M + 5, w: CW - 5, style: 'bold', gap: 1.8 })
  }

  // ---- Header
  pdf.setFillColor(...NAVY); pdf.rect(0, 0, W, 34, 'F')
  pdf.setFillColor(...ORANGE); pdf.rect(0, 34, W, 1.2, 'F')
  font(8, 'bold', [255, 178, 107]); pdf.text(`HIT ACADEMY  ·  THE ARENA  ·  ${clean(sc.level).toUpperCase()}`, M, 11)
  font(18, 'bold', [255, 255, 255]); pdf.text(clean(sc.title), M, 20)
  const when = new Date(at || Date.now()).toLocaleString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  font(9.5, 'normal', [201, 208, 230]); pdf.text(clean(`${name ? name + '  ·  ' : ''}${when}`), M, 27.5)
  y = 42
  text(`Your role: ${sc.you}. Opposite you: ${sc.counterpart.name} (${sc.counterpart.role}).`, { size: 9.5, color: MUTED, gap: 2 })

  // ---- Score card
  if (report) {
    const r = report
    const list = (x) => (Array.isArray(x) ? x : [])
    room(26)
    const passed = !!score?.passed
    pdf.setFillColor(...(passed ? [227, 244, 236] : SOFT)); pdf.roundedRect(M, y, CW, 22, 2.5, 2.5, 'F')
    if (score?.overall != null) {
      font(26, 'bold', NAVY); pdf.text(String(score.overall), M + 6, y + 14)
      const nw = pdf.getTextWidth(String(score.overall))
      font(10, 'normal', MUTED); pdf.text('/100', M + 7 + nw, y + 14)
      font(12, 'bold', passed ? GOOD : NAVY); pdf.text(clean(`${score.label || ''}${passed ? ' · Passed' : ' · Not passed yet'}`), M + 38, y + 9.5)
      const why = passed ? `This attempt passed the ${sc.level} level${RANKS[sc.level] ? ` (${RANKS[sc.level].title} badge)` : ''}.`
        : score.blocked === 'conduct' ? 'This attempt could not pass because of the language used towards the other side.'
          : score.blocked === 'short' ? `Too short to pass: a ${sc.level} scenario needs at least ${score.minTurns} replies from you.`
            : `To pass: ${PASS_SCORE} or more, with no skill below ${PASS_MIN_SKILL}.`
      font(9, 'normal', MUTED); pdf.text(pdf.splitTextToSize(clean(why), CW - 44), M + 38, y + 15)
    } else {
      font(10.5, 'bold', NAVY); pdf.text('No overall score', M + 6, y + 9.5)
      font(9, 'normal', MUTED); pdf.text('Too short for an overall score: at least four of the five skills need to come up.', M + 6, y + 15)
    }
    y += 26
    if (score?.overtime) text(`Includes ${score.overtime.points} points off for extra time (${score.overtime.turns} exchanges past the target). Score before: ${score.overtime.before}.`, { size: 9, color: MUTED })
    if (r.outcome) text(r.outcome, { size: 11, style: 'bold', color: NAVY, gap: 3 })

    // Five skills
    const skills = new Map(list(r.skills).map((s) => [s?.id, s]))
    if (skills.size) {
      heading('Your five skills')
      for (const k of SKILLS) {
        const s = skills.get(k.id) || {}
        room(18)
        font(10.5, 'bold', NAVY); pdf.text(clean(skillNameFor(k.id, r.design)), M, y + 4)
        font(10, 'bold', s.score && s.score < PASS_MIN_SKILL ? BAD : NAVY); pdf.text(s.score ? `${fmtScore(s.score)} / 5` : 'Not shown', W - M, y + 4, { align: 'right' })
        y += 6
        pdf.setFillColor(...LINE); pdf.roundedRect(M, y, CW, 2, 1, 1, 'F')
        if (s.score) { pdf.setFillColor(...(s.score < PASS_MIN_SKILL ? BAD : TEAL)); pdf.roundedRect(M, y, CW * s.score / 5, 2, 1, 1, 'F') }
        y += 4.5
        if (isRulebook(r)) {
          // New Level 1: the three parts (what you said, why, how to get a 5); the quotes already carry their marks.
          if (s.evidence) text(`What you said: ${s.evidence}`, { size: 9, style: 'italic', color: MUTED, gap: 0.8 })
          if (s.reason) text(`Why: ${s.reason}`, { size: 9.5, gap: 0.8 })
          if (s.next) text(`${s.nextLabel || 'How to get a 5 next time'}: ${s.next}`, { size: 9.5, gap: 0.8 })
        } else {
        if (s.reason) text(s.reason, { size: 9.5, gap: 0.8 })
        if (s.evidence) text(`"${unquote(s.evidence)}"`, { size: 9, style: 'italic', color: MUTED, gap: 0.8 })
        }
        y += 2.5
      }
    }

    if (r.markings > 1) text(`Marked independently ${r.markings} times and averaged, so your score doesn't depend on a single reading.`, { size: 8.5, color: MUTED, gap: 2 })

    // How you sounded
    const spoken = turns.filter((t) => t.role === 'user' && t.delivery?.voice)
    const v = combineVoice(spoken.map((t) => t.delivery.voice))
    if (v || r.delivery?.score) {
      heading(`How you sounded${v ? ` (${v.turns} spoken ${v.turns === 1 ? 'reply' : 'replies'})` : ''}`)
      if (r.delivery?.score) {
        sub(`Delivery: ${fmtScore(r.delivery.score)}/5`)
        if (r.delivery.reason) text(r.delivery.reason, { size: 9.5, gap: 0.8 })
        if (r.delivery.tip) text(`Next time: ${r.delivery.tip}`, { size: 9.5, gap: 0.8 })
        text('Pace, pauses, tone and endings, and filler words. A separate rating: it does not change your score or the pass.', { size: 8.5, color: MUTED, gap: 2 })
      }
      if (v) for (const x of readings(v, spoken.map((t) => t.content))) bullet(`${x.k}: ${x.v}${x.t ? `. ${x.t}` : ''}`)
      const rv = raisedVoiceText(raisedVoice(turns))
      if (rv) {
        bullet(`Raised voice: ${rv.v}. ${rv.t}`)
        for (const it of rv.items) bullet(it)
        text(RAISED_NOTE, { size: 8.5, color: MUTED, gap: 2 })
      }
    }

    // Response time, a guide only (part of "How you sounded")
    const rt = r.responseTime
    if (rt) {
      if (!v && !r.delivery?.score) heading('How you sounded')
      sub(`Response time (${rt.timed} timed ${rt.timed === 1 ? 'reply' : 'replies'})`)
      const rows = rt.spoken || rt.typed
        ? [rt.spoken && ['Spoken answers: typical time to start, after their voice finished', 'voice', rt.spoken], rt.typed && ['Typed answers: typical time to start typing, after time to read', 'text', rt.typed]].filter(Boolean)
        : [['Typical time to start answering', 'voice', { median: rt.median }]]
      for (const [label, mode, x] of rows) {
        const g = rtGuide(x.median, mode)
        room(12)
        const c = g.tone === 'good' ? GOOD : g.tone === 'bad' ? BAD : ORANGE
        pdf.setFillColor(...c); pdf.circle(M + 1.6, y + 2.2, 1.4, 'F')
        text(`${label}: ${x.median} s (good range: ${g.range}). ${g.note}`, { size: 9.5, x: M + 5, w: CW - 5 })
      }
      text(rt.deduction > 0 ? `This report is from before 13 December 2026, when slow answers still lowered the composure score (by ${rt.deduction}). Response time no longer changes any score.` : 'A guide only: it does not change your score or the pass. Microphone or set-up problems can make these numbers look slower than you really were.', { size: 8.5, color: MUTED, gap: 2 })
    }

    if (list(r.flags).length) text(`Noted: ${list(r.flags).join(' ')}`, { size: 9.5, color: MUTED })

    if (list(r.tactics).length) {
      heading(sc.faced || 'Tactics you faced')
      for (const x of list(r.tactics)) {
        const [label, c] = HANDLED[x.handled] || HANDLED.partly
        room(14)
        const top = y
        font(10.5, 'bold', NAVY); pdf.text(pdf.splitTextToSize(clean(x.tactic), CW - 40)[0] || '', M + 4, y + 4)
        font(8.5, 'bold', c); pdf.text(label.toUpperCase(), W - M, y + 4, { align: 'right' })
        y += 6
        if (x.moment) text(`"${unquote(x.moment)}"`, { size: 9, style: 'italic', color: MUTED, x: M + 4, w: CW - 4, gap: 0.6 })
        if (x.note) text(x.note, { size: 9.5, x: M + 4, w: CW - 4, gap: 0.6 })
        pdf.setDrawColor(...c); pdf.setLineWidth(0.8)
        if (y > top) pdf.line(M, top, M, y) // the coloured edge, when the card stayed on one page
        y += 3
      }
    }
    if (list(r.strengths).length) { heading('What you did well'); list(r.strengths).forEach((s) => bullet(s)) }
    if (list(r.improve).length) { heading('Try next time'); list(r.improve).forEach((s) => bullet(s.tip, s.say ? `"${unquote(s.say)}"` : '')) }
    if (list(r.review).length) {
      heading('Lessons to review')
      for (const s of list(r.review)) {
        bullet(`${s.where}${s.page ? `: ${s.page}` : ''}`)
        if (s.observed) text(`What we noticed: ${s.observed}`, { size: 9.5, x: M + 5, w: CW - 5, gap: 0.6 })
        if (s.takeaway) text(`Take from it: ${s.takeaway}`, { size: 9.5, x: M + 5, w: CW - 5, gap: 2 })
      }
    }
    const research = list(r.research).filter((x) => x?.insight && x?.source)
    if (research.length) { heading('Beyond the course'); research.forEach((x) => { bullet(x.insight); text(x.source, { size: 8.5, color: MUTED, x: M + 5, w: CW - 5 }) }) }
  }

  // ---- The conversation
  pdf.addPage(); y = M
  heading('The conversation')
  for (const t of turns.filter((x) => x.role !== 'safety' && !x.off)) {
    const me = t.role === 'user'
    const who = me ? 'You' : `${sc.counterpart.name} · ${sc.counterpart.role}`
    // *Stage directions* go on their own line in italics.
    const parts = []
    let last = 0
    const raw = String(t.content)
    for (const m of raw.matchAll(/\*\*[^*]+\*\*|\*[^*\n]+\*/g)) {
      if (m[0].startsWith('**')) continue
      parts.push({ say: raw.slice(last, m.index) }); parts.push({ stage: m[0].slice(1, -1) }); last = m.index + m[0].length
    }
    parts.push({ say: raw.slice(last) })
    room(12)
    const top = y
    font(8.5, 'bold', me ? [169, 79, 0] : NAVY); pdf.text(clean(who).toUpperCase(), M + 4, y + 3.5)
    y += 5.5
    for (const p of parts) {
      if (p.stage) text(p.stage.trim(), { size: 9, style: 'italic', color: MUTED, x: M + 4, w: CW - 6, gap: 0.6 })
      else if (p.say.trim()) text(p.say, { size: 10, x: M + 4, w: CW - 6, gap: 0.6 })
    }
    pdf.setDrawColor(...(me ? ORANGE : LINE)); pdf.setLineWidth(0.8)
    if (y > top) pdf.line(M, top, M, y)
    y += 3.5
  }

  // ---- Footer on every page
  const n = pdf.getNumberOfPages()
  for (let i = 1; i <= n; i++) {
    pdf.setPage(i)
    font(7.5, 'normal', MUTED)
    pdf.text('HIT Academy · Human Interactions Translated · humaninteractionstranslated.com', M, H - 8)
    pdf.text(`${i} / ${n}`, W - M, H - 8, { align: 'right' })
  }

  const slug = clean(sc.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'role-play'
  const day = new Date(at || Date.now()).toISOString().slice(0, 10)
  pdf.save(`hit-arena-${slug}-${day}.pdf`)
}
