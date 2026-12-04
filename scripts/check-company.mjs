// Checks the company edition (src/content/company/): every swap and replacement still finds its
// target in the module, quiz answers and ids are unchanged, and no salary or job offer wording is left.
// Run: node scripts/check-company.mjs
import { modules } from '../src/content/index.js'
import { applyOverlay, overlayTargets } from '../src/content/company/apply.js'
import { overlays } from '../src/content/company/index.js'

const WORDS = /salary|salaries|pay rise|pay review|a raise\b|compensation|recruiter|hiring manager|job offer|offer letter|signing bonus|candidate|employer|job search/i
// Fine in a workplace course: research on job candidates' pitches (M2), a job interview "yes" (M3),
// a compensation claim for a broken printer (M4).
const ALLOW = /job candidate|Interviewer|worked at Salesforce|^Candidate$|failed production printer/
let problems = 0
const strings = (v, path, out) => {
  if (typeof v === 'string') out.push([path, v])
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}[${i}]`, out))
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) strings(x, `${path}.${k}`, out)
  return out
}
for (const [id, mod] of Object.entries(modules)) {
  const hits = new Set()
  const co = applyOverlay(mod, overlays[id], hits)
  for (const t of overlayTargets(overlays[id])) if (!hits.has(t)) { problems++; console.log(`${id}: not found: ${t}`) }
  // Quiz: same questions, same right answers.
  const qa = (m) => JSON.stringify((m.quiz?.questions || []).map((q) => [q.id, q.options.map((o) => !!o.correct)]))
  if (qa(mod) !== qa(co)) { problems++; console.log(`${id}: quiz answers changed`) }
  for (const [path, s] of strings(co, id, [])) {
    if (/\.(img|audio|cover|src|id|name)$/.test(path)) continue
    const m = s.match(WORDS)
    if (m && !ALLOW.test(s)) console.log(`${id}: still says "${m[0]}" at ${path}: ${s.slice(0, 120)}`)
  }
}
console.log(problems ? `${problems} problem(s)` : 'All overlay targets found; quiz answers unchanged.')
process.exit(problems ? 1 : 0)
