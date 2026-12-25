import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../App.jsx'
import { moduleState } from '../platform/progress.js'
import { Icon } from '../ui/icons.jsx'
import { HitLetter } from '../ui/HitMethod.jsx'
import { useMentorOn } from '../coach/plan.jsx'

// The Module 7 capstone: the learner runs one real situation through Hold, Inquire and Translate and
// leaves with a one-page H.I.T. plan. Same pattern as the module planners: answers save to the
// learner's account as they type, and "Save as PDF" prints a branded copy.
// The start check follows the order of H.I.T.'s practitioner tool for workplace conflict (Self,
// Conditions, Relationship, Other, Issue, System), written as plain questions: Hold is about you,
// Inquire about them, Translate about the deal.

const ID = 'hit-plan'
const STRATS = ['Competing', 'Collaborating', 'Compromising', 'Avoiding', 'Accommodating']

const SECTIONS = [
  { id: 's0', title: 'Your situation', hint: 'One real negotiation or conflict, coming up or already under way. Describe only what was said, done or decided: no labels, motives or blame words.', fields: [
    { id: 'what', label: 'What happened, or what is coming up', placeholder: 'e.g. My manager offered a 5% rise and said the budget is fixed. Our review meeting is next Thursday.', rows: 3 },
    { id: 'who', type: 'text', label: 'Who is involved, and who decides', placeholder: 'e.g. Alex (my manager); HR approves pay changes' },
    { id: 'aim', type: 'text', label: 'What I want from it', placeholder: 'e.g. A rise that reflects my results, and a good relationship with Alex' },
  ] },
  { id: 'H', letter: 'H', title: 'Hold: where do I stand, and am I steady?', hint: 'About you. Decide this before the pressure decides it for you.', fields: [
    { id: 'react', label: 'What could make me react instead of respond?', placeholder: 'e.g. Being told "the budget is fixed" in a final tone', rows: 2, lesson: ['m2', 'l2-self-awareness'] },
    { id: 'steady', type: 'text', label: 'My steadying line or physical anchor', placeholder: 'e.g. One 4-7-8 breath, then: "Let me think about that for a second."', lesson: ['m2', 'l2-anchors'] },
    { id: 'strategy', type: 'select', label: 'My starting strategy', options: STRATS, lesson: ['m1', 'l5-factors'] },
    { id: 'ideal', type: 'text', label: 'My ideal outcome', lesson: ['m5', 'l2-goals'] },
    { id: 'walk', type: 'text', label: 'My walk-away point (I keep it to myself)', lesson: ['m5', 'l2-goals'] },
    { id: 'batna', type: 'text', label: 'My BATNA: if there is no deal, I will…', lesson: ['m5', 'l3-what'] },
    { id: 'trade', label: 'What I could trade (Could and Won\'t items)', rows: 2, lesson: ['m5', 'l2-pareto'] },
  ] },
  { id: 'I', letter: 'I', title: 'Inquire: what do they really mean and need?', hint: 'About them. Every guess becomes a question to test, never a fact.', fields: [
    { id: 'know', label: 'What I know: things they actually said or did', rows: 2 },
    { id: 'guess', label: 'What I am only guessing (one per line)', rows: 2, sub: 'Each one becomes a question in the lines below.' },
    { id: 'repair', label: 'Anything I need to acknowledge or repair first', placeholder: 'e.g. I missed the deadline I promised in May', rows: 2, lesson: ['m2', 'l6-flow'] },
    { id: 'interests', label: 'Their likely interests and needs', sub: 'Security, economic well-being, belonging, recognition, control, fairness, or another interest.', rows: 2, lesson: ['m4', 'l3-needs'] },
    { id: 'theirbatna', type: 'text', label: 'Their likely BATNA', lesson: ['m5', 'l3-theirs'] },
    { id: 'tactics', type: 'text', label: 'Tactics I expect from them', placeholder: 'e.g. A false deadline, "I need to check with my director"', lesson: ['m7', 'l6-reference'] },
    { id: 'noq', type: 'text', label: 'My no-oriented question', placeholder: '"Would it be unreasonable to…?"', lesson: ['m3', 'l3-invite'] },
    { id: 'calib', label: 'My two calibrated questions ("what" or "how")', rows: 2, lesson: ['m6', 'l6-how'] },
    { id: 'label', type: 'text', label: 'One label', placeholder: '"It sounds like…"', lesson: ['m2', 'l5-empathy'] },
    { id: 'allegation', type: 'text', label: 'My Allegation Assessment', placeholder: '"You might be thinking…"', lesson: ['m2', 'l5-allegation'] },
  ] },
  { id: 'T', letter: 'T', title: 'Translate: what will I say and propose?', hint: 'About the deal. Turn what you learn into a proposal both sides can say a real yes to.', fields: [
    { id: 'options', label: 'At least three options (one per line)', rows: 3, lesson: ['m4', 'l4-how'] },
    { id: 'standard', type: 'text', label: 'The fair standard to judge them by', placeholder: 'e.g. Market rates for the role, last year\'s agreed criteria', lesson: ['m4', 'l5-standards'] },
    { id: 'anchor', label: 'My opening number or offer, and the reason behind it', rows: 2, lesson: ['m6', 'l3-how'] },
    { id: 'frame', type: 'text', label: 'How I will frame it', placeholder: 'e.g. What they lose if nothing changes; two options to choose from', lesson: ['m6', 'l1-six'] },
    { id: 'trades', label: 'My trades: "If I do X, could you do Y?"', rows: 2, lesson: ['m5', 'l5-framework'] },
    { id: 'approve', type: 'text', label: 'Who must approve it, and what could block it', lesson: ['m7', 'l5-higher'] },
    { id: 'close', type: 'text', label: 'My close: what, by when, and who', lesson: ['m3', 'l2-ensure'] },
  ] },
]

// The start check. Order matters: each step depends on the ones before it.
const CHECKS = [
  { id: 'c1', l: 'H', q: 'Am I steady enough to respond rather than react?', short: 'getting steady',
    move: 'Steady yourself first: name the feeling, use a physical anchor, or move the conversation to a time when you can respond calmly.', lesson: ['m2', 'l2-anchors'] },
  { id: 'c2', l: 'H', q: 'Do I know my walk-away point and my alternative if there is no deal?', short: 'your walk-away point and BATNA',
    move: 'Set your ideal, your walk-away point and your BATNA before you go in.', lesson: ['m5', 'l2-goals'] },
  { id: 'c3', l: 'I', q: 'Are the right people involved, and can they speak openly?', short: 'the set-up',
    move: 'Fix the set-up first: bring in whoever decides, or change the setting, the channel or the agenda so people can speak openly.', lesson: ['m5', 'l5-framework'] },
  { id: 'c4', l: 'I', q: 'Can they hear me, or is there something I need to acknowledge or repair first?', short: 'repair',
    move: 'Acknowledge and repair first: name what happened and its impact on them, without excuses, before any proposal.', lesson: ['m2', 'l6-flow'] },
  { id: 'c5', l: 'I', q: 'Do I know what they really mean, or am I still guessing?', short: 'testing your reading of them',
    move: 'Test your reading first: a calibrated or no-oriented question, a label, then silence.', lesson: ['m6', 'l6-how'] },
  { id: 'c6', l: 'T', q: 'Is the real problem defined, with a fair standard we could both accept?', short: 'defining the problem',
    move: 'Define the problem together: the interests behind the positions, then a fair standard you both accept.', lesson: ['m4', 'l5-standards'] },
  { id: 'c7', l: 'T', q: 'Will the agreement survive afterwards? Can it be approved, paid for and kept?', short: 'making it stick',
    move: 'Make it stick: involve whoever must approve it, and agree what happens, by when, and who does it.', lesson: ['m7', 'l5-higher'] },
]
const ANSWERS = [['yes', 'Ready'], ['no', 'Not yet'], ['unsure', 'Not sure']]
const EVIDENCE_LABEL = { yes: 'My evidence', no: 'What was said, done or decided that shows it', unsure: 'My question to test it' }

const IFTHEN = [1, 2]

const has = (v) => !!String(v ?? '').trim()
const allFields = SECTIONS.flatMap((s) => s.fields)
const total = allFields.length + CHECKS.length

// The order of the check: if the same conflict keeps coming back, "will it survive" comes before "repair".
export function checkOrder(repeating) {
  if (!repeating) return CHECKS
  const c7 = CHECKS.find((c) => c.id === 'c7')
  const rest = CHECKS.filter((c) => c.id !== 'c7')
  const at = rest.findIndex((c) => c.id === 'c4')
  return [...rest.slice(0, at), c7, ...rest.slice(at)]
}

// Where to start: the earliest "not yet" that has evidence. A "not yet" without evidence does not count.
export function gamePlan(vals) {
  const order = checkOrder(!!vals.repeating)
  const blocks = order.filter((c) => vals[c.id] === 'no' && has(vals[c.id + 'e']))
  const unbacked = order.filter((c) => vals[c.id] === 'no' && !has(vals[c.id + 'e']))
  const tests = order.filter((c) => vals[c.id] === 'unsure' && has(vals[c.id + 'e'])).map((c) => vals[c.id + 'e'])
  const answered = order.filter((c) => vals[c.id]).length
  return { order, first: blocks[0] || null, later: blocks.slice(1), unbacked, tests, answered }
}

export default function HitPlan({ module }) {
  const mentorOn = useMentorOn() // HIT Mentor set aside for now (Raad 2026-12-24)
  const { progress, saveActivity, user, go } = useApp()
  const saved = moduleState(progress, module.id).activities[ID]
  const [vals, setVals] = useState(saved?.values || {})
  const [status, setStatus] = useState('')
  const [open, setOpen] = useState('s0')
  const t = useRef()
  useEffect(() => () => clearTimeout(t.current), [])

  function setMany(patch) {
    const next = { ...vals, ...patch }
    setVals(next); setStatus('Saving…')
    clearTimeout(t.current)
    t.current = setTimeout(() => {
      saveActivity(module.id, ID, { values: next, updatedAt: new Date().toISOString(), done: filled(next) >= Math.ceil(total / 2) })
      setStatus('Saved to your account')
    }, 500)
  }
  const set = (id, v) => setMany({ [id]: v })

  // Answers the learner already gave in the Module 1 and Module 5 planners.
  const earlier = useMemo(() => {
    const p1 = moduleState(progress, 'm1').activities['planner-m1']?.values || {}
    const p5 = moduleState(progress, 'm5').activities['planner-m5']?.values || {}
    const map = { strategy: p1.start, ideal: p5.ideal, walk: p5.walk, batna: p5.batna, trade: p5.trade, close: p5.close }
    return Object.fromEntries(Object.entries(map).filter(([k, v]) => has(v) && !has(vals[k])))
  }, [progress, vals])

  const plan = gamePlan(vals)
  const done = filled(vals)
  const lesson = (ref) => ref && <button type="button" className="hitplan-lesson" onClick={() => go('module', { moduleId: ref[0], stepId: ref[1] })}>Module {ref[0].slice(1)} lesson</button>

  return (
    <section className="activity planner hitplan" aria-label="Your H.I.T. plan">
      <div className="activity-head">
        <span className="activity-kind">Capstone · interactive plan</span>
        <h3>Your H.I.T. plan</h3>
        <p className="muted">Run one real situation through Hold, Inquire and Translate. It takes 20 to 30 minutes. Answer what helps and skip the rest: everything saves to your account as you type.</p>
      </div>
      <div className="callout"><span className="ico">!</span><div className="stack" style={{ gap: '.35rem' }}><h4>Safety first</h4><p>If harassment, discrimination, threats, serious misconduct or legal issues are involved, don't use this plan: use the proper professional route first (HR, a lawyer, the formal reporting process).</p></div></div>
      {Object.keys(earlier).length > 0 && (
        <p className="feedback neutral small"><b>You already answered some of this in your Module 1 and Module 5 planners.</b>
          <button className="btn btn-sm" type="button" onClick={() => setMany(earlier)}>Bring in {Object.keys(earlier).length} earlier answer{Object.keys(earlier).length > 1 ? 's' : ''}</button></p>
      )}
      <div className="planner-bar">
        <div className="bar"><span style={{ width: (done / total) * 100 + '%' }} /></div>
        <span className="small muted tnum">{done} of {total} answered</span>
        <span className="small muted" aria-live="polite">{status}</span>
      </div>

      {[...SECTIONS, { id: 'plan', title: 'Your game plan: where you start, and what you do under pressure' }].map((s, n, all) => {
        const isOpen = open === s.id
        const secFields = s.fields || CHECKS
        const secDone = s.fields ? s.fields.filter((f) => has(vals[f.id])).length : CHECKS.filter((c) => vals[c.id]).length
        return (
          <div key={s.id} className={'planner-sec' + (isOpen ? ' open' : '')}>
            <button className="planner-sec-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : s.id)}>
              {s.letter ? <HitLetter l={s.letter} /> : <span className="planner-n">{n === 0 ? '01' : '05'}</span>}
              <span className="stack" style={{ gap: '.1rem', textAlign: 'left' }}><strong>{s.title}</strong><span className="small muted">{secDone} of {secFields.length} answered</span></span>
              <span aria-hidden="true" className="planner-chev">{isOpen ? '−' : '+'}</span>
            </button>
            {isOpen && (
              <div className="planner-body fade-in">
                {s.fields ? <>
                  {s.hint && <p className="small muted">{s.hint}</p>}
                  {s.fields.map((f) => <Field key={f.id} f={f} v={vals[f.id]} set={set} lesson={lesson(f.lesson)} />)}
                </> : <GamePlan vals={vals} set={set} plan={plan} lesson={lesson} />}
                {n < all.length - 1 && <button className="btn btn-sm" style={{ justifySelf: 'start' }} onClick={() => setOpen(all[n + 1].id)}>Next: {all[n + 1].title.split(':')[0]} <Icon.arrowR /></button>}
              </div>
            )}
          </div>
        )
      })}

      <div className="row" style={{ gap: '.6rem', flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={() => printPlan(module, vals, user)}><Icon.download /> Save as PDF or print</button>
        {mentorOn && <button className="btn" onClick={() => window.dispatchEvent(new CustomEvent('open-coach', { detail: { draft: mentorText(vals) } }))}>Ask HIT Mentor to review it</button>}
        <button className="btn" onClick={() => go('practice')}>Rehearse it in the Arena</button>
      </div>
      {mentorOn && <p className="small muted">HIT Mentor gets your plan as a draft message: nothing is sent until you press Send, and the review uses one message.</p>}
    </section>
  )
}

const filled = (vals) => allFields.filter((f) => has(vals[f.id])).length + CHECKS.filter((c) => vals[c.id]).length

function Field({ f, v, set, lesson }) {
  const id = 'hp-' + f.id
  return (
    <div className="field">
      <label htmlFor={id}>{f.label}{lesson && <> {lesson}</>}</label>
      {f.sub && <span className="small muted">{f.sub}</span>}
      {f.type === 'select' ? (
        <select id={id} value={v || ''} onChange={(e) => set(f.id, e.target.value)}>
          <option value="">Choose…</option>
          {f.options.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : f.type === 'text' ? (
        <input id={id} value={v || ''} onChange={(e) => set(f.id, e.target.value)} placeholder={f.placeholder || ''} />
      ) : (
        <textarea id={id} value={v || ''} onChange={(e) => set(f.id, e.target.value)} placeholder={f.placeholder || ''} rows={f.rows || 3} style={{ minHeight: (f.rows || 3) * 26 + 20 }} />
      )}
    </div>
  )
}

function GamePlan({ vals, set, plan, lesson }) {
  return (
    <>
      <p className="small muted">Answer the seven questions in order. Each one depends on the ones before it: you can't read them well while you're reacting, someone who can't hear you won't accept even a good proposal, and a perfect deal fails if whoever must approve it isn't involved.</p>
      <p className="small muted"><i>This start check is adapted from H.I.T.'s practitioner tool for workplace conflict.</i></p>
      <label className="hitplan-repeat small">
        <input type="checkbox" checked={!!vals.repeating} onChange={(e) => set('repeating', e.target.checked)} />
        The same conflict keeps coming back, even after conversations that went well. (A structure is probably causing it, so "will it survive?" moves before "repair".)
      </label>
      <ol className="hitplan-checks">
        {plan.order.map((c, i) => {
          const a = vals[c.id]
          return (
            <li key={c.id} className="hitplan-check">
              <div className="hitplan-q"><HitLetter l={c.l} size="s" /><span className="tnum small muted">{i + 1}</span><strong>{c.q}</strong></div>
              <div className="hitplan-ans" role="radiogroup" aria-label={c.q}>
                {ANSWERS.map(([k, label]) => (
                  <button key={k} type="button" role="radio" aria-checked={a === k} className={'hitplan-opt ' + k + (a === k ? ' on' : '')} onClick={() => set(c.id, a === k ? '' : k)}>{label}</button>
                ))}
              </div>
              {a && <input className="hitplan-ev" aria-label={EVIDENCE_LABEL[a]} placeholder={EVIDENCE_LABEL[a]} value={vals[c.id + 'e'] || ''} onChange={(e) => set(c.id + 'e', e.target.value)} />}
              {a === 'no' && !has(vals[c.id + 'e']) && <p className="small" style={{ color: 'var(--orange-ink)', margin: 0 }}>A "not yet" needs evidence. If you only suspect it, choose "Not sure" and write the question that would test it.</p>}
            </li>
          )
        })}
      </ol>

      <div className="hitplan-result" aria-live="polite">
        <span className="eyebrow">Your first move</span>
        {plan.first ? <>
          <p className="hitplan-first">Start with {plan.first.short}, because {lowerFirst(vals[plan.first.id + 'e'])}.</p>
          <p className="small"><HitLetter l={plan.first.l} size="s" /> {plan.first.move} {lesson(plan.first.lesson)}</p>
          {plan.later.length > 0 && <p className="small muted">Then, in this order: {plan.later.map((c) => c.short).join(', then ')}.</p>}
        </> : plan.unbacked.length > 0
          ? <p className="small muted">You marked {plan.unbacked.length > 1 ? 'questions' : 'question'} {plan.unbacked.map((c) => plan.order.indexOf(c) + 1).sort((a, b) => a - b).join(' and ')} "Not yet" without evidence. Add what was said, done or decided that shows it, or change it to "Not sure", to see your first move.</p>
          : plan.answered === CHECKS.length
          ? <p className="hitplan-first">Nothing blocks on evidence. Go in with your plan, and ask your test questions as you go.</p>
          : <p className="small muted">Answer the questions above to see where to start. If more than one is "not yet", you start with the earliest one in the list.</p>}
        {plan.tests.length > 0 && <p className="small"><b>Questions to test along the way:</b> {plan.tests.join(' · ')}</p>}
      </div>

      <h4 style={{ margin: '.5rem 0 0' }}>If-then plans for pressure</h4>
      <p className="small muted">Pick the two tactics you expect most. Decide now what you'll do, in the H.I.T. order, so you don't have to think of it under pressure.</p>
      {IFTHEN.map((n) => (
        <div key={n} className="hitplan-ifthen">
          <div className="field"><label htmlFor={`hp-if${n}`}>If they…</label><input id={`hp-if${n}`} value={vals[`if${n}`] || ''} onChange={(e) => set(`if${n}`, e.target.value)} placeholder={n === 1 ? 'e.g. say "This is our final offer"' : 'e.g. go silent after my number'} /></div>
          <div className="field"><label htmlFor={`hp-ih${n}`}><HitLetter l="H" size="s" /> I hold steady by…</label><input id={`hp-ih${n}`} value={vals[`ih${n}`] || ''} onChange={(e) => set(`ih${n}`, e.target.value)} placeholder="e.g. one slow breath, and not answering straight away" /></div>
          <div className="field"><label htmlFor={`hp-ii${n}`}><HitLetter l="I" size="s" /> I ask…</label><input id={`hp-ii${n}`} value={vals[`ii${n}`] || ''} onChange={(e) => set(`ii${n}`, e.target.value)} placeholder={'e.g. "What happens on your side if we can\'t agree today?"'} /></div>
          <div className="field"><label htmlFor={`hp-it${n}`}><HitLetter l="T" size="s" /> I say…</label><input id={`hp-it${n}`} value={vals[`it${n}`] || ''} onChange={(e) => set(`it${n}`, e.target.value)} placeholder={'e.g. "Let\'s look at what would make this work for both of us."'} /></div>
        </div>
      ))}
    </>
  )
}

const lowerFirst = (s) => { const t = String(s || '').trim().replace(/[.!?]+$/, ''); return t ? t[0].toLowerCase() + t.slice(1) : '' }

// The plan as a draft message for HIT Mentor.
function mentorText(vals) {
  const p = gamePlan(vals)
  const line = (label, v) => (has(v) ? `${label}: ${String(v).trim().replace(/\s*\n\s*/g, '; ')}\n` : '')
  return 'Please review my H.I.T. plan for this situation. What would you sharpen, and what am I missing?\n\n'
    + line('Situation', vals.what) + line('Who', vals.who) + line('My aim', vals.aim)
    + line('Hold: could make me react', vals.react) + line('Hold: my strategy', vals.strategy) + line('Hold: ideal', vals.ideal) + line('Hold: walk-away point (private)', vals.walk) + line('Hold: BATNA', vals.batna)
    + line('Inquire: what I know', vals.know) + line('Inquire: what I am guessing', vals.guess) + line('Inquire: their likely interests', vals.interests) + line('Inquire: tactics I expect', vals.tactics) + line('Inquire: my questions', [vals.noq, vals.calib].filter(has).join('; '))
    + line('Translate: options', vals.options) + line('Translate: fair standard', vals.standard) + line('Translate: my opening', vals.anchor) + line('Translate: trades', vals.trades) + line('Translate: close', vals.close)
    + (p.first ? `Where I plan to start: ${p.first.short}, because ${lowerFirst(vals[p.first.id + 'e'])}.\n` : '')
}

// ---- Printable copy ---------------------------------------------------------

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

export function planHtml(module, vals, user) {
  const logo = new URL('img/brand/logo.webp', document.baseURI).href
  const p = gamePlan(vals)
  const col = (s) => `<section class="col ${s.letter}"><h2><span class="lt">${s.letter}</span>${esc(s.title.split(':')[0])}</h2><p class="q">${esc(s.title.split(': ')[1] || '')}</p>
    ${s.fields.filter((f) => has(vals[f.id])).map((f) => `<div class="it"><div class="lbl">${esc(f.label)}</div><div class="ans">${esc(vals[f.id]).replace(/\n/g, '<br>')}</div></div>`).join('') || '<p class="empty">Not filled in yet.</p>'}</section>`
  const ifthen = IFTHEN.filter((n) => has(vals[`if${n}`])).map((n) => `<tr><td>If they ${esc(vals[`if${n}`])}</td><td>${esc(vals[`ih${n}`])}</td><td>${esc(vals[`ii${n}`])}</td><td>${esc(vals[`it${n}`])}</td></tr>`).join('')
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return `<!doctype html><html><head><meta charset="utf-8"><title>My H.I.T. plan</title>
<style>
@page { size: A4; margin: 12mm 12mm 14mm; }
* { box-sizing: border-box; }
body { font: 9.5pt/1.4 "DM Sans", Arial, sans-serif; color: #1b2547; margin: 0; }
h1, h2 { color: #0b1a44; margin: 0; }
h1 { font-size: 20pt; line-height: 1.1; }
.head { display: flex; gap: 5mm; align-items: center; border-bottom: 3px solid #f7861b; padding-bottom: 4mm; margin-bottom: 4mm; }
.head img { width: 15mm; height: 15mm; object-fit: contain; }
.eyebrow { font: 600 7.5pt monospace; letter-spacing: .14em; text-transform: uppercase; color: #5d6888; }
.sit { border: 1px solid #c9cfdf; border-radius: 2mm; padding: 2.5mm 3mm; margin-bottom: 3mm; }
.start { background: #fff0e1; border-radius: 2mm; padding: 2.5mm 3mm; margin-bottom: 3mm; }
.start b { color: #0b1a44; }
.cols { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 3mm; }
.col { border-top: 2mm solid #0b1a44; padding-top: 2mm; }
.col.I { border-color: #2f6fd6; } .col.T { border-color: #e07410; }
.col h2 { font-size: 12pt; display: flex; gap: 2mm; align-items: center; }
.lt { display: inline-block; width: 6mm; height: 6mm; line-height: 6mm; border-radius: 50%; background: #0b1a44; color: #fff; text-align: center; font-size: 9pt; }
.I .lt { background: #2f6fd6; } .T .lt { background: #e07410; }
.q { color: #5d6888; margin: 1mm 0 2mm; font-style: italic; }
.it { margin: 0 0 2mm; break-inside: avoid; }
.lbl { font-weight: 600; font-size: 8.5pt; color: #33406a; }
.empty { color: #8a93b0; }
table { width: 100%; border-collapse: collapse; margin-top: 3mm; font-size: 8.5pt; }
th, td { border: 1px solid #c9cfdf; padding: 1.5mm 2mm; text-align: left; vertical-align: top; }
th { background: #f4f6fb; }
.foot { margin-top: 5mm; font-size: 7.5pt; color: #8a93b0; display: flex; justify-content: space-between; }
</style></head><body>
<div class="head"><img src="${logo}" alt=""><div><div class="eyebrow">The H.I.T. Method · Hold, Inquire, Translate</div><h1>My H.I.T. plan</h1><div class="eyebrow">${user?.name ? esc(user.name) + ' · ' : ''}${date}</div></div></div>
<div class="sit"><b>Situation:</b> ${esc(vals.what) || '<span class="empty">Not filled in yet.</span>'}${has(vals.who) ? `<br><b>Who:</b> ${esc(vals.who)}` : ''}${has(vals.aim) ? `<br><b>My aim:</b> ${esc(vals.aim)}` : ''}</div>
${p.first ? `<div class="start"><b>I start with ${esc(p.first.short)}</b>, because ${esc(lowerFirst(vals[p.first.id + 'e']))}. ${esc(p.first.move)}${p.later.length ? `<br>Then: ${p.later.map((c) => esc(c.short)).join(', then ')}.` : ''}${p.tests.length ? `<br>Questions to test: ${p.tests.map(esc).join(' · ')}` : ''}</div>` : ''}
<div class="cols">${SECTIONS.filter((s) => s.letter).map(col).join('')}</div>
${ifthen ? `<table><thead><tr><th>Under pressure: if they…</th><th>Hold: I…</th><th>Inquire: I ask…</th><th>Translate: I say…</th></tr></thead><tbody>${ifthen}</tbody></table>` : ''}
<div class="foot"><span>Human Interactions Translated · ${esc(module.title)}</span><span>humaninteractionstranslated.com</span></div>
</body></html>`
}

function printPlan(module, vals, user) {
  const old = document.getElementById('planner-print'); if (old) old.remove()
  const f = document.createElement('iframe')
  f.id = 'planner-print'
  f.setAttribute('aria-hidden', 'true')
  Object.assign(f.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0', visibility: 'hidden' })
  document.body.appendChild(f)
  const doc = f.contentDocument
  doc.open(); doc.write(planHtml(module, vals, user)); doc.close()
  let printed = false
  const go = () => { if (printed) return; printed = true; try { f.contentWindow.focus(); f.contentWindow.print() } catch { /* printing blocked */ } }
  const img = doc.querySelector('img')
  if (img && !img.complete) { img.onload = img.onerror = go; setTimeout(go, 1500) } else setTimeout(go, 100)
}
