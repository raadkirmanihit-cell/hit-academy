// The company edition: the same course, with workplace examples in place of salary and job offer ones.
// Each module's overlay (m1.js … m7.js) lists what changes:
//   swaps:   [[from, to], …]  exact text replaced wherever it appears in the module (lesson text, quiz
//                              questions, tables). Quiz answers and ids never change, so grading is the same.
//   byId:    { [id]: {…} }    fields replaced on any block, activity or question with that id
//   byLabel: { [label]: {…} } fields replaced on any example scene with that label
// scripts/check-company.mjs checks that every swap and replacement still finds its target.
export function applyOverlay(mod, overlay, hits = null) {
  if (!overlay) return mod
  const { swaps = [], byId = {}, byLabel = {} } = overlay
  const hit = (k) => { if (hits) hits.add(k) }
  const str = (s) => {
    let out = s
    for (const [from, to] of swaps) if (out.includes(from)) { out = out.split(from).join(to); hit('swap:' + from) }
    return out
  }
  const walk = (v) => {
    if (typeof v === 'string') return str(v)
    if (Array.isArray(v)) return v.map(walk)
    if (!v || typeof v !== 'object') return v
    let node = v
    if (typeof node.id === 'string' && byId[node.id]) { hit('id:' + node.id); node = { ...node, ...byId[node.id] } }
    if (typeof node.label === 'string' && byLabel[node.label]) { hit('label:' + node.label); node = { ...node, ...byLabel[node.label] } }
    const out = {}
    for (const [k, x] of Object.entries(node)) out[k] = walk(x)
    return out
  }
  return { ...walk(mod), edition: 'company' }
}

// Every target an overlay names, for the check script.
export function overlayTargets(overlay) {
  if (!overlay) return []
  return [
    ...(overlay.swaps || []).map(([from]) => 'swap:' + from),
    ...Object.keys(overlay.byId || {}).map((k) => 'id:' + k),
    ...Object.keys(overlay.byLabel || {}).map((k) => 'label:' + k),
  ]
}
