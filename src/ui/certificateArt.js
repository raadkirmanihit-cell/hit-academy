// Drawing of the certificate of completion (canvas, A4 landscape ratio).
//
// Design (Raad, 2026-12-31): "the invitation". White paper, a fine navy and gold double frame, a faint
// navy wash from the top-left and an orange wash from the bottom-right (inside the frame only), the
// name in calligraphy, and the matte gold seal with a navy ring and a gold-and-white logo.
//
// Built to be hard to copy: a server-issued ID printed on the page and inside the seal, and a QR code
// that opens the public check page, which redraws the genuine certificate for comparison.
// The seal is only drawn on a released certificate. Previews are translucent, carry a large PREVIEW
// watermark and show an empty place for the seal.
import QRCode from 'qrcode'

export const W = 1600, H = 1131
const NAVY = '#0b1a44', ORANGE = '#f7861b', MUTED = '#5d6888', SOFT = '#3a4566', ORANGE_INK = '#a94f00', GOLD = '#c9a25a'
const SERIF = '"Cormorant Garamond", Georgia, serif', SCRIPT = '"Pinyon Script", "Cormorant Garamond", cursive', MONO = '"DM Mono", monospace'
// Where the seal sits, in canvas pixels (also used to place the animated seal over the canvas).
export const SEAL = { x: 800, y: 951, r: 88 }
const EDGE = 64 // white margin outside the double frame

// What the holder learned: one line per module, in the course's own words. No longer printed on the
// certificate (2026-12-31 design); kept for the check page and other uses.
export const COMPETENCIES = [
  'Diagnose behaviour and choose a strategy that fits the situation',
  'Stay composed and lower tension with strategic empathy',
  'Read the real yes, no and pause, including across cultures',
  'Turn fixed positions into interests, options and fair criteria',
  'Prepare goals, walk-away points, alternatives and leverage',
  'Shape perception ethically with framing, anchors and fairness',
  'Recognise pressure tactics and answer objections with integrity',
]

// The seal's logo, recoloured gold and white (public/img/brand/logo-seal-gold.webp).
let sealLogo = null, sealLogoReady = null
function loadSealLogo() {
  if (!sealLogoReady) sealLogoReady = new Promise((resolve) => {
    const i = new Image()
    i.onload = () => { sealLogo = i.naturalWidth ? i : null; resolve() }
    i.onerror = () => resolve()
    i.src = 'img/brand/logo-seal-gold.webp'
  })
  return sealLogoReady
}

export async function loadFonts() {
  try {
    await Promise.all([
      loadSealLogo(),
      ...[`400 40px ${SERIF}`, `italic 400 40px ${SERIF}`, `500 20px ${SERIF}`, `600 40px ${SERIF}`, `400 60px ${SCRIPT}`, '500 18px "DM Mono"', '400 12px "DM Mono"', '800 60px "Bricolage Grotesque Variable"'].map((f) => document.fonts.load(f)),
    ])
    await document.fonts.ready
  } catch { /* fonts are optional */ }
}

// QR code on a white tile: navy modules, orange centres in the three corner squares.
// Dark-on-light keeps it readable by every phone camera.
function qr(ctx, text, x, y, size) {
  const q = QRCode.create(text, { errorCorrectionLevel: 'Q' })
  const n = q.modules.size, pad = 2, cell = size / (n + pad * 2)
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, size, size)
  const eye = (r, c) => [[0, 0], [0, n - 7], [n - 7, 0]].some(([r0, c0]) => r >= r0 + 2 && r <= r0 + 4 && c >= c0 + 2 && c <= c0 + 4)
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!q.modules.get(r, c)) continue
    ctx.fillStyle = eye(r, c) ? '#d9690a' : NAVY
    ctx.fillRect(x + (c + pad) * cell, y + (r + pad) * cell, Math.ceil(cell), Math.ceil(cell))
  }
}

function fit(ctx, text, max, font, start, min) {
  let size = start
  do { ctx.font = font(size); size -= 2 } while (ctx.measureText(text).width > max && size > min)
}

// Text with letter spacing, drawn character by character (canvas letterSpacing isn't in every browser).
function spaced(ctx, text, x, y, gap, align = 'center') {
  const chars = [...text], widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1)
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x
  const keep = ctx.textAlign; ctx.textAlign = 'left'
  chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i] + gap })
  ctx.textAlign = keep
  return total
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
const word = (n) => WORDS[n] || String(n)

// Everything except the seal and the preview effects.
function body(ctx, { name, course, date, id, logo, verifyUrl, showQr, accLogo }) {
  // paper
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H)
  // faint navy and orange washes, inside the frame only
  ctx.save(); ctx.beginPath(); ctx.rect(EDGE, EDGE, W - EDGE * 2, H - EDGE * 2); ctx.clip()
  for (const [cx, cy, rgb, a] of [[0, 0, '11,26,68', 0.09], [W, H, '247,134,27', 0.12]]) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(W * 0.75, H * 0.75)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.6, `rgba(${rgb},0)`)
    ctx.fillStyle = g; ctx.fillRect(-2, -2, 4, 4); ctx.restore()
  }
  ctx.restore()
  // double frame: navy hairline, gold hairline inside it
  ctx.lineWidth = 1.5
  ctx.strokeStyle = 'rgba(11,26,68,.55)'; ctx.strokeRect(EDGE, EDGE, W - EDGE * 2, H - EDGE * 2)
  ctx.strokeStyle = 'rgba(201,162,90,.9)'; ctx.lineWidth = 1; ctx.strokeRect(EDGE + 8, EDGE + 8, W - EDGE * 2 - 16, H - EDGE * 2 - 16)

  // logo in a fine gold ring, house name
  ctx.textAlign = 'center'
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(W / 2, 160, 42, 0, Math.PI * 2); ctx.stroke()
  if (logo) ctx.drawImage(logo, W / 2 - 34, 126, 68, 68)
  ctx.fillStyle = NAVY; ctx.font = `500 19px ${SERIF}`; spaced(ctx, 'HUMAN INTERACTIONS TRANSLATED', W / 2, 232, 9)
  ctx.fillStyle = ORANGE_INK; ctx.font = `400 14px ${MONO}`; spaced(ctx, 'ACADEMY', W / 2, 260, 10)

  // QR top-right (released only), with the ID beside it
  const qs = 76, qx = W - 100 - qs, qy = 100
  ctx.textAlign = 'right'; ctx.fillStyle = MUTED; ctx.font = `400 10px ${MONO}`
  if (showQr && verifyUrl) {
    qr(ctx, verifyUrl, qx, qy, qs)
    spaced(ctx, 'SCAN TO VERIFY', qx - 12, qy + 32, 2, 'right'); spaced(ctx, id, qx - 12, qy + 50, 2, 'right')
  } else {
    ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(11,26,68,.35)'; ctx.lineWidth = 1.2; ctx.strokeRect(qx, qy, qs, qs); ctx.restore()
    spaced(ctx, 'QR CODE', qx - 12, qy + 32, 2, 'right'); spaced(ctx, 'ON RELEASE', qx - 12, qy + 50, 2, 'right')
  }

  // accreditation badge top-left (only when course.certificate.accreditation is set and its logo loaded)
  const acc = course.certificate.accreditation
  if (acc && accLogo) {
    const ax = 137, ay = 138, ar = 37
    ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, ar, 0, Math.PI * 2); ctx.clip()
    const k = Math.min((ar * 2) / accLogo.naturalWidth, (ar * 2) / accLogo.naturalHeight)
    ctx.drawImage(accLogo, ax - accLogo.naturalWidth * k / 2, ay - accLogo.naturalHeight * k / 2, accLogo.naturalWidth * k, accLogo.naturalHeight * k)
    ctx.restore()
    ctx.fillStyle = MUTED; ctx.font = `400 10px ${MONO}`
    if (acc.title) spaced(ctx, acc.title.toUpperCase(), ax + ar + 14, ay - 4, 2, 'left')
    if (acc.detail) spaced(ctx, acc.detail.toUpperCase(), ax + ar + 14, ay + 14, 2, 'left')
  }

  // the certification
  ctx.textAlign = 'center'
  ctx.fillStyle = SOFT; ctx.font = `italic 400 40px ${SERIF}`; ctx.fillText('is honoured to certify that', W / 2, 348)
  ctx.fillStyle = NAVY
  fit(ctx, name, 1160, (sz) => `400 ${sz}px ${SCRIPT}`, 150, 70)
  ctx.fillText(name, W / 2, 478)
  // flourish
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.moveTo(W / 2 - 130, 550); ctx.lineTo(W / 2 - 25, 550); ctx.moveTo(W / 2 + 25, 550); ctx.lineTo(W / 2 + 130, 550); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(W / 2 - 20, 550); ctx.quadraticCurveTo(W / 2 - 10, 541, W / 2, 550); ctx.quadraticCurveTo(W / 2 + 10, 559, W / 2 + 20, 550); ctx.stroke()
  ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.arc(W / 2, 550, 2.5, 0, Math.PI * 2); ctx.fill()

  ctx.fillStyle = SOFT; ctx.font = `italic 400 28px ${SERIF}`; ctx.fillText('has successfully completed the professional course in', W / 2, 607)
  ctx.fillStyle = NAVY
  let cs = 40
  do { ctx.font = `600 ${cs}px ${SERIF}`; cs -= 2 } while (spacedWidth(ctx, course.title.toUpperCase(), cs * 0.18) > W - 260 && cs > 24)
  spaced(ctx, course.title.toUpperCase(), W / 2, 660, (cs + 2) * 0.18)

  // facts, in words
  const parts = []
  if (course.certificate.hours) parts.push(`${word(course.certificate.hours)} hours of training`)
  parts.push(`${word(course.modules.length)} modules, every quiz passed`)
  const lv = (course.certificate.practiceLevels || []).length
  if (lv) parts.push(`live role-plays at ${word(lv)} levels`)
  ctx.font = `400 21px ${SERIF}`
  const dot = '   ·   ', ws = parts.map((p) => ctx.measureText(p).width), dw = ctx.measureText(dot).width
  let fx = W / 2 - (ws.reduce((a, b) => a + b, 0) + dw * (parts.length - 1)) / 2
  ctx.textAlign = 'left'
  parts.forEach((p, i) => {
    ctx.fillStyle = SOFT; ctx.fillText(p, fx, 702); fx += ws[i]
    if (i < parts.length - 1) { ctx.fillStyle = GOLD; ctx.fillText(dot, fx, 702); fx += dw }
  })

  // the H.I.T. Method
  ctx.textAlign = 'center'; ctx.fillStyle = MUTED; ctx.font = `italic 400 21px ${SERIF}`
  ctx.fillText('Trained in the H.I.T. Method', W / 2, 752)
  const words = ['HOLD', 'INQUIRE', 'TRANSLATE'], sep = '  ·  ', gap = 5
  const wfont = (first) => `${first ? 600 : 400} 21px ${SERIF}`
  const wOf = (t) => { ctx.font = wfont(true); const a = ctx.measureText(t[0]).width; ctx.font = wfont(false); return a + gap + spacedWidth(ctx, t.slice(1), gap) }
  ctx.font = wfont(false); const sw = spacedWidth(ctx, sep, gap)
  let hx = W / 2 - (words.reduce((a, t) => a + wOf(t), 0) + sw * (words.length - 1)) / 2
  words.forEach((t, i) => {
    ctx.textAlign = 'left'; ctx.font = wfont(true); ctx.fillStyle = ORANGE; ctx.fillText(t[0], hx, 786)
    hx += ctx.measureText(t[0]).width + gap
    ctx.font = wfont(false); ctx.fillStyle = NAVY; hx += spaced(ctx, t.slice(1), hx, 786, gap, 'left')
    if (i < words.length - 1) { ctx.fillStyle = MUTED; hx += gap + spaced(ctx, sep, hx + gap, 786, gap, 'left') + gap }
  })

  // signature and date
  const cols = [340, W - 340], ly = 948
  ctx.strokeStyle = 'rgba(11,26,68,.6)'; ctx.lineWidth = 1
  for (const cx of cols) { ctx.beginPath(); ctx.moveTo(cx - 150, ly); ctx.lineTo(cx + 150, ly); ctx.stroke() }
  ctx.textAlign = 'center'; ctx.fillStyle = NAVY
  ctx.font = `400 46px ${SCRIPT}`; ctx.fillText(course.certificate.signatory, cols[0], ly - 18)
  ctx.font = `italic 400 34px ${SERIF}`; ctx.fillText(date, cols[1], ly - 20)
  ctx.font = `600 15px ${SERIF}`
  spaced(ctx, course.certificate.signatory.toUpperCase(), cols[0], ly + 28, 5); spaced(ctx, 'DATE', cols[1], ly + 28, 5)
  ctx.fillStyle = MUTED; ctx.font = `italic 400 17px ${SERIF}`
  ctx.fillText(course.certificate.signatoryTitle || 'Founder', cols[0], ly + 52)
  ctx.fillText(course.certificate.place || 'Offenbach am Main', cols[1], ly + 52)
}

function spacedWidth(ctx, text, gap) {
  const chars = [...text]
  return chars.reduce((a, c) => a + ctx.measureText(c).width, 0) + gap * (chars.length - 1)
}

function wrap(ctx, text, max) {
  const lines = []; let cur = ''
  for (const word of text.split(' ')) {
    const t = cur ? cur + ' ' + word : word
    if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = word } else cur = t
  }
  return cur ? [...lines, cur] : lines
}



// The seal: only ever drawn on a released certificate. cx, cy, r in the target canvas's pixels.
// Matte antique gold (no gloss), toothed rim with engraved ridges, a navy ring with gold lettering
// and the ID, and the H.I.T. logo recoloured gold and white with dark gold circles (Raad, 2026-12-31).
export function drawSeal(ctx, cx, cy, r, { id, logo }) {
  const GOLD_DARK = '#9c7a3c', k = r / 100 // drawn in a 200-unit box, like the approved picture
  const P = (rr, a) => [cx + rr * k * Math.cos(a), cy + rr * k * Math.sin(a)]
  ctx.save()
  // toothed rim with a soft shadow
  ctx.shadowColor = 'rgba(11,26,68,.2)'; ctx.shadowBlur = 6 * k; ctx.shadowOffsetY = 3 * k
  ctx.beginPath()
  for (let i = 0; i < 120; i++) { const [x, y] = P(i % 2 ? 92 : 98, (i / 120) * Math.PI * 2); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y) }
  ctx.closePath(); ctx.fillStyle = GOLD; ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.strokeStyle = GOLD_DARK; ctx.lineWidth = Math.max(1, k)
  ctx.beginPath(); ctx.arc(cx, cy, 89 * k, 0, Math.PI * 2); ctx.stroke()
  // engraved ridges
  ctx.lineWidth = Math.max(0.6, 0.7 * k)
  for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(...P(80, a)); ctx.lineTo(...P(88, a)); ctx.stroke() }
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(cx, cy, 79 * k, 0, Math.PI * 2); ctx.fill()
  ctx.lineWidth = Math.max(1, k); ctx.stroke()
  // navy lettering ring
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(cx, cy, 76 * k, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = GOLD; ctx.font = `400 ${9.6 * k}px ${MONO}`
  ringText(ctx, `HUMAN INTERACTIONS TRANSLATED  ·  VERIFIED ${id}  ·`, cx, cy, 64 * k, 1.5 * k)
  // gold centre ring and the logo on white
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(cx, cy, 50 * k, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, 46 * k, 0, Math.PI * 2); ctx.fill()
  const img = sealLogo || logo
  if (img) {
    ctx.drawImage(img, cx - 44 * k, cy - 44 * k, 88 * k, 88 * k)
    if (sealLogo) {
      ctx.strokeStyle = '#96722f'; ctx.lineWidth = 1.6 * k; ctx.beginPath(); ctx.arc(cx, cy, 43.4 * k, 0, Math.PI * 2); ctx.stroke()
      ctx.lineWidth = 1.3 * k; ctx.beginPath(); ctx.arc(cx, cy, 22.9 * k, 0, Math.PI * 2); ctx.stroke()
    }
  } else {
    ctx.textAlign = 'center'; ctx.fillStyle = GOLD_DARK; ctx.font = `600 ${26 * k}px ${SERIF}`; ctx.fillText('H.I.T.', cx, cy + 9 * k)
  }
  ctx.restore()
}

// Text right round a circle, clockwise, starting at the left.
function ringText(ctx, text, cx, cy, r, gap) {
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  let a = Math.PI
  for (const c of text) {
    const w = ctx.measureText(c).width
    a += (w / 2) / r
    ctx.save(); ctx.translate(cx + r * Math.cos(a), cy + r * Math.sin(a)); ctx.rotate(a + Math.PI / 2); ctx.fillText(c, 0, 0); ctx.restore()
    a += (w / 2 + gap) / r
  }
  ctx.restore()
}

// Main entry. state: 'released' (seal drawn unless withSeal is false), 'preview' or 'sample'.
export async function drawCertificate(canvas, opts) {
  const { state = 'preview', withSeal = true, watermark = 'PREVIEW' } = opts
  await loadFonts()
  canvas.width = W; canvas.height = H
  const ctx = canvas.getContext('2d')
  if (state === 'released') {
    body(ctx, { ...opts, showQr: true })
    if (withSeal) drawSeal(ctx, SEAL.x, SEAL.y, SEAL.r, opts)
    return
  }
  // Preview and sample: drawn on a separate layer, then laid down translucent.
  const layer = document.createElement('canvas'); layer.width = W; layer.height = H
  body(layer.getContext('2d'), { ...opts, showQr: false })
  ctx.fillStyle = '#eef0f5'; ctx.fillRect(0, 0, W, H)
  ctx.globalAlpha = state === 'sample' ? 0.85 : 0.5; ctx.drawImage(layer, 0, 0); ctx.globalAlpha = 1
  // empty place for the seal
  ctx.save(); ctx.setLineDash([10, 9]); ctx.strokeStyle = 'rgba(11,26,68,.45)'; ctx.lineWidth = 3
  ctx.beginPath(); ctx.arc(SEAL.x, SEAL.y, SEAL.r * 0.9, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(11,26,68,.6)'; ctx.font = '500 12px "DM Mono", monospace'
  ctx.fillText('YOUR SEAL IS', SEAL.x, SEAL.y - 12); ctx.fillText('RELEASED WHEN', SEAL.x, SEAL.y + 5); ctx.fillText('YOU PASS', SEAL.x, SEAL.y + 22)
  // small repeated watermark across the page
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.42)
  ctx.fillStyle = 'rgba(11,26,68,.05)'; ctx.font = '700 26px "DM Mono", monospace'; ctx.textAlign = 'center'
  for (let y = -900; y <= 900; y += 92) ctx.fillText(Array(8).fill(state === 'sample' ? 'SAMPLE' : 'NOT YET RELEASED').join('      '), (y / 92) % 2 ? 120 : 0, y)
  // big watermark
  ctx.fillStyle = 'rgba(11,26,68,.12)'; ctx.font = '800 300px "Bricolage Grotesque Variable", sans-serif'
  ctx.fillText(watermark, 0, 100)
  ctx.strokeStyle = 'rgba(11,26,68,.24)'; ctx.lineWidth = 2.5; ctx.strokeText(watermark, 0, 100)
  ctx.restore()
}
