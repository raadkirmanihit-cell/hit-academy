// Checks that a word the AI stresses with *asterisks* stays part of the line (shown and spoken), while real
// *stage directions* are still split out and never read aloud. Run: node scripts/check-stage-directions.mjs
import { unemphasise, speakable } from '../src/coach/stage.js'

const cases = [
  // [AI line, what the voice should say]
  ["*uncrosses arms slightly, still wary* Check up on me? I've barely had a clear hour to sit down and actually *do* any work.", "Check up on me? I've barely had a clear hour to sit down and actually do any work."],
  ["That is *not* what I said.", 'That is not what I said.'],
  ["I *really*, *really* tried.", 'I really, really tried.'],
  ["You never *listen*.", 'You never listen.'],
  ["It's the client's *own* fault, isn't it?", "It's the client's own fault, isn't it?"],
  ['*sighs*', ''],
  ['*sighs* Fine.', 'Fine.'],
  ['Fine. *sighs* Look, I get it.', 'Fine. Look, I get it.'],
  ['I hear you. *long pause* But Friday is tight.', 'I hear you. But Friday is tight.'],
  ['Okay, **Friday** then.', 'Okay, Friday then.'],
]
let bad = 0
for (const [line, want] of cases) {
  const got = speakable(line)
  if (got !== want) { bad++; console.log('FAIL', JSON.stringify(line), '\n  said:', JSON.stringify(got), '\n  want:', JSON.stringify(want)) }
}
// The page: what is left as a stage direction after unemphasise.
const stages = (t) => [...unemphasise(t).matchAll(/\*\*[^*]+\*\*|\*[^*\n]+\*/g)].map((m) => m[0]).filter((m) => !m.startsWith('**'))
const pageCases = [[cases[0][0], ['*uncrosses arms slightly, still wary*']], ['That is *not* what I said.', []], ['Fine. *sighs* Look.', ['*sighs*']]]
for (const [line, want] of pageCases) {
  const got = stages(line)
  if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('FAIL page', JSON.stringify(line), got, want) }
}
console.log(bad ? `${bad} failed` : `All ${cases.length + pageCases.length} stage-direction checks passed`)
process.exit(bad ? 1 : 0)
