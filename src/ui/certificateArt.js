// Drawing of the certificate of completion (canvas, A4 landscape ratio).
//
// Built to be hard to copy or edit convincingly:
//  - a guilloche rosette and border waves generated from the certificate ID, so every certificate's
//    pattern is different (the public check page draws the same pattern for comparison);
//  - microtext with the holder's name and ID running round the frame;
//  - a QR code that opens the public check page for the ID;
//  - the seal is only drawn on a released certificate. Previews are translucent, carry a large
//    PREVIEW watermark and show an empty, dashed place for the seal.
import QRCode from 'qrcode'

export const W = 1600, H = 1131
const NAVY = '#0b1a44', ORANGE = '#f7861b', INK = '#1b2547', MUTED = '#5d6888', PAPER = '#fbfaf6', ORANGE_INK = '#a94f00'
// Where the seal sits, in canvas pixels (also used to place the animated seal over the canvas).
export const SEAL = { x: 1362, y: 948, r: 104 }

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

function seedOf(str) {
  let h = 2166136261
  for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0 }
  return h
}
function rng(seed) {
  let s = seed || 1
  return () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; s ^= s >>> 13; return (s >>> 0) / 4294967296 }
}

export async function loadFonts() {
  try {
    await Promise.all(['italic 400 40px "DM Sans Variable"', '400 30px "DM Sans Variable"', '700 30px "DM Sans Variable"', '750 60px "Bricolage Grotesque Variable"', '500 18px "DM Mono"', '400 12px "DM Mono"'].map((f) => document.fonts.load(f)))
    await document.fonts.ready
  } catch { /* fonts are optional */ }
}

// Rosette made of spirograph curves; the numbers come from the certificate ID.
function rosette(ctx, cx, cy, R, rand, colour, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = colour; ctx.lineWidth = 1
  const k = 5 + Math.floor(rand() * 7), lobes = 9 + Math.floor(rand() * 9), layers = 14
  for (let l = 0; l < layers; l++) {
    const r1 = R * (0.42 + 0.58 * l / layers), amp = R * (0.08 + rand() * 0.06), ph = rand() * Math.PI * 2
    ctx.beginPath()
    for (let i = 0; i <= 720; i++) {
      const t = (i / 720) * Math.PI * 2
      const r = r1 + amp * Math.sin(lobes * t + ph) + amp * 0.45 * Math.sin(k * t - ph)
      const x = cx + r * Math.cos(t), y = cy + r * Math.sin(t)
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
    }
    ctx.stroke()
  }
  ctx.restore()
}

// Interlaced sine waves in a band (top and bottom of the certificate).
function waveBand(ctx, x0, x1, y, h, rand, colour, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = colour; ctx.lineWidth = 1
  const f1 = 0.018 + rand() * 0.012, f2 = 0.004 + rand() * 0.004
  for (let j = 0; j < 9; j++) {
    const ph = j * 0.7 + rand() * 0.2
    ctx.beginPath()
    for (let x = x0; x <= x1; x += 3) {
      const yy = y + (h / 2) * Math.sin(x * f1 + ph) * Math.cos(x * f2 + j * 0.3)
      x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy)
    }
    ctx.stroke()
  }
  ctx.restore()
}

function microtext(ctx, text, x0, x1, y) {
  ctx.save(); ctx.font = '400 9px "DM Mono", monospace'; ctx.fillStyle = 'rgba(11,26,68,.55)'; ctx.textAlign = 'left'
  const unit = text + '   ·   '
  const w = ctx.measureText(unit).width
  ctx.beginPath(); ctx.rect(x0, y - 10, x1 - x0, 14); ctx.clip()
  for (let x = x0; x < x1; x += w) ctx.fillText(unit, x, y)
  ctx.restore()
}

function qr(ctx, text, x, y, size) {
  const q = QRCode.create(text, { errorCorrectionLevel: 'M' })
  const n = q.modules.size, cell = size / (n + 2)
  ctx.fillStyle = '#fff'; ctx.fillRect(x, y, size, size)
  ctx.fillStyle = NAVY
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.modules.get(r, c)) ctx.fillRect(x + (c + 1) * cell, y + (r + 1) * cell, Math.ceil(cell), Math.ceil(cell))
}

function fit(ctx, text, max, font, start, min) {
  let size = start
  do { ctx.font = font(size); size -= 2 } while (ctx.measureText(text).width > max && size > min)
}

// Everything except the seal and the preview effects.
function body(ctx, { name, course, date, id, logo, verifyUrl, showQr }) {
  const rand = rng(seedOf(id))
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H)
  // frame: navy edge, orange hairline, thin inner rule
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, 22); ctx.fillRect(0, H - 22, W, 22); ctx.fillRect(0, 0, 22, H); ctx.fillRect(W - 22, 0, 22, H)
  ctx.strokeStyle = ORANGE; ctx.lineWidth = 3; ctx.strokeRect(34, 34, W - 68, H - 68)
  ctx.strokeStyle = 'rgba(11,26,68,.25)'; ctx.lineWidth = 1; ctx.strokeRect(58, 58, W - 116, H - 116)
  // ID-seeded security patterns
  rosette(ctx, W / 2, 560, 430, rand, NAVY, 0.07)
  rosette(ctx, W / 2, 560, 250, rand, ORANGE, 0.09)
  waveBand(ctx, 70, W - 70, 80, 16, rand, NAVY, 0.22)
  waveBand(ctx, 70, W - 70, H - 78, 12, rand, NAVY, 0.22)
  const micro = `HIT ACADEMY CERTIFICATE ${id} ISSUED TO ${String(name).toUpperCase()}`
  microtext(ctx, micro, 60, W - 60, 50)
  microtext(ctx, micro, 60, W - 60, H - 41)
  // corner marks
  ctx.strokeStyle = ORANGE; ctx.lineWidth = 3
  for (const [cx, cy, sx, sy] of [[58, 58, 1, 1], [W - 58, 58, -1, 1], [58, H - 58, 1, -1], [W - 58, H - 58, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx, cy + 46 * sy); ctx.lineTo(cx, cy); ctx.lineTo(cx + 46 * sx, cy); ctx.stroke()
  }

  // header: logo and brand left, QR right
  if (logo) { ctx.save(); ctx.beginPath(); ctx.arc(148, 158, 48, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.clip(); ctx.drawImage(logo, 100, 110, 96, 96); ctx.restore() }
  ctx.textAlign = 'left'; ctx.fillStyle = NAVY; ctx.font = '600 21px "DM Mono", monospace'
  ctx.fillText('HUMAN INTERACTIONS', 212, 150); ctx.fillText('TRANSLATED', 212, 176)
  ctx.fillStyle = ORANGE_INK; ctx.font = '500 15px "DM Mono", monospace'; ctx.fillText('ACADEMY  ·  OFFENBACH, GERMANY', 212, 200)

  const qx = W - 100 - 112, qy = 104
  if (showQr && verifyUrl) {
    qr(ctx, verifyUrl, qx, qy, 112)
    ctx.textAlign = 'center'; ctx.fillStyle = MUTED; ctx.font = '500 13px "DM Mono", monospace'
    ctx.fillText('SCAN TO VERIFY', qx + 56, qy + 132)
  } else {
    ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(11,26,68,.35)'; ctx.lineWidth = 2; ctx.strokeRect(qx, qy, 112, 112); ctx.restore()
    ctx.textAlign = 'center'; ctx.fillStyle = MUTED; ctx.font = '500 12px "DM Mono", monospace'
    ctx.fillText('QR CODE', qx + 56, qy + 52); ctx.fillText('ON RELEASE', qx + 56, qy + 70)
  }

  // title block
  ctx.textAlign = 'center'
  ctx.fillStyle = ORANGE_INK; ctx.font = '500 20px "DM Mono", monospace'
  ctx.fillText('C E R T I F I C A T E   O F', W / 2, 150)
  ctx.fillStyle = NAVY; ctx.font = '750 84px "Bricolage Grotesque Variable", "DM Sans Variable", sans-serif'
  ctx.fillText('Completion', W / 2, 232)
  ctx.fillStyle = INK; ctx.font = 'italic 400 26px "DM Sans Variable", sans-serif'
  ctx.fillText('This is to confirm that', W / 2, 300)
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
  ctx.fillText(`${course.modules.length} modules completed  ·  every graded module quiz passed (80% pass mark)${levels ? `  ·  live AI role-plays passed at ${levels} level` : ''}`, W / 2, 550)

  // H.I.T. Method band
  const by = 584, bh = 70, bx = 190, bw = W - 380
  ctx.fillStyle = NAVY; roundRect(ctx, bx, by, bw, bh, 14); ctx.fill()
  ctx.textAlign = 'left'; ctx.fillStyle = ORANGE; ctx.font = '500 15px "DM Mono", monospace'
  ctx.fillText('TRAINED IN', bx + 30, by + 30); ctx.fillStyle = '#fff'; ctx.font = '700 22px "DM Sans Variable", sans-serif'; ctx.fillText('The H.I.T. Method', bx + 30, by + 54)
  const parts = [['H', 'Hold', 'steady, within your limits'], ['I', 'Inquire', 'what they really mean and need'], ['T', 'Translate', 'into a real yes for both sides']]
  parts.forEach(([l, w, s], i) => {
    const px = bx + 285 + i * 320
    ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.arc(px + 20, by + bh / 2, 20, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = NAVY; ctx.font = '750 22px "Bricolage Grotesque Variable", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(l, px + 20, by + bh / 2 + 8)
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '700 20px "DM Sans Variable", sans-serif'; ctx.fillText(w, px + 52, by + 30)
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '400 16px "DM Sans Variable", sans-serif'; ctx.fillText(s, px + 52, by + 53)
  })

  // what the holder can do
  ctx.textAlign = 'center'; ctx.fillStyle = ORANGE_INK; ctx.font = '500 16px "DM Mono", monospace'
  ctx.fillText('THE HOLDER HAS SHOWN THEY CAN', W / 2, 700)
  ctx.textAlign = 'left'
  COMPETENCIES.forEach((c, i) => {
    const col = i < 4 ? 0 : 1, row = i < 4 ? i : i - 4
    const x = col ? 838 : 190, y = 742 + row * 38
    ctx.fillStyle = ORANGE; ctx.fillRect(x, y - 13, 10, 10)
    ctx.fillStyle = INK; ctx.font = '400 19px "DM Sans Variable", sans-serif'
    ctx.fillText(c, x + 24, y - 3)
  })

  // signature, date, ID
  const sy = 950
  ctx.strokeStyle = 'rgba(11,26,68,.35)'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.moveTo(190, sy); ctx.lineTo(560, sy); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(660, sy); ctx.lineTo(980, sy); ctx.stroke()
  ctx.fillStyle = NAVY; ctx.font = 'italic 400 40px "DM Sans Variable", sans-serif'; ctx.fillText(course.certificate.signatory, 196, sy - 14)
  ctx.font = '700 22px "DM Sans Variable", sans-serif'; ctx.fillText(date, 666, sy - 16)
  ctx.fillStyle = INK; ctx.font = '600 19px "DM Sans Variable", sans-serif'; ctx.fillText(course.certificate.signatory, 190, sy + 28)
  ctx.fillText('Date of completion', 660, sy + 28)
  ctx.fillStyle = MUTED; ctx.font = '400 17px "DM Sans Variable", sans-serif'; ctx.fillText(course.certificate.signatoryRole, 190, sy + 52)
  ctx.font = '500 16px "DM Mono", monospace'; ctx.fillText(`ID ${id}`, 660, sy + 52)
  ctx.fillStyle = ORANGE_INK; ctx.font = 'italic 400 19px "DM Sans Variable", sans-serif'; ctx.textAlign = 'center'
  ctx.fillText('Turning high-stakes conversations into opportunities', W / 2 - 100, H - 100)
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
export function drawSeal(ctx, cx, cy, r, { id, date }) {
  const year = String(new Date(date).getFullYear() || '')
  ctx.save()
  // ribbon tails
  ctx.fillStyle = '#c8620a'
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(cx + s * r * 0.28, cy + r * 0.5); ctx.lineTo(cx + s * r * 0.62, cy + r * 1.42); ctx.lineTo(cx + s * r * 0.44, cy + r * 1.3); ctx.lineTo(cx + s * r * 0.32, cy + r * 1.48); ctx.lineTo(cx + s * r * 0.02, cy + r * 0.6); ctx.closePath(); ctx.fill()
  }
  ctx.shadowColor = 'rgba(11,26,68,.35)'; ctx.shadowBlur = r * 0.18; ctx.shadowOffsetY = r * 0.05
  // serrated edge
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r)
  g.addColorStop(0, '#ffc06b'); g.addColorStop(0.55, ORANGE); g.addColorStop(1, '#c8620a')
  ctx.fillStyle = g; ctx.beginPath()
  const teeth = 44
  for (let i = 0; i <= teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? r : r * 0.93
    i ? ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)) : ctx.moveTo(cx + rr, cy)
  }
  ctx.fill(); ctx.shadowColor = 'transparent'
  // navy ring with text
  ctx.fillStyle = NAVY; ctx.beginPath(); ctx.arc(cx, cy, r * 0.84, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = '#ffd59e'; ctx.lineWidth = Math.max(1, r * 0.015)
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2); ctx.stroke()
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.56, 0, Math.PI * 2); ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.font = `600 ${Math.round(r * 0.12)}px "DM Mono", monospace`
  arcText(ctx, 'HUMAN INTERACTIONS TRANSLATED', cx, cy, r * 0.65, -Math.PI / 2)
  ctx.fillStyle = '#ffd59e'; ctx.font = `500 ${Math.round(r * 0.1)}px "DM Mono", monospace`
  arcText(ctx, `${id}  ·  ${year}`, cx, cy, r * 0.72, Math.PI / 2, true)
  // inner disc
  const g2 = ctx.createRadialGradient(cx - r * 0.15, cy - r * 0.2, r * 0.05, cx, cy, r * 0.54)
  g2.addColorStop(0, '#ffb357'); g2.addColorStop(1, ORANGE)
  ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(cx, cy, r * 0.53, 0, Math.PI * 2); ctx.fill()
  // fine guilloche in the inner disc
  ctx.strokeStyle = 'rgba(11,26,68,.22)'; ctx.lineWidth = 1
  for (let k = 0; k < 6; k++) {
    ctx.beginPath()
    for (let i = 0; i <= 240; i++) { const t = (i / 240) * Math.PI * 2, rr = r * (0.38 + 0.1 * Math.sin(12 * t + k)); i ? ctx.lineTo(cx + rr * Math.cos(t), cy + rr * Math.sin(t)) : ctx.moveTo(cx + rr * Math.cos(t), cy + rr * Math.sin(t)) }
    ctx.stroke()
  }
  ctx.textAlign = 'center'; ctx.fillStyle = NAVY
  ctx.font = `750 ${Math.round(r * 0.3)}px "Bricolage Grotesque Variable", sans-serif`; ctx.fillText('H.I.T.', cx, cy + r * 0.04)
  ctx.font = `600 ${Math.round(r * 0.095)}px "DM Mono", monospace`; ctx.fillText('VERIFIED', cx, cy + r * 0.22); ctx.fillText('COMPLETION', cx, cy + r * 0.34)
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
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(11,26,68,.6)'; ctx.font = '500 14px "DM Mono", monospace'
  ctx.fillText('YOUR SEAL IS', SEAL.x, SEAL.y - 6); ctx.fillText('RELEASED WHEN', SEAL.x, SEAL.y + 14); ctx.fillText('YOU PASS', SEAL.x, SEAL.y + 34)
  // small repeated watermark across the page
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.42)
  ctx.fillStyle = 'rgba(192,58,43,.09)'; ctx.font = '700 26px "DM Mono", monospace'; ctx.textAlign = 'center'
  for (let y = -900; y <= 900; y += 92) ctx.fillText(Array(8).fill(state === 'sample' ? 'SAMPLE' : 'NOT YET RELEASED').join('      '), (y / 92) % 2 ? 120 : 0, y)
  // big watermark
  ctx.fillStyle = 'rgba(192,58,43,.2)'; ctx.font = '800 300px "Bricolage Grotesque Variable", sans-serif'
  ctx.fillText(watermark, 0, 100)
  ctx.strokeStyle = 'rgba(192,58,43,.35)'; ctx.lineWidth = 3; ctx.strokeText(watermark, 0, 100)
  ctx.restore()
}
