// When does a spoken turn end? Judged from the microphone level (0 to 1) read about every 30 ms.
// Used by hands-free mode and the microphone button in The Arena and HIT Mentor, on every device.
//
// The background noise is learnt from the quietest moments of the last eight seconds (so a fan, traffic or a
// boosted microphone can't keep the turn open for ever), and only sound that lasts at least 90 ms counts as
// speech (a click, a tap on the desk or a breath doesn't restart the pause). The turn ends pauseMs after the
// last speech. The clock is real time, so a slow or uneven timer (phones, busy pages) doesn't stretch the pause.
//
// Soft endings (Raad, 2 January 2027: with a 2 s pause, a sentence that faded out counted as silence): once
// the learner is speaking, a quieter level still counts as speech for as long as it carries on unbroken from
// the speech, so a fading last word keeps the turn open. The full level is still needed to start speech again,
// so a steady background can't keep the turn open this way.
//
// Words (computers, where the browser's own recogniser writes a live preview next to the recording): new words
// count as speech too, so a soft ending that the level misses still holds the turn. And when the recogniser
// has heard no new words for pauseMs + WORDS_GRACE_MS although the level says someone is still talking, the
// turn ends anyway: that is background sound (a fan, a hum, music, a noisy room with the raw microphone)
// keeping the microphone open, which left hands-free listening for ever (Raad, 2 January 2027).
export const WORDS_GRACE_MS = 1500
const WORD_LAG_MS = 500 // the recogniser writes a word about half a second after it is said

export function turnEnd({ pauseMs, nothingMs, maxMs, t0 }) {
  const recent = []
  const loud = [] // levels of recent speech, to tell a raised background (phones lift it in pauses) from speech
  let frames = 0, run = 0, first = 0, last = 0, speechMs = 0, prev = 0, tail = false
  let wordCount = 0, wordsAt = 0, wordsOk = true // live recogniser words: how many, when they last grew, still running
  return {
    get first() { return first },
    get last() { return last },
    get speechMs() { return speechMs },
    heard: () => !!first && speechMs >= 250,
    // The live preview's word count (n < 0: the recogniser stopped, so its silence means nothing).
    words(n, now) {
      if (n < 0) { wordsOk = false; return }
      if (n <= wordCount) return
      wordCount = n; wordsAt = now
      if (first && now - WORD_LAG_MS > last) last = now - WORD_LAG_MS
    },
    // Returns { end: 'pause' | 'nothing' | 'max' | 'words' | '', left } (left: whole seconds before sending, 0 when talking).
    step(lv, now) {
      frames++
      const gap = prev ? Math.min(250, Math.max(10, now - prev)) : 30 // time this reading stands for
      prev = now
      recent.push(lv); if (recent.length > 270) recent.shift()
      if (frames <= 3) return { end: '', left: 0 } // the first readings of a fresh recording can be silent
      const sorted = [...recent].sort((a, b) => a - b)
      const floor = sorted[Math.floor(sorted.length * 0.1)]
      // Speech is above the background and at least a third of this learner's usual speaking level in this turn
      // (an automatic level control can lift the background in pauses, which kept the turn open on Android).
      const speechLevel = loud.length >= 10 ? [...loud].sort((a, b) => a - b)[Math.floor(loud.length / 2)] : 0
      const voiced = lv > Math.max(0.05, Math.min(0.3, floor * 2.5 + 0.02), speechLevel * 0.3)
      run = voiced ? run + gap : 0 // in milliseconds, so a slow timer still counts speech
      if (run >= 90) {
        loud.push(lv); if (loud.length > 200) loud.shift()
        if (!first) { first = now - 90; speechMs = 90 } else speechMs += gap
        last = now
        tail = true
      } else if (tail && first && lv > Math.max(0.025, Math.min(0.15, floor * 1.6 + 0.01), speechLevel * 0.1)) {
        last = now // a soft ending, carrying on from the speech
      } else if (!voiced) tail = false
      // A blip under a quarter of a second, then silence: a cough or a knock, not a turn. Forget it.
      if (first && speechMs < 250 && now - last > 1500) { first = 0; speechMs = 0; last = 0; tail = false }
      const quiet = first ? now - last : 0
      const left = first && quiet > 1000 ? Math.max(1, Math.ceil((pauseMs - quiet) / 1000)) : 0
      if (first && speechMs >= 250 && quiet > pauseMs) return { end: 'pause', left }
      if (first && speechMs >= 250 && wordsOk && wordsAt && now - wordsAt > pauseMs + WORDS_GRACE_MS) return { end: 'words', left }
      if (!first && now - t0 > nothingMs) return { end: 'nothing', left }
      if (now - t0 > maxMs) return { end: 'max', left }
      return { end: '', left }
    },
  }
}
