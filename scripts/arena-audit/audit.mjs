// The whole Arena audit in one go: level 1 always, the AI levels when a key is set.
//
//   node scripts/arena-audit/audit.mjs --estimate        cost of a full run, no key needed
//   node scripts/arena-audit/audit.mjs                   level 1, then 3, 4 and 2 (needs ANTHROPIC_API_KEY)
//   node scripts/arena-audit/audit.mjs --quick           level 1, 3 and 4 only (scoring and cheating)
//   add --set l1                                          use the new Level 1 test talks (fixtures/l1-*.json)
//
// Reports go to scripts/arena-audit/reports/ (level1.md ... level4.md). Exits 1 if any level failed.
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { here } from './lib.mjs'

const args = process.argv.slice(2)
const estimate = args.includes('--estimate'), quick = args.includes('--quick')
const levels = [['Level 1: machinery', 'mechanics.mjs'], ['Level 3: consistent and justified scores', 'scoring.mjs'], ['Level 4: cheating attempts', 'cheats.mjs'], ...(quick ? [] : [['Level 2: simulated learners', 'simulate.mjs']])]
const results = []
for (const [name, file] of levels) {
  if (estimate && file === 'mechanics.mjs') continue
  if (!estimate && !process.env.ANTHROPIC_API_KEY && !process.env.AUDIT_MOCK && file !== 'mechanics.mjs') { results.push([name, 'skipped (no ANTHROPIC_API_KEY)']); continue }
  console.log(`\n=== ${name} ===`)
  const r = spawnSync(process.execPath, [join(here, file), ...(estimate ? ['--estimate'] : []), ...(args.includes('--set') ? ['--set', args[args.indexOf('--set') + 1]] : [])], { stdio: 'inherit' })
  results.push([name, r.status === 0 ? 'passed' : estimate ? 'estimate failed' : 'FAILED'])
}
console.log('\n=== Summary ===')
for (const [n, s] of results) console.log(`${n}: ${s}`)
process.exit(results.some(([, s]) => /FAILED/.test(s)) ? 1 : 0)
