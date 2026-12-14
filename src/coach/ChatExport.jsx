// Copy, download or print a HIT Mentor chat. Everything happens in the learner's browser:
// no AI call, no server request and no HIT Mentor message is used, so it costs nothing per use.
import { useState } from 'react'
import { Icon } from '../ui/icons.jsx'
import { lessonsAsText } from './lessons.js'
import { stripCase } from './mentorInput.js'

// Same "? Question | answer | answer" lines as the chat; kept here so this file stands alone.
function questionsOf(text) {
  const qs = []
  const rest = []
  for (const line of String(text).split('\n')) {
    const m = line.match(/^\s*\?\s+(.+)$/)
    if (m) qs.push(m[1].split(/\s+\|\s+/)[0].trim())
    else rest.push(line)
  }
  return { qs, text: rest.join('\n').trim() }
}

const plain = (s) => String(s).replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\n{3,}/g, '\n\n').trim()
const dateOf = (iso) => new Date(iso || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

// Each message as { who, text, bold }: who says it and its readable text (lesson and move links
// become their names, hidden notes are left out, questions are kept as plain lines).
export function chatEntries(chat, modules) {
  const rehearsal = chat.kind === 'rehearsal'
  const out = []
  for (const m of chat.messages || []) {
    if (m.role === 'user') { out.push({ who: rehearsal ? 'You (rehearsal)' : 'You', text: String(m.content).trim() }); continue }
    if (m.role === 'safety') { out.push({ who: 'HIT Mentor', text: lessonsAsText(String(m.content), modules) }); continue }
    if (m.role === 'debrief') { out.push({ who: 'Your debrief', text: lessonsAsText(String(m.content), modules) }); continue }
    if (m.role !== 'assistant') continue
    if (rehearsal) { out.push({ who: 'The other side', text: String(m.content).trim() }); continue }
    const { qs, text } = questionsOf(stripCase(m.content))
    const body = [lessonsAsText(text, modules), ...qs.map((q) => `Question: ${q}`)].filter(Boolean).join('\n\n')
    if (body) out.push({ who: 'HIT Mentor', text: body })
  }
  return out
}

const titleOf = (chat) => (chat.title || '').trim() || (chat.kind === 'rehearsal' ? 'Rehearsal' : 'HIT Mentor chat')

export function chatAsText(chat, modules, user) {
  const head = [titleOf(chat), `HIT Mentor · ${user?.name ? user.name + ' · ' : ''}${dateOf(chat.updatedAt || chat.createdAt)}`]
  const body = chatEntries(chat, modules).map((e) => `${e.who.toUpperCase()}:\n${plain(e.text)}`)
  return [...head, '', ...body.flatMap((b) => [b, ''])].join('\n').trim() + '\n\nEducational guidance from HIT Mentor, not legal, financial or psychological advice.\n'
}

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
// Paragraphs and simple lists, with **bold** kept.
function toHtml(text) {
  const bold = (s) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  const out = []
  let list = null
  const flush = () => { if (list) { out.push(`<${list.k}>${list.items.map((x) => `<li>${bold(x)}</li>`).join('')}</${list.k}>`); list = null } }
  for (const line of String(text).split('\n')) {
    const ol = /^\s*\d+[.)]\s+/.test(line)
    if (ol || /^\s*[-•]\s+/.test(line)) {
      const k = ol ? 'ol' : 'ul'
      if (list && list.k !== k) flush()
      ;(list ||= { k, items: [] }).items.push(line.replace(/^\s*(\d+[.)]|[-•])\s+/, ''))
      continue
    }
    flush()
    if (line.trim()) out.push(`<p>${bold(line)}</p>`)
  }
  flush()
  return out.join('')
}

function chatHtml(chat, modules, user) {
  const logo = new URL('img/brand/logo.webp', document.baseURI).href
  const entries = chatEntries(chat, modules)
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(titleOf(chat))}</title>
<style>
@page { size: A4; margin: 14mm; }
* { box-sizing: border-box; }
body { font: 10.5pt/1.45 "DM Sans", Arial, sans-serif; color: #1b2547; margin: 0; }
h1 { color: #0b1a44; font-size: 18pt; line-height: 1.15; margin: 0; }
.head { display: flex; gap: 5mm; align-items: center; border-bottom: 3px solid #f7861b; padding-bottom: 4mm; margin-bottom: 4mm; }
.head img { width: 14mm; height: 14mm; object-fit: contain; }
.eyebrow { font: 600 7.5pt monospace; letter-spacing: .14em; text-transform: uppercase; color: #5d6888; }
.m { margin: 0 0 3.5mm; padding: 2.5mm 3.5mm; border-radius: 2mm; break-inside: auto; }
.m.you { background: #f3f5fa; }
.m.mentor { border-left: 2.5px solid #f7861b; }
.m.debrief { background: #fff0e1; }
.who { font-weight: 700; color: #0b1a44; font-size: 9pt; margin-bottom: 1mm; }
p { margin: 0 0 1.6mm; } ul, ol { margin: 0 0 1.6mm; padding-left: 5mm; }
.foot { margin-top: 5mm; font-size: 7.5pt; color: #8a93b0; display: flex; justify-content: space-between; gap: 4mm; }
</style></head><body>
<div class="head"><img src="${logo}" alt=""><div><div class="eyebrow">HIT Mentor chat</div><h1>${esc(titleOf(chat))}</h1><div class="eyebrow">${user?.name ? esc(user.name) + ' · ' : ''}${dateOf(chat.updatedAt || chat.createdAt)}</div></div></div>
${entries.map((e) => `<div class="m ${e.who.startsWith('You') ? 'you' : e.who === 'Your debrief' ? 'debrief' : 'mentor'}"><div class="who">${esc(e.who)}</div>${toHtml(e.text)}</div>`).join('\n')}
<div class="foot"><span>Educational guidance from HIT Mentor, not legal, financial or psychological advice.</span><span>humaninteractionstranslated.com</span></div>
</body></html>`
}

function printChat(chat, modules, user) {
  const old = document.getElementById('chat-print'); if (old) old.remove()
  const f = document.createElement('iframe')
  f.id = 'chat-print'
  f.setAttribute('aria-hidden', 'true')
  Object.assign(f.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0', visibility: 'hidden' })
  document.body.appendChild(f)
  const doc = f.contentDocument
  doc.open(); doc.write(chatHtml(chat, modules, user)); doc.close()
  let printed = false
  const go = () => { if (printed) return; printed = true; try { f.contentWindow.focus(); f.contentWindow.print() } catch { /* printing blocked */ } }
  const img = doc.querySelector('img')
  if (img && !img.complete) { img.onload = img.onerror = go; setTimeout(go, 1500) } else setTimeout(go, 100)
}

const fileName = (chat) => {
  const slug = titleOf(chat).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').slice(0, 6).join('-') || 'chat'
  const d = new Date(chat.updatedAt || Date.now()).toISOString().slice(0, 10)
  return `hit-mentor-${slug}-${d}.txt`
}

function downloadChat(chat, modules, user) {
  const blob = new Blob([chatAsText(chat, modules, user)], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = fileName(chat); a.rel = 'noopener'
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true } catch { /* older browsers below */ }
  try {
    const t = document.createElement('textarea')
    t.value = text; t.setAttribute('readonly', ''); Object.assign(t.style, { position: 'fixed', top: '0', left: '0', opacity: '0' })
    document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok
  } catch { return false }
}

export function ChatExport({ chat, modules, user, onSaved }) {
  const [copied, setCopied] = useState('')
  async function copy() {
    const ok = await copyText(chatAsText(chat, modules, user))
    setCopied(ok ? 'Copied' : 'Copying is blocked in this browser. Try Download instead.')
    setTimeout(() => setCopied(''), 2500)
  }
  return (
    <div className="coach-export" role="group" aria-label="Keep a copy of this chat">
      <span className="small muted">Keep a copy:</span>
      <button type="button" className="btn btn-sm" onClick={copy}>{copied === 'Copied' ? 'Copied' : 'Copy chat'}</button>
      <button type="button" className="btn btn-sm" onClick={() => { downloadChat(chat, modules, user); onSaved?.() }}><Icon.download width="15" height="15" /> Download</button>
      <button type="button" className="btn btn-sm" onClick={() => { printChat(chat, modules, user); onSaved?.() }}>Save as PDF or print</button>
      {copied && copied !== 'Copied' && <span className="small coach-err" role="status">{copied}</span>}
      {copied === 'Copied' && <span className="sr-only" role="status">Chat copied</span>}
    </div>
  )
}
