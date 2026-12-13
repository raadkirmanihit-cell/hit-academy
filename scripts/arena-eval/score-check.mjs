// Scoring consistency check: runs the CURRENT feedback prompt (FEEDBACK_PROMPT + RUBRIC, built as
// api/practice.js builds it) on one role-play several times and prints each skill score, so a change to
// the scoring rules can be checked before it goes live. Learner transcripts stay outside the repository.
//
//   node scripts/arena-eval/score-check.mjs path/to/roleplay.json [--runs 3]
//
// roleplay.json: { "scenario": "colleague", "spoken": true, "turns": [{ "role": "user" | "assistant", "content": "..." }] }
// Uses ANTHROPIC_API_KEY if set, otherwise the `claude` CLI.
import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const { FEEDBACK_PROMPT } = await import(join(root, 'src/coach/prompts.js'))
const { scenarioById } = await import(join(root, 'src/coach/scenarios.js'))
const { buildChunks, retrieve, formatExcerpts, library } = await import(join(root, 'src/coach/knowledge.js'))
const { modules } = await import(join(root, 'src/content/index.js'))
const { computeScore, SKILLS } = await import(join(root, 'src/coach/scoring.js'))

const args = process.argv.slice(2)
const file = args.find((a) => !a.startsWith('--') && !/^\d+$/.test(a))
const RUNS = Number(args[args.indexOf('--runs') + 1]) || 3
const MODEL = process.env.COACH_MODEL || 'claude-opus-5-5'
const rp = JSON.parse(readFileSync(file, 'utf8'))
const sc = scenarioById(rp.scenario)
const turns = rp.turns
const transcript = turns.map((t) => `${t.role === 'user' ? (rp.spoken ? 'LEARNER (spoken)' : 'LEARNER') : sc.counterpart.name.toUpperCase()}: ${t.content}`).join('\n')
const kb = { ...buildChunks(modules), library: library(modules) }
const prompt = FEEDBACK_PROMPT(sc, transcript, formatExcerpts(retrieve(kb, sc.query + ' ' + transcript, {}, 12)), kb.library, '') + '\n\nReply with the JSON object only, no other text.'

async function ask(p) {
  if (process.env.ANTHROPIC_API_KEY) {
    const { default: Anthropic } = await import('@anthropic-ai/sdk')
    const r = await new Anthropic().messages.create({ model: MODEL, max_tokens: 16000, messages: [{ role: 'user', content: p }] })
    return r.content.map((b) => b.text || '').join('')
  }
  return new Promise((ok, bad) => {
    const c = spawn('claude', ['-p', '--tools', '', '--model', MODEL, '--system-prompt', 'You are Claude.'], { stdio: ['pipe', 'pipe', 'inherit'] })
    let out = ''
    c.stdout.on('data', (d) => { out += d })
    c.on('close', (code) => (code === 0 ? ok(out) : bad(new Error('claude exited ' + code))))
    c.stdin.end(p)
  })
}

const results = await Promise.all(Array.from({ length: RUNS }, async (_, i) => {
  const text = await ask(prompt)
  const r = JSON.parse(text.match(/\{[\s\S]*\}/)[0])
  const s = computeScore(r.skills, { turns: turns.filter((t) => t.role === 'user').length, level: sc.level, conduct: r.conduct, agreement: r.agreement === true })
  return { i: i + 1, r, s }
}))
for (const { i, r, s } of results) {
  console.log(`\nRun ${i}: overall ${s.overall} (${s.label})${s.passed ? ' PASS' : ''} conduct=${r.conduct} agreement=${r.agreement}`)
  for (const k of SKILLS) { const x = r.skills.find((y) => y.id === k.id) || {}; console.log(`  ${k.id.padEnd(10)} ${x.score ?? '-'}  ${x.reason || ''}`) }
  if (r.flags?.length) console.log('  flags:', r.flags.join(' | '))
}
