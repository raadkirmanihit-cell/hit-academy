// "Model conversation" card (Raad, 31 December 2026 and 2 January 2027): an ideal talk for this role-play that
// scores 80 to 100. Available free after a pass or two full attempts; after one full attempt it can be opened for
// MODEL_TOKENS tokens. Available is not open: the learner chooses, after a warning, because opening it makes this
// role-play practice only (passes already earned are kept). The server decides and holds the talk (api/_model.js).
import { useEffect, useState } from 'react'
import { modelTalk, openModelTalk } from './practiceApi.js'
import { MODEL_TOKENS } from './scoring.js'

export function ModelTalkCard({ sc, refreshKey = 0, onTokens }) {
  const [st, setSt] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(false)
  useEffect(() => {
    let live = true
    modelTalk(sc.id).then((x) => live && setSt(x)).catch(() => live && setSt(null))
    return () => { live = false }
  }, [sc.id, refreshKey])
  if (!st || st.state === 'none') return null
  const name = sc.counterpart?.name || 'the other person'
  const pay = st.state === 'buy'
  const open = async () => {
    setBusy(true); setError('')
    try { const x = await openModelTalk(sc.id); setSt(x); setConfirm(false); if (pay) onTokens?.() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  const pill = st.state === 'open' ? <span className="pill">Practice only</span> : st.state === 'available' ? <span className="pill good">Available</span> : pay ? <span className="pill">{st.tokens} tokens</span> : <span className="pill">Locked</span>
  return (
    <details className="card model-card" style={{ padding: '1rem 1.2rem' }}>
      <summary><strong>Model conversation</strong> {pill}</summary>
      {st.state === 'locked' && <p className="small">A full talk with {name} that scores 80 to 100. It becomes available for free once you pass, or after two full attempts. After your first full attempt you can also open it for {MODEL_TOKENS} tokens. A full attempt gets a report, reaches the minimum number of replies to pass, and isn't stopped early.</p>}
      {(st.state === 'available' || pay) && (
        <div className="stack" style={{ gap: '.5rem' }}>
          <p className="small">{st.passed
            ? `You've passed this role-play, so you can see how a top-scoring talk with ${name} goes, for free.`
            : pay
              ? `See how a top-scoring talk with ${name} goes. It becomes free after your second full attempt, or you can open it now for ${st.tokens} Arena tokens. You can also keep practising first.`
              : `See how a top-scoring talk with ${name} goes, for free. You can also keep practising first.`}</p>
          {!st.passed && (
            <div className="model-warning small" role="note">
              <strong>Before you open it:</strong> once you've seen the model conversation, this role-play becomes practice only. You can still play it and get reports, but it can't count as your pass for this level. Any other role-play on this level still can.
              {st.why === 'admin' && <> <em>(This is the warning students see. As admin, opening it changes nothing for your account.)</em></>}
              {st.last && <> <strong>This is the last role-play on this level that can still count for you.</strong> If you open it, you won't be able to pass this level in the Arena without help from us.</>}
            </div>
          )}
          {!confirm ? <button className="btn btn-ghost btn-sm" onClick={() => setConfirm(true)}>{pay ? `Open it for ${st.tokens} tokens` : 'Open the model conversation'}</button> : (
            <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap' }}>
              <button className="btn btn-sm" disabled={busy} onClick={open}>{busy ? 'Opening…' : pay ? `Yes, use ${st.tokens} tokens${st.passed ? '' : ' and make it practice only'}` : st.passed ? 'Yes, open it' : 'Yes, open it and make it practice only'}</button>
              <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setConfirm(false)}>Not now</button>
            </div>
          )}
          {error && <p className="small" role="alert">{error}</p>}
        </div>
      )}
      {st.state === 'open' && st.talk && (
        <div className="stack" style={{ gap: '.6rem' }}>
          <p className="small">One way a top-scoring talk can go: <strong>{st.talk.score}/100</strong>. {name} won't always answer the same way, so learn the moves, not the lines. {st.admin ? 'Students who open it get this role-play as practice only; as admin, yours still counts.' : 'This role-play is now practice only for you.'}</p>
          <div className="model-talk">
            {st.talk.turns.map((t, i) => (
              <p key={i} className={'small model-line ' + (t.role === 'user' ? 'you' : 'them')}><strong>{t.role === 'user' ? 'You' : name}:</strong> {t.text}</p>
            ))}
          </div>
          <h5>Why it scores {st.talk.score}</h5>
          <ul className="small">{st.talk.skills.map((s) => <li key={s.name}><strong>{s.name}: {s.mark}/5.</strong> {s.why}</li>)}</ul>
        </div>
      )}
    </details>
  )
}
