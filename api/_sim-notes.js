// Anonymous simulation notes (see src/coach/simNotes.js). Files starting with "_" are not API routes.
// Runs only AFTER a role-play has its report, as its own request from the browser: it never touches the
// role-play's prompts or replies, never adds time to a reply or a report, and any failure is silent.
import Anthropic from '@anthropic-ai/sdk'
import { env, db } from './_lib.js'
import { scrub } from '../src/coach/feedback.js'
import { simNotePrompt, SIM_VERSION, OUTCOMES, ISSUE_AREAS, VERDICTS, DIFFICULTY } from '../src/coach/simNotes.js'

// A smaller, cheaper model than the one that plays the character (about 2 cents a note).
const MODEL = process.env.SIM_NOTE_MODEL || 'claude-sonnet-5-5'
const MAX_CHARS = 40_000
const pick = (x, list, dflt) => (list.includes(x) ? x : dflt)

// ctx: { source, scenarioId, level, title, counterpart, tactics, hidden, transcript, scores?, outcome?, learnerTurns, skillNames? }
export async function writeSimNote(ctx) {
  const client = new Anthropic({ apiKey: env('ANTHROPIC_API_KEY') })
  const r = await client.messages.create({
    model: MODEL, max_tokens: 1200,
    messages: [{ role: 'user', content: simNotePrompt({ ...ctx, transcript: String(ctx.transcript).slice(-MAX_CHARS) }) }],
  })
  const text = r.content.map((b) => b.text || '').join('')
  const a = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
  const names = ctx.skillNames || []
  const stalled = Math.round(Number(a.stalledAt))
  const row = {
    source: ctx.source === 'rehearse' ? 'rehearse' : 'arena',
    version: SIM_VERSION,
    scenario_id: ctx.scenarioId ? String(ctx.scenarioId).slice(0, 60) : null,
    level: ctx.level ? String(ctx.level).slice(0, 20) : null,
    learner_turns: Number.isInteger(ctx.learnerTurns) ? ctx.learnerTurns : null,
    outcome: pick(a.outcome, OUTCOMES, null),
    realism: Number.isInteger(a.realism) && a.realism >= 1 && a.realism <= 5 ? a.realism : null,
    difficulty: pick(a.difficulty, DIFFICULTY, null),
    stalled_at: stalled >= 1 && stalled <= 30 ? stalled : null,
    issues: (Array.isArray(a.issues) ? a.issues : []).slice(0, 3)
      .map((i) => ({ area: pick(i?.area, ISSUE_AREAS, 'other'), note: scrub(i?.note).slice(0, 200) })).filter((i) => i.note),
    went_well: (Array.isArray(a.wentWell) ? a.wentWell : []).slice(0, 2).map(scrub).filter(Boolean),
    scoring: ctx.scores?.length ? pick(a.scoring, VERDICTS, 'unsure') : null,
    skills_off: (Array.isArray(a.skillsOff) ? a.skillsOff : []).slice(0, 2)
      .filter((s) => names.includes(s?.skill) && ['too high', 'too low'].includes(s?.direction)).map((s) => ({ skill: s.skill, direction: s.direction })),
    lesson: scrub(a.lesson).slice(0, 300) || null,
  }
  const { error } = await db().from('sim_notes').insert(row)
  if (error) throw error // e.g. database update 19 not run yet
  return row
}
