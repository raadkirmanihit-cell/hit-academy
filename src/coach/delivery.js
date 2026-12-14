// How the learner sounded on spoken turns, as text for the AI (Arena reports and HIT Mentor rehearsal debriefs).
// Moved here from api/practice.js so both use exactly the same wording.
import { fillerRate, fillerBand } from '../activities/speechMetrics.js'

// Voice measurements from the browser (sentence endings, pauses, hedges): small whole numbers only.
const count = (x) => (Number.isInteger(x) && x >= 0 && x < 1000 ? x : 0)
export function voiceOf(v) {
  if (!v || typeof v !== 'object') return null
  return {
    wpm: Number.isInteger(v.wpm) && v.wpm > 0 && v.wpm < 600 ? v.wpm : null,
    up: count(v.up), down: count(v.down), level: count(v.level), pauses: count(v.pauses),
    strategic: count(v.strategic), hesitant: count(v.hesitant), hedges: count(v.hedges), fillers: count(v.fillers), long: count(v.long), wc: count(v.wc),
    hz: Number(v.hz) > 50 && Number(v.hz) < 600 ? Math.round(Number(v.hz)) : null,
    db: Number(v.db) > -100 && Number(v.db) <= 0 ? Math.round(Number(v.db) * 10) / 10 : null,
    hedgeWords: Array.isArray(v.hedgeWords) ? v.hedgeWords.filter((w) => typeof w === 'string').map((w) => w.slice(0, 20)).slice(0, 6) : [],
  }
}

// Spoken turns: pace, sentence endings, pauses and hedges, as measured by the browser. Information only,
// never trusted for anything else.
export function deliveryOf(turns) {
  const spoken = turns.filter((t) => t.role === 'user' && t.delivery?.secs > 0)
  // Response time is never sent to the AI and never changes a score (Raad, 13 December 2026): the
  // measurement can be skewed by microphone or set-up problems. The report shows it as a guide only.
  const timing = ''
  if (!spoken.length) return timing.trim()
  // Filler words per 100 spoken words, with the agreed bands (FILLER_BANDS in speechMetrics.js).
  const measured = spoken.filter((t) => t.delivery.voice)
  const fl = measured.reduce((a, t) => a + (t.delivery.voice.fillers || 0), 0)
  const wc = measured.reduce((a, t) => a + String(t.content).split(/\s+/).filter(Boolean).length, 0)
  const rate = fillerRate(fl, wc)
  const fillerLine = measured.length && wc ? `\nFILLER WORDS OVERALL: ${fl} in ${wc} spoken words = ${rate} per 100 words, which is "${fillerBand(rate)}" (up to 3 per 100 words is natural, 4 to 6 is noticeable, 7 or more is a lot). At a key moment (the turn stating a number, an anchor, a limit or a no), 2 or more fillers in that turn count as frequent.` : ''
  return spoken.map((t, i) => {
    const words = String(t.content).split(/\s+/).filter(Boolean).length
    const wpm = Math.round(words / (t.delivery.secs / 60))
    const v = t.delivery.voice
    const more = v ? ` Sentence endings: ${v.down} falling, ${v.level} level, ${v.up} rising. Pauses: ${v.strategic} strategic (after a complete point), ${v.hesitant} hesitant, ${v.long} long silences (2.5 s or more). Fillers and sounds (um, uh, erm, hmm, aah): ${v.fillers}. Hedges and fillers together: ${v.hedges}${v.hedgeWords?.length ? ` (${v.hedgeWords.join(', ')})` : ''}.` : ''
    return `Spoken turn ${i + 1}: ${words} words in ${t.delivery.secs.toFixed(1)} s (about ${wpm} words a minute).${more}`
  }).join('\n') + '\nA calm, clear pace is roughly 120–160 words a minute; much faster can sound rushed or anxious. Falling endings on a position sound sure; rising ones can sound like asking permission (fine on a real question). A pause after a complete point lets it land; hedges soften a position.' + fillerLine + timing
}
