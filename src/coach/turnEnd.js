// When does a spoken turn end? Judged from the microphone level (0 to 1) read about every 30 ms.
// Used by hands-free mode and the microphone button in The Arena and HIT Mentor, on every device.
//
// The background noise is learnt from the quietest moments of the last eight seconds (so a fan, traffic or a
// boosted microphone can't keep the turn open for ever), and only sound that lasts at least 90 ms counts as
// speech (a click, a tap on the desk or a breath doesn't restart the pause). The turn ends pauseMs after the
// last speech. The clock is real time, so a slow or uneven timer (phones, busy pages) doesn't stretch the pause.
export function turnEnd({ pauseMs, nothingMs, maxMs, t0 }) {
  const recent = []
  const loud = [] // levels of recent speech, to tell a raised background (phones lift it in pauses) from speech
  let frames = 0, run = 0, first = 0, last = 0, speechMs = 0, prev = 0
  return {
    get first() { return first },
    get last() { return last },
    get speechMs() { return speechMs },
    heard: () => !!first && speechMs >= 250,
    // Returns { end: 'pause' | 'nothing' | 'max' | '', left } (left: whole seconds before sending, 0 when talking).
    step(lv, now) {
      frames++
      const gap = prev ? Math.min(250, Math.max(10, now - prev)) : 30 // time this reading stands for
      prev = now
      recent.push(lv); if (recent.length > 270) recent.shift()
      if (frames <= 3) return { end: '', left: 0 } // the first readings of a fresh recording can be silent
      const sorted = [...recent].sort((a, b) => a - b)
      const floor = sorted[Math.floor(sorted.length * 0.1)]
      // Speech is above the background and at least a fifth of this learner's usual speaking level in this turn
      // (an automatic level control can lift the background in pauses, which kept the turn open on Android).
      const speechLevel = loud.length >= 10 ? [...loud].sort((a, b) => a - b)[Math.floor(loud.length / 2)] : 0
      const voiced = lv > Math.max(0.05, Math.min(0.3, floor * 2.5 + 0.02), speechLevel * 0.3)
      run = voiced ? run + gap : 0 // in milliseconds, so a slow timer still counts speech
      if (run >= 90) {
        loud.push(lv); if (loud.length > 200) loud.shift()
        if (!first) { first = now - 90; speechMs = 90 } else speechMs += gap
        last = now
      }
      // A blip under a quarter of a second, then silence: a cough or a knock, not a turn. Forget it.
      if (first && speechMs < 250 && now - last > 1500) { first = 0; speechMs = 0; last = 0 }
      const quiet = first ? now - last : 0
      const left = first && quiet > 1000 ? Math.max(1, Math.ceil((pauseMs - quiet) / 1000)) : 0
      if (first && speechMs >= 250 && quiet > pauseMs) return { end: 'pause', left }
      if (!first && now - t0 > nothingMs) return { end: 'nothing', left }
      if (now - t0 > maxMs) return { end: 'max', left }
      return { end: '', left }
    },
  }
}
