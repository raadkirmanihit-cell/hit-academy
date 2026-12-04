import { firstName } from '../platform/names.js'
import { backend } from '../platform/backend.js'
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../App.jsx'
import { courseStats } from '../platform/progress.js'
import { Icon } from './icons.jsx'
import { saveFile } from '../platform/files.js'
import { EvalChart, SelfEvalPending, afterAnswers, selfEvalOf } from './SelfEval.jsx'

const W = 1600, H = 1131 // A4 landscape ratio

function certId(user) {
  let h = 0
  for (const ch of user.id + user.email) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return 'HIT-' + h.toString(36).toUpperCase().padStart(7, '0')
}

async function draw(canvas, { name, course, date, id, locked, logo, stamp = 'PREVIEW', verifyAt }) {
  const ctx = canvas.getContext('2d')
  canvas.width = W; canvas.height = H
  try { await Promise.all(['italic 400 40px "DM Sans Variable"', '750 60px "Bricolage Grotesque Variable"', '500 18px "DM Mono"'].map((f) => document.fonts.load(f))); await document.fonts.ready } catch { /* fonts optional */ }
  const navy = '#0b1a44', orange = '#f7861b', ink = '#1b2547', muted = '#5d6888'
  ctx.fillStyle = '#fbfaf7'; ctx.fillRect(0, 0, W, H)
  // navy side band with orange rule
  ctx.fillStyle = navy; ctx.fillRect(0, 0, 360, H)
  ctx.fillStyle = orange; ctx.fillRect(360, 0, 10, H)
  // subtle grid motif (assertiveness × cooperation) on the band
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(60 * i, 0); ctx.lineTo(60 * i, H); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 190 * i); ctx.lineTo(360, 190 * i); ctx.stroke() }
  if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(180, 200, 105, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip(); ctx.drawImage(logo, 80, 100, 200, 200); ctx.restore() }
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'
  ctx.font = '600 22px "DM Mono", monospace'
  ctx.fillText('HUMAN INTERACTIONS', 180, 380); ctx.fillText('TRANSLATED', 180, 410)
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = '400 20px "DM Sans Variable", sans-serif'
  ctx.fillText('Offenbach, Germany', 180, 450)

  const x = 470
  ctx.textAlign = 'left'
  ctx.fillStyle = muted; ctx.font = '500 24px "DM Mono", monospace'
  ctx.fillText('CERTIFICATE OF COMPLETION', x, 190)
  ctx.fillStyle = ink; ctx.font = '400 30px "DM Sans Variable", sans-serif'
  ctx.fillText('This certifies that', x, 290)
  ctx.fillStyle = navy
  let size = 96
  do { ctx.font = `750 ${size}px "Bricolage Grotesque Variable", "DM Sans Variable", sans-serif`; size -= 4 } while (ctx.measureText(name).width > W - x - 120 && size > 40)
  ctx.fillText(name, x, 400)
  ctx.fillStyle = orange; ctx.fillRect(x, 432, 140, 6)
  ctx.fillStyle = ink; ctx.font = '400 30px "DM Sans Variable", sans-serif'
  ctx.fillText('has successfully completed the self-paced course', x, 510)
  ctx.fillStyle = navy; ctx.font = '700 48px "Bricolage Grotesque Variable", "DM Sans Variable", sans-serif'
  ctx.fillText(course.title, x, 580)
  ctx.fillStyle = muted; ctx.font = '400 24px "DM Sans Variable", sans-serif'
  ctx.fillText('Behaviour and strategy · strategic empathy · reading the unspoken · principled progress', x, 630)
  ctx.fillText('preparation · perception · handling objections', x, 664)
  ctx.fillStyle = '#a94f00'; ctx.font = '600 24px "DM Sans Variable", sans-serif'
  ctx.fillText('Trained in the H.I.T. Method: Hold · Inquire · Translate', x, 730)

  ctx.strokeStyle = '#c9cfdf'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(x, 900); ctx.lineTo(x + 420, 900); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(x + 560, 900); ctx.lineTo(x + 900, 900); ctx.stroke()
  ctx.fillStyle = navy; ctx.font = 'italic 400 40px "DM Sans Variable", sans-serif'
  ctx.fillText(course.certificate.signatory, x, 880)
  ctx.fillStyle = ink; ctx.font = '600 24px "DM Sans Variable", sans-serif'
  ctx.fillText(course.certificate.signatory, x, 940)
  ctx.fillText(date, x + 560, 880)
  ctx.fillStyle = muted; ctx.font = '400 21px "DM Sans Variable", sans-serif'
  ctx.fillText(course.certificate.signatoryRole, x, 972)
  ctx.fillText('Date of completion', x + 560, 940)
  ctx.font = '500 18px "DM Mono", monospace'
  ctx.fillText(`Certificate ID ${id}${verifyAt ? `  ·  Verify at ${verifyAt}` : ''}`, x, 1060)

  if (locked) {
    ctx.save(); ctx.translate(W / 2 + 180, H / 2); ctx.rotate(-0.35)
    ctx.fillStyle = 'rgba(192,58,43,.16)'; ctx.font = '800 150px "Bricolage Grotesque Variable", sans-serif'; ctx.textAlign = 'center'
    ctx.fillText(stamp, 0, 40); ctx.restore()
  }
}

// Small sample certificate for the landing page.
export function CertificateSample({ course }) {
  const ref = useRef()
  useEffect(() => {
    const logo = new Image()
    logo.src = 'img/brand/logo.webp'
    const go = () => draw(ref.current, { name: 'Your Name', course, date: '15 March 2027', id: 'HIT-SAMPLE1', locked: true, stamp: 'SAMPLE', logo: logo.complete && logo.naturalWidth ? logo : null })
    logo.onload = go; logo.onerror = go
  }, [course])
  return <canvas ref={ref} className="cert-sample" aria-label="Sample certificate of completion" />
}

export default function CertificatePage() {
  const { course, modules, user, progress, go, notify, practice, isLive } = useApp()
  const ref = useRef()
  const [ready, setReady] = useState(false)
  const local = courseStats(course, modules, progress, practice)
  // Live site: the server checks everything again with records the browser can't change, and issues
  // the certificate with an ID anyone can verify (api/content.js). Preview: worked out here.
  const [server, setServer] = useState(null) // null while checking
  useEffect(() => {
    if (!isLive || !local.eligible) return
    let on = true
    backend.certificate().then((r) => on && setServer(r || { eligible: false }), (e) => on && setServer({ eligible: false, message: e.message }))
    return () => { on = false }
  }, [isLive, local.eligible, user.name])
  const checking = isLive && local.eligible && !server
  const stats = isLive && local.eligible ? { ...local, eligible: !!server?.eligible } : local
  const dates = Object.values(progress.modules).map((m) => m.completedAt).filter(Boolean).sort()
  const date = new Date((isLive && server?.issuedAt) || dates[dates.length - 1] || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const id = isLive ? server?.id || 'HIT-PENDING' : certId(user)
  const verifyAt = isLive && server?.id ? `${window.location.host}/#/verify/${server.id}` : ''

  useEffect(() => {
    const logo = new Image()
    logo.src = 'img/brand/logo.webp'
    const go2 = () => draw(ref.current, { name: user.name, course, date, id, verifyAt, locked: !stats.eligible, logo: logo.complete && logo.naturalWidth ? logo : null }).then(() => setReady(true))
    logo.onload = go2; logo.onerror = go2
  }, [user.name, stats.eligible, date, id]) // eslint-disable-line react-hooks/exhaustive-deps

  function download() {
    ref.current.toBlob(async (blob) => {
      if (!blob) return notify('Could not create the image. Try again.')
      const r = await saveFile(`HIT-certificate-${user.name.replace(/\s+/g, '-')}.png`, blob)
      if (r === 'failed') notify('The download did not start. Please try again.')
    }, 'image/png')
  }

  return (
    <div className="wrap cert-wrap">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'end' }}>
        <div className="stack" style={{ gap: '.4rem' }}>
          <span className="eyebrow">Certificate</span>
          <h1 style={{ fontSize: 'clamp(1.8rem,4vw,2.4rem)' }}>{stats.eligible ? 'Congratulations, ' + firstName(user) : 'Your certificate'}</h1>
          <p className="muted">{checking ? 'Checking your results…' : stats.eligible ? <>Verified completion · ID {id}{verifyAt && <> · anyone can check it at <a href={`#/verify/${id}`}>{verifyAt}</a></>}</> : server?.message && local.eligible ? server.message : `To unlock it: complete ${course.certificate.requires === 'all' ? `all ${course.modules.length} modules` : 'every released module'} and pass each quiz (${stats.completeCount} of ${stats.required} done)${stats.practiceLevels.length ? `, and pass one role-play at each level in the Arena, our live AI role-play practice (${stats.practicePassed.length} of ${stats.practiceLevels.length} done)` : ''}, and complete your self-evaluation.`}</p>
        </div>
        <div className="row">
          <button className="btn" onClick={() => go('dashboard')}><Icon.arrowL /> Dashboard</button>
          {!stats.eligible && <button className="btn btn-primary" onClick={() => go('progress')}>See what is left</button>}
          {stats.eligible && <button className="btn btn-primary" disabled={!ready} onClick={download}><Icon.download /> Download PNG</button>}
        </div>
      </div>
      {stats.eligible && (
        <div className="card review-ask row">
          <div className="stack" style={{ gap: '.2rem', flex: '1 1 260px', minWidth: 0 }}>
            <strong>How was the course for you?</strong>
            <span className="small muted">Your review helps other professionals decide, and helps us improve the course.</span>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => go('reviews')}>Write a review</button>
        </div>
      )}
      {!stats.eligible && <div style={{ marginBottom: '1.25rem' }}><SelfEvalPending stats={stats} /></div>}
      <CertName />
      <div className="cert-frame"><canvas ref={ref} style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 8 }} aria-label={`Certificate of completion for ${user.name}`} /></div>
      {stats.modulesOk && (() => {
        const se = selfEvalOf(progress), after = afterAnswers(progress)
        return (
          <div className="stack" style={{ marginTop: '2rem' }}>
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'end' }}>
              <div className="stack" style={{ gap: '.3rem' }}>
                <span className="eyebrow">Final evaluation</span>
                <h2 style={{ fontSize: '1.5rem' }}>Your before and after</h2>
              </div>
              {after && <button className="btn btn-sm" onClick={() => go('selfeval', { phase: 'results' })}>See all answers</button>}
            </div>
            {after ? <EvalChart before={se.before?.answers} after={after} />
              : <p className="muted">Rate each module's statements on its "Key takeaways" page to see your before and after here.</p>}
          </div>
        )
      })()}
    </div>
  )
}

// Lets the student check the name printed on the certificate, and change it on the "My name" screen
// (a Google or Facebook account can carry a nickname or a short name).
function CertName() {
  const { user, go } = useApp()
  return (
    <div className="card cert-name row">
      <span className="small"><span className="muted">Name on your certificate:</span> <strong>{user.name || 'not set yet'}</strong></span>
      <button className="btn btn-ghost btn-sm" onClick={() => go('account')}>Change name</button>
    </div>
  )
}

// Public page (no sign-in): anyone, for example an employer, can check a certificate by its ID.
// Shows only the name, the course and the date.
export function VerifyCertificate({ id }) {
  const { go } = useApp()
  const [r, setR] = useState(null)
  useEffect(() => {
    let on = true
    if (!id) { setR({ valid: false }); return }
    backend.verifyCertificate(id).then((x) => on && setR(x), () => on && setR({ error: true }))
    return () => { on = false }
  }, [id])
  const date = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <div className="wrap" style={{ maxWidth: 640, padding: '3rem 0' }}>
      <div className="card stack" style={{ gap: '.8rem', padding: '1.75rem' }}>
        <span className="eyebrow">Certificate check</span>
        {!r ? <p className="muted">Checking certificate {id}…</p>
          : r.error ? <p>The check could not be completed. Please try again in a moment.</p>
          : r.valid ? (
            <>
              <h1 style={{ fontSize: '1.6rem' }}><Icon.check width="22" height="22" /> Valid certificate</h1>
              <p><strong>{r.name}</strong> completed the self-paced course <strong>{r.course}</strong> by Human Interactions Translated.</p>
              <p className="small muted">Certificate ID {r.id} · issued {date(r.issuedAt)}</p>
            </>
          ) : (
            <>
              <h1 style={{ fontSize: '1.6rem' }}>{r.revoked ? 'This certificate has been withdrawn' : 'No certificate found'}</h1>
              <p className="muted">{r.revoked ? `Certificate ${id} is no longer valid.` : `There is no certificate with the ID ${id || '(none)'}. Please check the ID exactly as printed on the certificate.`}</p>
            </>
          )}
        <div className="row"><button className="btn btn-sm" onClick={() => go('landing')}>About the course</button></div>
      </div>
    </div>
  )
}
