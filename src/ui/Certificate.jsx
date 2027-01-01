import { firstName } from '../platform/names.js'
import { backend } from '../platform/backend.js'
import { useEffect, useRef, useState } from 'react'
import { useApp } from '../App.jsx'
import { courseStats } from '../platform/progress.js'
import { Icon } from './icons.jsx'
import { saveFile } from '../platform/files.js'
import { W, H, SEAL, drawCertificate, drawSeal, loadFonts } from './certificateArt.js'
import { EvalChart, SelfEvalPending, afterAnswers, selfEvalOf } from './SelfEval.jsx'

function certId(user) {
  let h = 0
  for (const ch of user.id + user.email) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return 'HIT-' + h.toString(36).toUpperCase().padStart(7, '0')
}

function loadLogo() {
  return new Promise((resolve) => {
    const logo = new Image()
    logo.onload = () => resolve(logo.naturalWidth ? logo : null); logo.onerror = () => resolve(null)
    logo.src = 'img/brand/logo.webp'
  })
}

// The accreditation logo, only when the course config names one (see course.certificate.accreditation).
function loadAcc(course) {
  const src = course.certificate.accreditation?.logo
  if (!src) return Promise.resolve(null)
  return new Promise((resolve) => { const i = new Image(); i.onload = () => resolve(i.naturalWidth ? i : null); i.onerror = () => resolve(null); i.src = src })
}

const verifyUrlOf = (id) => `${window.location.origin}${window.location.pathname}#/verify/${id}`

// The seal, drawn on its own canvas over the certificate so it can be "released" with an animation.
// It is only ever shown on a released certificate.
function SealOverlay({ id, date, animate }) {
  const ref = useRef()
  const box = { x: SEAL.x - SEAL.r * 1.4, y: SEAL.y - SEAL.r * 1.4, w: SEAL.r * 2.8, h: SEAL.r * 3.1 }
  useEffect(() => {
    const c = ref.current, scale = 2
    c.width = box.w * scale; c.height = box.h * scale
    Promise.all([loadFonts(), loadLogo()]).then(([, logo]) => {
      const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height)
      drawSeal(ctx, (SEAL.x - box.x) * scale, (SEAL.y - box.y) * scale, SEAL.r * scale, { id, date, logo })
    })
  }, [id, date]) // eslint-disable-line react-hooks/exhaustive-deps
  const style = { left: `${box.x / W * 100}%`, top: `${box.y / H * 100}%`, width: `${box.w / W * 100}%`, height: `${box.h / H * 100}%` }
  return (
    <div className={`cert-seal${animate ? ' cert-seal-drop' : ''}`} style={style} aria-hidden="true">
      {animate && <span className="cert-seal-ring" />}
      <canvas ref={ref} />
    </div>
  )
}

// Small sample certificate for the landing page.
export function CertificateSample({ course }) {
  const ref = useRef()
  useEffect(() => {
    Promise.all([loadLogo(), loadAcc(course)]).then(([logo, accLogo]) => drawCertificate(ref.current, { accLogo, state: 'sample', watermark: 'SAMPLE', name: 'Your Name', course, date: '15 March 2027', id: 'HIT-SAMPLE1', logo }))
  }, [course])
  return <canvas ref={ref} className="cert-sample" aria-label="Sample certificate of completion" />
}

export default function CertificatePage() {
  const { course, modules, user, progress, go, notify, practice, isLive, markCertified } = useApp()
  const ref = useRef()
  const [ready, setReady] = useState(false)
  const local = courseStats(course, modules, progress, practice)
  // Live site: the server checks everything again with records the browser can't change, and issues
  // the certificate with an ID anyone can verify (api/content.js). Preview: worked out here.
  // The server is always asked, so a certificate issued earlier is found even if the course has gained
  // lessons or requirements since. Once issued, it is remembered with the progress (progress.certified),
  // and the student stays finished for good (see isCertified in platform/progress.js).
  const [server, setServer] = useState(null) // null while checking
  useEffect(() => {
    if (!isLive) return
    let on = true
    backend.certificate().then((r) => on && setServer(r || { eligible: false }), (e) => on && setServer({ eligible: false, message: e.message }))
    return () => { on = false }
  }, [isLive, local.eligible, user.name])
  const issued = isLive ? (server?.eligible && server.id && !server.revoked ? server.id : null) : (local.eligible ? certId(user) : null)
  useEffect(() => { if (issued) markCertified(issued) }, [issued]) // eslint-disable-line react-hooks/exhaustive-deps
  const checking = isLive && (local.eligible || local.certified) && !server
  const stats = isLive && local.eligible ? { ...local, eligible: !!server?.eligible } : isLive && server?.eligible ? { ...local, eligible: true } : local
  const dates = Object.values(progress.modules).map((m) => m.completedAt).filter(Boolean).sort()
  const date = new Date((isLive && server?.issuedAt) || dates[dates.length - 1] || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const id = isLive ? server?.id || 'HIT-PENDING' : certId(user)
  const verifyAt = isLive && server?.id ? `${window.location.host}/#/verify/${server.id}` : ''

  const released = !!stats.eligible && !checking
  // The seal drops onto the certificate once per visit to this page (not for reduced motion).
  const [animate] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    setReady(false)
    let on = true
    Promise.all([loadLogo(), loadAcc(course)]).then(([logo, accLogo]) => drawCertificate(ref.current, { accLogo, state: released ? 'released' : 'preview', withSeal: false, name: user.name, course, date, id, verifyUrl: verifyUrlOf(id), logo })).then(() => on && setReady(true))
    return () => { on = false }
  }, [user.name, released, date, id]) // eslint-disable-line react-hooks/exhaustive-deps

  // The download always carries the seal, drawn at full size into the picture.
  async function download() {
    const c = document.createElement('canvas')
    await drawCertificate(c, { accLogo: await loadAcc(course), state: 'released', name: user.name, course, date, id, verifyUrl: verifyUrlOf(id), logo: await loadLogo() })
    c.toBlob(async (blob) => {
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
      <div className={`cert-frame${released ? ' cert-released' : ' cert-preview'}`}>
        <div className="cert-stage">
          <canvas ref={ref} aria-label={released ? `Certificate of completion for ${user.name}` : 'Preview of your certificate. It is released when you pass.'} />
          {released && ready && <SealOverlay id={id} date={date} animate={animate} />}
        </div>
        {!released && !checking && <p className="small muted cert-preview-note">This is a preview. Your certificate, its seal and its QR code are released when you have passed everything above.</p>}
      </div>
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
    <div className="wrap stack" style={{ maxWidth: 980, padding: '3rem 0', gap: '1.5rem' }}>
      <div className="card stack" style={{ gap: '.8rem', padding: '1.75rem' }}>
        <span className="eyebrow">Certificate check</span>
        {!r ? <p className="muted">Checking certificate {id}…</p>
          : r.error ? <p>The check could not be completed. Please try again in a moment.</p>
          : r.valid ? (
            <>
              <h1 style={{ fontSize: '1.6rem' }}><Icon.check width="22" height="22" /> Valid certificate</h1>
              <p><strong>{r.name}</strong> completed the self-paced course <strong>{r.course}</strong> by Human Interactions Translated.</p>
              <p className="small muted">Certificate ID {r.id} · issued {date(r.issuedAt)}</p>
              <p className="small">Below is the certificate as we issued it. Compare it with the copy you were given: the name, date, ID and the background pattern (unique to every certificate) should all match.</p>
            </>
          ) : (
            <>
              <h1 style={{ fontSize: '1.6rem' }}>{r.revoked ? 'This certificate has been withdrawn' : 'No certificate found'}</h1>
              <p className="muted">{r.revoked ? `Certificate ${id} is no longer valid.` : `There is no certificate with the ID ${id || '(none)'}. Please check the ID exactly as printed on the certificate.`}</p>
            </>
          )}
        <div className="row"><button className="btn btn-sm" onClick={() => go('landing')}>About the course</button></div>
      </div>
      {r?.valid && <IssuedCertificate r={r} date={date(r.issuedAt)} />}
    </div>
  )
}

// The genuine certificate, redrawn from the server's record on the public check page.
function IssuedCertificate({ r, date }) {
  const { course } = useApp()
  const ref = useRef()
  useEffect(() => {
    Promise.all([loadLogo(), loadAcc(course)]).then(([logo, accLogo]) => drawCertificate(ref.current, { accLogo, state: 'released', name: r.name, course: { ...course, title: r.course || course.title }, date, id: r.id, verifyUrl: verifyUrlOf(r.id), logo }))
  }, [r.id, r.name, date]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="cert-frame cert-released"><div className="cert-stage"><canvas ref={ref} aria-label={`Certificate of completion for ${r.name}`} /></div></div>
}
