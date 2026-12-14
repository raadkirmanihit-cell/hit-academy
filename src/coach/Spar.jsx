// Sparring with HIT Mentor (Raad, 13 December 2026): before a rehearsal the learner checks who they will
// face, how tough that person plays and which moment to practise; afterwards they get a sparring debrief
// with readiness per skill (practice only, never part of the certificate), delivery, lines to say
// instead, one moment to replay and a comparison with their last attempt.
import { useState } from 'react'
import { SKILLS } from './scoring.js'
import { SPAR_TOUGHNESS, SPAR_FOCUS } from './prompts.js'

const line = (x, n = 300) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, n)

// The card from the AI (or a prep sheet, or an earlier rehearsal), in the shape the setup screen edits.
export function cardFrom(x = {}) {
  return {
    name: line(x.name, 40), role: line(x.role, 160), wants: line(x.wants), pressure: line(x.pressure), style: line(x.style, 160),
    pushback: (Array.isArray(x.pushback) ? x.pushback : []).map((p) => line(typeof p === 'string' ? p : p?.they, 200)).filter(Boolean).slice(0, 5),
    notes: line(x.notes, 400), title: line(x.title, 80),
    level: SPAR_TOUGHNESS.some((t) => t.id === x.level) ? x.level : 'Intermediate',
    focus: x.focus === 'moment' || SPAR_FOCUS.some((f) => f.id === x.focus) ? x.focus : 'whole',
    moment: line(x.moment, 240),
  }
}

// A card built for free from a prep sheet (no HIT Mentor message used).
export function cardFromPrep(prep) {
  if (!prep?.counterpart) return null
  return cardFrom({ role: prep.counterpart, wants: (prep.theirInterests || []).join(', '), pushback: (prep.pushback || []).map((p) => p.they), title: prep.title })
}

export function SparSetup({ card, loading, onStart, onCancel }) {
  const [c, setC] = useState(() => cardFrom(card || {}))
  const set = (k, v) => setC((x) => ({ ...x, [k]: v }))
  if (loading) return <p className="muted coach-thinking">Working out who you'll be facing…</p>
  const moment = c.focus === 'moment'
  return (
    <form className="coach-profile spar-setup" onSubmit={(e) => { e.preventDefault(); onStart({ ...c, pushback: c.pushback.filter((p) => p.trim()) }) }}>
      <h4>Who you're facing</h4>
      <p className="small muted">HIT Mentor plays this person. Check it and fix anything that's off: you know them best.</p>
      <div className="spar-row">
        <label className="coach-profile-field"><span className="coach-profile-label">Name</span>
          <input type="text" value={c.name} maxLength={40} placeholder="e.g. Sam" onChange={(e) => set('name', e.target.value)} /></label>
        <label className="coach-profile-field"><span className="coach-profile-label">Who they are</span>
          <input type="text" value={c.role} maxLength={160} placeholder="e.g. my manager, head of sales" onChange={(e) => set('role', e.target.value)} /></label>
      </div>
      <label className="coach-profile-field"><span className="coach-profile-label">What they want</span>
        <input type="text" value={c.wants} maxLength={300} onChange={(e) => set('wants', e.target.value)} /></label>
      <label className="coach-profile-field"><span className="coach-profile-label">What puts them under pressure</span>
        <input type="text" value={c.pressure} maxLength={300} onChange={(e) => set('pressure', e.target.value)} /></label>
      <label className="coach-profile-field"><span className="coach-profile-label">How they'll push back <span className="coach-profile-hint">one per line</span></span>
        <textarea rows={4} value={c.pushback.join('\n')} onChange={(e) => set('pushback', e.target.value.split('\n').slice(0, 5))} /></label>
      <label className="coach-profile-field"><span className="coach-profile-label">Anything else about them <span className="coach-profile-hint">optional, e.g. talks fast, hates surprises</span></span>
        <input type="text" value={c.notes} maxLength={400} onChange={(e) => set('notes', e.target.value)} /></label>
      <fieldset>
        <legend>How tough should they be?</legend>
        <div className="spar-choices">{SPAR_TOUGHNESS.map((t) => (
          <label key={t.id} className={'spar-choice' + (c.level === t.id ? ' on' : '')}>
            <input type="radio" name="spar-level" checked={c.level === t.id} onChange={() => set('level', t.id)} />
            <strong>{t.label}</strong><span className="small muted">{t.hint}</span>
          </label>
        ))}</div>
      </fieldset>
      <fieldset>
        <legend>What do you want to practise?</legend>
        <div className="spar-choices">{SPAR_FOCUS.map((f) => (
          <label key={f.id} className={'spar-choice' + (c.focus === f.id ? ' on' : '')}>
            <input type="radio" name="spar-focus" checked={c.focus === f.id} onChange={() => set('focus', f.id)} />
            <strong>{f.label}</strong><span className="small muted">{f.hint}</span>
          </label>
        ))}
          <label className={'spar-choice' + (moment ? ' on' : '')}>
            <input type="radio" name="spar-focus" checked={moment} onChange={() => set('focus', 'moment')} />
            <strong>One moment</strong><span className="small muted">Describe the moment you want to get right.</span>
          </label>
        </div>
        {moment && <input type="text" value={c.moment} maxLength={240} placeholder="e.g. when she says the budget is frozen" onChange={(e) => set('moment', e.target.value)} aria-label="The moment to practise" />}
      </fieldset>
      <p className="small muted">No time limit: end it whenever you like and ask for your debrief. Each reply from the other side uses one HIT Mentor message, and so does the debrief.</p>
      <div className="row" style={{ gap: '.5rem' }}>
        <button className="btn btn-primary btn-sm" disabled={moment && !c.moment.trim()}>Start sparring</button>
        <button type="button" className="btn btn-sm" onClick={onCancel}>Back to the chat</button>
      </div>
    </form>
  )
}

// The debrief, cleaned (only known fields, short text, scores 1 to 5 or null).
export function cleanDebrief(r) {
  if (!r || typeof r !== 'object') return null
  const score = (n) => { const x = Math.round(Number(n)); return x >= 1 && x <= 5 ? x : null }
  const given = new Map((Array.isArray(r.skills) ? r.skills : []).map((s) => [s?.id, s]))
  const list = (a, n) => (Array.isArray(a) ? a : []).slice(0, n)
  const out = {
    summary: line(r.summary, 500),
    skills: SKILLS.map(({ id }) => ({ id, score: score(given.get(id)?.score), note: line(given.get(id)?.note, 260) })),
    worked: list(r.worked, 3).map((w) => ({ quote: line(w?.quote, 300), why: line(w?.why, 260) })).filter((w) => w.quote),
    sharpen: list(r.sharpen, 3).map((w) => ({ moment: line(w?.moment, 160), say: line(w?.say, 300) })).filter((w) => w.say),
    replay: r.replay?.moment ? { moment: line(r.replay.moment, 240), why: line(r.replay.why, 200) } : null,
    compare: line(r.compare, 400),
    delivery: score(r.delivery?.score) ? { score: score(r.delivery.score), reason: line(r.delivery.reason, 260), tip: line(r.delivery.tip, 200) } : null,
    remember: line(r.remember, 260),
  }
  return out.summary || out.worked.length || out.sharpen.length ? out : null
}

// Plain text of a debrief: for the saved chat's export and for comparing the next attempt.
export function debriefText(d) {
  const q = (s) => `"${s.replace(/^"|"$/g, '')}"`
  return [
    d.summary,
    `Readiness: ${d.skills.map((s) => `${SKILLS.find((k) => k.id === s.id).name} ${s.score ? s.score + '/5' : 'not shown'}`).join('; ')}.`,
    d.worked.length && '**What worked**\n' + d.worked.map((w) => `- ${q(w.quote)}: ${w.why}`).join('\n'),
    d.sharpen.length && '**Sharpen this**\n' + d.sharpen.map((w) => `- ${w.moment}: ${q(w.say)}`).join('\n'),
    d.delivery && `**Delivery** ${d.delivery.score}/5: ${d.delivery.reason} ${d.delivery.tip}`,
    d.compare && `**Since last time**: ${d.compare}`,
    d.remember && `**Before the real conversation**: ${d.remember}`,
  ].filter(Boolean).join('\n\n')
}

const word = (n) => (n >= 4 ? 'Ready' : n === 3 ? 'Nearly there' : 'Work on this')

export function SparDebrief({ d }) {
  return (
    <div className="spar-debrief stack" style={{ gap: '.7rem' }}>
      {d.summary && <p style={{ margin: 0 }}>{d.summary}</p>}
      <div>
        <p className="small" style={{ margin: '0 0 .4rem' }}><strong>How ready you are</strong> <span className="muted">(practice ratings, they don't count towards anything)</span></p>
        <div className="skill-bars">{d.skills.map((s) => {
          const k = SKILLS.find((x) => x.id === s.id)
          return (
            <div className="skill-bar" key={s.id}>
              <div className="row" style={{ justifyContent: 'space-between', gap: '.5rem' }}><strong className="small">{k.name}</strong><span className="small">{s.score ? `${word(s.score)} · ${s.score}/5` : 'Not shown this time'}</span></div>
              {s.score && <div className="bar" aria-hidden="true"><span style={{ width: `${s.score * 20}%` }} className={s.score <= 2 ? 'low' : ''} /></div>}
              {s.note && <p className="small muted">{s.note}</p>}
            </div>
          )
        })}</div>
      </div>
      {d.compare && <p className="small spar-compare" style={{ margin: 0 }}><strong>Since last time:</strong> {d.compare}</p>}
      {d.worked.length > 0 && <div><p className="small" style={{ margin: 0 }}><strong>What worked</strong></p><ul className="small spar-list">{d.worked.map((w, i) => <li key={i}>"{w.quote.replace(/^"|"$/g, '')}" {w.why}</li>)}</ul></div>}
      {d.sharpen.length > 0 && <div><p className="small" style={{ margin: 0 }}><strong>Sharpen this</strong></p><ul className="small spar-list">{d.sharpen.map((w, i) => <li key={i}>{w.moment}: <strong>"{w.say.replace(/^"|"$/g, '')}"</strong></li>)}</ul></div>}
      {d.delivery && <p className="small" style={{ margin: 0 }}><strong>Delivery {d.delivery.score}/5.</strong> {d.delivery.reason} {d.delivery.tip && <><strong>Next time:</strong> {d.delivery.tip}</>}</p>}
      {d.remember && <p className="small spar-remember" style={{ margin: 0 }}><strong>Before the real conversation:</strong> {d.remember}</p>}
    </div>
  )
}
