// On the live website HIT Mentor talks to our own server (/api/coach) instead of the claude.ai
// preview's `sample` capability. The browser sends only the learner's words and what kind of reply it
// wants: sample.mentor(kind, data, { onText, signal, modelTier }). The server adds HIT Mentor's rules
// (see mentorInput.js), so they can't be changed in the browser.
import { backend } from '../platform/backend.js'
import { INCOMPLETE } from './stream.js'
import { JSON_KINDS } from './mentorInput.js'

const err = (code, message, text) => Object.assign(new Error(message), { code, text })

export function makeServerSample() {
  async function sample(request, opts = {}) {
    const token = await backend.getToken()
    if (!token) throw err('not_granted', 'Please sign in first.')
    let r
    try {
      r = await fetch('/api/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...request, modelTier: opts.modelTier || 'default' }),
        signal: opts.signal,
      })
    } catch (e) {
      if (e?.name === 'AbortError') throw err('cancelled', 'Cancelled')
      throw err('network', 'Connection problem. Please check your internet and try again.')
    }
    if (!r.ok) {
      const data = await r.json().catch(() => ({}))
      throw err(data.code || (r.status === 429 ? 'rate_limited' : 'server'), data.error || 'Something went wrong.')
    }
    const reader = r.body.getReader()
    const dec = new TextDecoder()
    let text = ''
    try {
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        const delta = dec.decode(value, { stream: true })
        text += delta
        // The end marker never shows, even while it arrives in pieces.
        if (!text.includes('\u0000')) opts.onText?.({ text, delta })
      }
    } catch (e) {
      if (e?.name === 'AbortError') throw err('cancelled', 'Cancelled', text)
      throw err('incomplete', 'The connection dropped before the reply finished, so it did not use one of your messages. Your question is back in the box: press Send to try again.', text)
    }
    // The server could not finish this reply and gave the message back: never keep the half.
    if (text.includes(INCOMPLETE)) {
      throw err('incomplete', 'That reply was cut off before it finished, so it did not use one of your messages. Your question is back in the box: press Send to try again.', text.split(INCOMPLETE)[0])
    }
    // safety: the server answered a crisis message itself with help lines (no message used).
    return { text, truncated: false, safety: r.headers.get('X-Safety') === '1' }
  }
  // One HIT Mentor reply. JSON kinds (prep, voice) come back as the parsed object.
  sample.mentor = async (kind, data, opts = {}) => {
    const r = await sample({ kind, data }, opts)
    if (!JSON_KINDS.has(kind)) return r
    const m = r.text.match(/\{[\s\S]*\}/)
    try { return JSON.parse(m ? m[0] : r.text) } catch { throw err('invalid_json', 'Could not read the reply.') }
  }
  return sample
}
