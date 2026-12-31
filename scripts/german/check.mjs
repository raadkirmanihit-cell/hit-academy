// German trial: which texts of a module still need a German version.
// Usage: node scripts/german/check.mjs m1          (lists what is missing; exit code 1 if anything is)
//        node scripts/german/check.mjs m1 --json   (the missing English texts as JSON, ready to translate)
//
// When the English course changes, the changed texts no longer match their German pair, so they show up
// here. Translate only those, add them to src/content/de/<module>.json (or <module>-quiz.js for the graded
// quiz explanations), and have the reviewer read only those lines. Pairs whose English is gone are listed
// as unused, so they can be deleted.
import { textsOf } from '../../src/content/de/translate.js'
import fs from 'node:fs'

const id = process.argv[2] || 'm1'
const asJson = process.argv.includes('--json')
const n = id.replace(/^m/, '').padStart(2, '0')
const mod = (await import(`../../src/content/module-${n}/index.js`)).default
const dict = JSON.parse(fs.readFileSync(new URL(`../../src/content/de/${id}.json`, import.meta.url), 'utf8'))
const quizDict = (await import(`../../src/content/de/${id}-quiz.js`)).default

const { texts, quizFeedback } = textsOf(mod)
const missing = texts.filter((s) => !(s in dict))
const missingQuiz = quizFeedback.filter((s) => !(s in quizDict))
const used = new Set(texts), usedQuiz = new Set(quizFeedback)
const unused = Object.keys(dict).filter((s) => !used.has(s))
const unusedQuiz = Object.keys(quizDict).filter((s) => !usedQuiz.has(s))

if (asJson) {
  console.log(JSON.stringify({ texts: missing, quizFeedback: missingQuiz }, null, 1))
} else {
  console.log(`${id}: ${texts.length - missing.length} of ${texts.length} texts and ${quizFeedback.length - missingQuiz.length} of ${quizFeedback.length} quiz explanations have German.`)
  for (const s of missing) console.log('  missing:', s)
  for (const s of missingQuiz) console.log('  missing (quiz explanation):', s)
  for (const s of [...unused, ...unusedQuiz]) console.log('  unused German pair (English changed or removed):', s.slice(0, 90))
}
process.exit(missing.length || missingQuiz.length ? 1 : 0)
