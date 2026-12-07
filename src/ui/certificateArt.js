// Drawing of the certificate of completion (canvas, A4 landscape ratio).
//
// Built to be hard to copy: a server-issued ID printed on the page and inside the seal, and a QR code
// that opens the public check page, which redraws the genuine certificate for comparison.
// The seal is only drawn on a released certificate. Previews are translucent, carry a large PREVIEW
// watermark and show an empty place for the seal.
import QRCode from 'qrcode'

export const W = 1600, H = 1131
const NAVY = '#0b1a44', ORANGE = '#f7861b', INK = '#1b2547', MUTED = '#5d6888', PAPER = '#fbfaf6', ORANGE_INK = '#a94f00'
// Where the seal sits, in canvas pixels (also used to place the animated seal over the canvas).
export const SEAL = { x: 1360, y: 950, r: 110 }

// What the holder learned: one line per module, in the course's own words.
export const COMPETENCIES = [
  'Diagnose behaviour and choose a strategy that fits the situation',
  'Stay composed and lower tension with strategic empathy',
  'Read the real yes, no and pause, including across cultures',
  'Turn fixed positions into interests, options and fair criteria',
  'Prepare goals, walk-away points, alternatives and leverage',
  'Shape perception ethically with framing, anchors and fairness',
  'Recognise pressure tactics and answer objections with integrity',
]

export async function loadFonts() {
  try {
    await Promise.all(['italic 400 40px "DM Sans Variable"', '400 30px "DM Sans Variable"', '700 30px "DM Sans Variable"', '750 60px "Bricolage Grotesque Variable"', '500 18px "DM Mono"', '400 12px "DM Mono"'].map((f) => document.fonts.load(f)))
    await document.fonts.ready
  } catch { /* fonts are optional */ }
}

// QR code on a soft ivory tile inside the navy corner: navy modules, orange centres in the three
// corner squares. Dark-on-light keeps it readable by every phone camera.
function qr(ctx, text, x, y, size) {
  const q = QRCode.create(text, { errorCorrectionLevel: 'Q' })
  const n = q.modules.size, pad = 2, cell = size / (n + pad * 2)
  ctx.fillStyle = '#fbf3e4'; roundRect(ctx, x, y, size, size, 10); ctx.fill()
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

// Everything except the seal and the preview effects.
function body(ctx, { name, course, date, id, logo, verifyUrl, showQr, accLogo }) {
  // navy edge, ivory card with a soft warm glow
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, H)
  const card = ctx.createRadialGradient(W / 2, H * 0.42, 80, W / 2, H / 2, W * 0.7)
  card.addColorStop(0, '#fffefb'); card.addColorStop(1, '#f6f1e6')
  ctx.fillStyle = card; ctx.fillRect(24, 24, W - 48, H - 48)
  corners(ctx)
  // fine double frame in orange
  ctx.strokeStyle = 'rgba(247,134,27,.9)'; ctx.lineWidth = 2.5; ctx.strokeRect(48, 48, W - 96, H - 96)
  ctx.strokeStyle = 'rgba(247,134,27,.45)'; ctx.lineWidth = 1; ctx.strokeRect(56, 56, W - 112, H - 112)

  // header: logo and brand left, QR right
  if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(156, 146, 64, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip(); ctx.drawImage(logo, 92, 82, 128, 128); ctx.restore() }
  ctx.textAlign = 'left'; ctx.fillStyle = NAVY; ctx.font = '600 21px "DM Mono", monospace'
  ctx.fillText('HUMAN INTERACTIONS', 238, 130); ctx.fillText('TRANSLATED', 238, 156)
  ctx.fillStyle = ORANGE_INK; ctx.font = '600 17px "DM Mono", monospace'; ctx.fillText('A C A D E M Y', 238, 184)

  const qs = 112, qx = W - 66 - qs, qy = 70
  ctx.textAlign = 'center'
  if (showQr && verifyUrl) {
    qr(ctx, verifyUrl, qx, qy, qs)
    ctx.fillStyle = 'rgba(251,243,228,.85)'; ctx.font = '500 11px "DM Mono", monospace'
    ctx.fillText('SCAN TO VERIFY', qx + qs / 2, qy + qs + 20)
  } else {
    ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(251,243,228,.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(qx, qy, qs, qs); ctx.restore()
    ctx.fillStyle = 'rgba(251,243,228,.75)'; ctx.font = '500 11px "DM Mono", monospace'
    ctx.fillText('QR CODE', qx + qs / 2, qy + 48); ctx.fillText('ON RELEASE', qx + qs / 2, qy + 64)
  }

  // title block
  ctx.textAlign = 'center'
  ctx.fillStyle = NAVY; ctx.font = '750 72px "Bricolage Grotesque Variable", "DM Sans Variable", sans-serif'
  const t1 = 'Certificate of ', t2 = 'Completion'
  const w1 = ctx.measureText(t1).width, w2 = ctx.measureText(t2).width
  ctx.textAlign = 'left'; ctx.fillText(t1, W / 2 - (w1 + w2) / 2, 250)
  ctx.fillStyle = ORANGE; ctx.fillText(t2, W / 2 - (w1 + w2) / 2 + w1, 250); ctx.textAlign = 'center'
  ctx.fillStyle = INK; ctx.font = 'italic 400 26px "DM Sans Variable", sans-serif'
  ctx.fillText('This is to confirm that', W / 2, 310)
  ctx.fillStyle = NAVY
  fit(ctx, name, W - 520, (s) => `750 ${s}px "Bricolage Grotesque Variable", "DM Sans Variable", sans-serif`, 82, 40)
  ctx.fillText(name, W / 2, 382)
  const nw = Math.min(ctx.measureText(name).width + 60, W - 460)
  const grad = ctx.createLinearGradient(W / 2 - nw / 2, 0, W / 2 + nw / 2, 0)
  grad.addColorStop(0, 'rgba(247,134,27,0)'); grad.addColorStop(0.15, ORANGE); grad.addColorStop(0.85, ORANGE); grad.addColorStop(1, 'rgba(247,134,27,0)')
  ctx.fillStyle = grad; ctx.fillRect(W / 2 - nw / 2, 404, nw, 4)
  ctx.fillStyle = INK; ctx.font = '400 25px "DM Sans Variable", sans-serif'
  ctx.fillText('has completed the self-paced professional course', W / 2, 456)
  ctx.fillStyle = NAVY; ctx.font = '700 42px "Bricolage Grotesque Variable", "DM Sans Variable", sans-serif'
  ctx.fillText(course.title, W / 2, 510)
  ctx.fillStyle = MUTED; ctx.font = '400 20px "DM Sans Variable", sans-serif'
  const levels = (course.certificate.practiceLevels || []).join(', ').replace(/, ([^,]*)$/, ' and $1')
  const hours = course.certificate.hours ? `${course.certificate.hours} hours of training  ·  ` : ''
  const facts = `${hours}${course.modules.length} modules  ·  every module quiz passed (80% pass mark)${levels ? `  ·  live AI role-plays passed at ${levels} level` : ''}`
  fit(ctx, facts, W - 300, (sz) => `400 ${sz}px "DM Sans Variable", sans-serif`, 20, 15)
  ctx.fillText(facts, W / 2, 550)

  // H.I.T. Method band
  const by = 580, bh = 96, bx = 170, bw = W - 340
  ctx.fillStyle = 'rgba(247,134,27,.06)'; roundRect(ctx, bx, by, bw, bh, 16); ctx.fill()
  ctx.strokeStyle = 'rgba(247,134,27,.45)'; ctx.lineWidth = 1.5; roundRect(ctx, bx, by, bw, bh, 16); ctx.stroke()
  ctx.textAlign = 'left'; ctx.fillStyle = ORANGE_INK; ctx.font = '500 15px "DM Mono", monospace'
  ctx.fillText('TRAINED IN', bx + 30, by + 42); ctx.fillStyle = NAVY; ctx.font = '700 22px "DM Sans Variable", sans-serif'; ctx.fillText('The H.I.T. Method', bx + 30, by + 68)
  const parts = [
    ['H', 'Hold', 'Stay steady under pressure and give ground only by choice'],
    ['I', 'Inquire', 'Ask, label and listen until the real need is clear'],
    ['T', 'Translate', 'Turn what both sides need into a deal both can say yes to'],
  ]
  parts.forEach(([l, w, s], i) => {
    const px = bx + 270 + i * 330
    ctx.fillStyle = 'rgba(247,134,27,.3)'; ctx.fillRect(px - 18, by + 18, 1.5, bh - 36)
    ctx.strokeStyle = ORANGE; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px + 20, by + bh / 2, 19, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = ORANGE_INK; ctx.font = '750 22px "Bricolage Grotesque Variable", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(l, px + 20, by + bh / 2 + 8)
    ctx.textAlign = 'left'; ctx.fillStyle = NAVY; ctx.font = '700 20px "DM Sans Variable", sans-serif'; ctx.fillText(w, px + 52, by + 30)
    ctx.fillStyle = MUTED; ctx.font = '400 15px "DM Sans Variable", sans-serif'
    wrap(ctx, s, 255).forEach((line, j) => ctx.fillText(line, px + 52, by + 54 + j * 20))
  })

  // what the holder can do
  ctx.textAlign = 'center'; ctx.fillStyle = ORANGE_INK; ctx.font = '500 16px "DM Mono", monospace'
  ctx.fillText('THE HOLDER HAS SHOWN THEY CAN', W / 2, 714)
  ctx.textAlign = 'left'
  COMPETENCIES.forEach((c, i) => {
    const col = i < 4 ? 0 : 1, row = i < 4 ? i : i - 4
    const x = col ? 838 : 190, y = 754 + row * 37
    ctx.fillStyle = ORANGE; ctx.fillRect(x, y - 13, 10, 10)
    ctx.fillStyle = INK; ctx.font = '400 19px "DM Sans Variable", sans-serif'
    ctx.fillText(c, x + 24, y - 3)
  })

  // accreditation badge (only when course.certificate.accreditation is set and its logo loaded)
  const acc = course.certificate.accreditation
  if (acc && accLogo) {
    const ax = 190, ay = 950, ar = 62
    ctx.save(); ctx.shadowColor = 'rgba(11,26,68,.25)'; ctx.shadowBlur = 14
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ax, ay, ar + 6, 0, Math.PI * 2); ctx.fill(); ctx.restore()
    ctx.save(); ctx.beginPath(); ctx.arc(ax, ay, ar, 0, Math.PI * 2); ctx.clip()
    const k = Math.max((ar * 2) / accLogo.naturalWidth, (ar * 2) / accLogo.naturalHeight)
    ctx.drawImage(accLogo, ax - accLogo.naturalWidth * k / 2, ay - accLogo.naturalHeight * k / 2, accLogo.naturalWidth * k, accLogo.naturalHeight * k)
    ctx.restore()
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff'
    if (acc.title) { ctx.font = '700 15px "DM Sans Variable", sans-serif'; ctx.fillText(acc.title, ax, ay + ar + 30) }
    if (acc.detail) { ctx.font = '400 13px "DM Sans Variable", sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText(acc.detail, ax, ay + ar + 49) }
    ctx.textAlign = 'left'
  }

  // signature, date, ID
  const sy = 950
  ctx.strokeStyle = 'rgba(11,26,68,.35)'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(400, sy); ctx.lineTo(740, sy); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(830, sy); ctx.lineTo(1120, sy); ctx.stroke()
  ctx.fillStyle = NAVY; ctx.font = 'italic 400 40px "DM Sans Variable", sans-serif'; ctx.fillText(course.certificate.signatory, 406, sy - 14)
  ctx.font = '700 22px "DM Sans Variable", sans-serif'; ctx.fillText(date, 836, sy - 16)
  ctx.fillStyle = INK; ctx.font = '600 19px "DM Sans Variable", sans-serif'; ctx.fillText(course.certificate.signatory, 400, sy + 28)
  ctx.fillText('Date of completion', 830, sy + 28)
  ctx.fillStyle = MUTED; ctx.font = '400 17px "DM Sans Variable", sans-serif'; ctx.fillText(course.certificate.signatoryRole, 400, sy + 52)
  ctx.font = '500 16px "DM Mono", monospace'; ctx.fillText(`ID ${id}`, 830, sy + 52)
  ctx.fillStyle = ORANGE_INK; ctx.font = 'italic 400 19px "DM Sans Variable", sans-serif'; ctx.textAlign = 'center'
  ctx.fillText('Turning high-stakes conversations into opportunities', W / 2 + 60, H - 92)
}

// Flowing navy and orange shapes in the top-right and bottom-left corners.
function corners(ctx) {
  const one = () => {
    ctx.save()
    ctx.beginPath(); ctx.rect(24, 24, W - 48, H - 48); ctx.clip()
    ctx.translate(W - 24, 24)
    // soft wide tint
    ctx.fillStyle = 'rgba(11,26,68,.06)'
    ctx.beginPath(); ctx.moveTo(-620, 0); ctx.bezierCurveTo(-470, 150, -250, 170, 0, 420); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill()
    // navy body
    const g = ctx.createLinearGradient(-500, 0, 0, 300)
    g.addColorStop(0, '#1c3170'); g.addColorStop(1, NAVY)
    ctx.fillStyle = g
    ctx.beginPath(); ctx.moveTo(-470, 0); ctx.bezierCurveTo(-360, 95, -190, 110, 0, 300); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill()
    // orange ribbon along its edge
    const o = ctx.createLinearGradient(-560, 0, 0, 360)
    o.addColorStop(0, 'rgba(247,134,27,0)'); o.addColorStop(0.25, ORANGE); o.addColorStop(1, '#ffb257')
    ctx.strokeStyle = o; ctx.lineWidth = 7; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(-540, 0); ctx.bezierCurveTo(-400, 125, -205, 140, 0, 360); ctx.stroke()
    ctx.strokeStyle = 'rgba(247,134,27,.35)'; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(-600, 0); ctx.bezierCurveTo(-440, 150, -230, 165, 0, 405); ctx.stroke()
    ctx.restore()
  }
  one()
  ctx.save(); ctx.translate(W, H); ctx.rotate(Math.PI); one(); ctx.restore()
}

function wrap(ctx, text, max) {
  const lines = []; let cur = ''
  for (const word of text.split(' ')) {
    const t = cur ? cur + ' ' + word : word
    if (ctx.measureText(t).width > max && cur) { lines.push(cur); cur = word } else cur = t
  }
  return cur ? [...lines, cur] : lines
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath()
}

function arcText(ctx, text, cx, cy, r, mid, inside = false) {
  ctx.save(); ctx.textAlign = 'center'
  const chars = [...text], widths = chars.map((c) => ctx.measureText(c).width)
  const total = widths.reduce((a, b) => a + b, 0) / r
  let a = mid - (inside ? -total / 2 : total / 2)
  chars.forEach((c, i) => {
    const step = widths[i] / r
    a += inside ? -step / 2 : step / 2
    ctx.save(); ctx.translate(cx + r * Math.cos(a), cy + r * Math.sin(a)); ctx.rotate(a + (inside ? -Math.PI / 2 : Math.PI / 2)); ctx.fillText(c, 0, 0); ctx.restore()
    a += inside ? -step / 2 : step / 2
  })
  ctx.restore()
}

// The seal: only ever drawn on a released certificate. cx, cy, r in the target canvas's pixels.
// A gold medallion: scalloped rim, navy ring with lettering, the H.I.T. logo in the centre.
export function drawSeal(ctx, cx, cy, r, { id, logo }) {
  // Matte finish: flat antique gold, no sheen or highlights, fine engraved lines for depth.
  const GOLD = '#c9a25a', GOLD_DEEP = '#a9813e', GOLD_SOFT = '#dcc08a', LINE = 'rgba(92,64,20,.55)'
  ctx.save()
  // ribbon tails: navy with an orange stripe, notched ends
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(s * 0.32)
    const w = r * 0.42, top = r * 0.35, bot = r * 1.55
    ctx.fillStyle = NAVY
    ctx.beginPath(); ctx.moveTo(-w / 2, top); ctx.lineTo(w / 2, top); ctx.lineTo(w / 2, bot); ctx.lineTo(0, bot - w * 0.38); ctx.lineTo(-w / 2, bot); ctx.closePath(); ctx.fill()
    ctx.fillStyle = ORANGE; ctx.fillRect(-w * 0.12, top, w * 0.24, bot - top - w * 0.3)
    ctx.restore()
  }
  // scalloped rim, flat gold, very soft shadow
  ctx.shadowColor = 'rgba(11,26,68,.18)'; ctx.shadowBlur = r * 0.1; ctx.shadowOffsetY = r * 0.03
  const n = 36, rr = r * 0.94, bump = r * 0.085
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, am = (a0 + a1) / 2
    const p0 = [cx + rr * Math.cos(a0), cy + rr * Math.sin(a0)], pm = [cx + (rr + bump * 2) * Math.cos(am), cy + (rr + bump * 2) * Math.sin(am)], p1 = [cx + rr * Math.cos(a1), cy + rr * Math.sin(a1)]
    if (!i) ctx.moveTo(...p0)
    ctx.quadraticCurveTo(pm[0], pm[1], p1[0], p1[1])
  }
  ctx.closePath()
  ctx.fillStyle = GOLD; ctx.fill()
  ctx.shadowColor = 'transparent'
  // engraved radial ticks around the rim (reeded edge, like a struck medal)
  ctx.strokeStyle = 'rgba(92,64,20,.28)'; ctx.lineWidth = Math.max(1, r * 0.008)
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2
    ctx.beginPath(); ctx.moveTo(cx + r * 0.865 * Math.cos(a), cy + r * 0.865 * Math.sin(a)); ctx.lineTo(cx + r * 0.94 * Math.cos(a), cy + r * 0.94 * Math.sin(a)); ctx.stroke()
  }
  // fine engraved line
  ctx.strokeStyle = LINE; ctx.lineWidth = Math.max(1, r * 0.01)
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2); ctx.stroke()
  // navy lettering ring
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = GOLD; ctx.lineWidth = Math.max(1, r * 0.012)
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2); ctx.stroke()
  ctx.fillStyle = '#f4efe4'; ctx.font = `600 ${Math.round(r * 0.11)}px "DM Sans Variable", sans-serif`
  arcText(ctx, 'HUMAN INTERACTIONS TRANSLATED', cx, cy, r * 0.645, -Math.PI / 2)
  ctx.fillStyle = GOLD_SOFT; ctx.font = `500 ${Math.round(r * 0.095)}px "DM Mono", monospace`
  arcText(ctx, `VERIFIED  ${id}`, cx, cy, r * 0.725, Math.PI / 2, true)
  // small stars between the two texts
  for (const a of [Math.PI * 0.03, Math.PI * 0.97]) star(ctx, cx + r * 0.69 * Math.cos(a), cy + r * 0.69 * Math.sin(a), r * 0.045, GOLD)
  // flat gold centre with two fine engraved rings
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(cx, cy, r * 0.52, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = GOLD_DEEP; ctx.lineWidth = Math.max(1, r * 0.012)
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.49, 0, Math.PI * 2); ctx.stroke()
  if (logo) {
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2); ctx.fillStyle = '#fbf8f1'; ctx.fill(); ctx.clip()
    ctx.drawImage(logo, cx - r * 0.42, cy - r * 0.42, r * 0.84, r * 0.84); ctx.restore()
    ctx.strokeStyle = LINE; ctx.lineWidth = Math.max(1, r * 0.01); ctx.beginPath(); ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2); ctx.stroke()
  } else {
    ctx.textAlign = 'center'; ctx.fillStyle = NAVY; ctx.font = `750 ${Math.round(r * 0.26)}px "Bricolage Grotesque Variable", sans-serif`; ctx.fillText('H.I.T.', cx, cy + r * 0.09)
  }
  ctx.restore()
}

function star(ctx, x, y, r, colour) {
  ctx.fillStyle = colour; ctx.beginPath()
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)) }
  ctx.closePath(); ctx.fill()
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
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(11,26,68,.6)'; ctx.font = '500 14px "DM Mono", monospace'
  ctx.fillText('YOUR SEAL IS', SEAL.x, SEAL.y - 6); ctx.fillText('RELEASED WHEN', SEAL.x, SEAL.y + 14); ctx.fillText('YOU PASS', SEAL.x, SEAL.y + 34)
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
