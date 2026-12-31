// "Model conversation" card (Raad, 31 December 2026): an ideal talk for this role-play that scores 80 to 100.
// Free after a pass or after two proper attempts; after one proper attempt it can be unlocked for 25 tokens.
// The server decides and holds the talk (api/_model.js); this card only shows what it is sent.
import { useEffect, useState } from 'react'
import { modelTalk, unlockModelTalk } from './practiceApi.js'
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
  const unlock = async () => {
    setBusy(true); setError('')
    try { const x = await unlockModelTalk(sc.id); setSt(x); setConfirm(false); onTokens?.() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  return (
    <details className="card model-card" style={{ padding: '1rem 1.2rem' }}>
      <summary><strong>Model conversation</strong> {st.state === 'open' ? <span className="pill good">Open</span> : st.state === 'buy' ? <span className="pill">{st.tokens} tokens</span> : <span className="pill">Locked</span>}</summary>
      {st.state === 'locked' && <p className="small">A full talk with {name} that scores 80 to 100, so you can see the route in action. It opens for free once you pass, or after two full attempts. After your first full attempt you can also open it for {MODEL_TOKENS} tokens.</p>}
      {st.state === 'buy' && (
        <div className="stack" style={{ gap: '.5rem' }}>
          <p className="small">Want to see how a top-scoring talk with {name} goes? It opens for free after your second full attempt, or you can open it now for {st.tokens} Arena tokens. You can also keep practising first.</p>
          {!confirm ? <button className="btn btn-ghost btn-sm" onClick={() => setConfirm(true)}>Open it for {st.tokens} tokens</button> : (
            <div className="row" style={{ gap: '.5rem', flexWrap: 'wrap' }}>
              <button className="btn btn-sm" disabled={busy} onClick={unlock}>{busy ? 'Opening…' : `Yes, use ${st.tokens} tokens`}</button>
              <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setConfirm(false)}>Not now</button>
            </div>
          )}
          {error && <p className="small" role="alert">{error}</p>}
        </div>
      )}
      {st.state === 'open' && st.talk && (
        <div className="stack" style={{ gap: '.6rem' }}>
          <p className="small">One way a top-scoring talk can go: <strong>{st.talk.score}/100</strong>. {name} won't always answer the same way, so learn the moves, not the lines.</p>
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
