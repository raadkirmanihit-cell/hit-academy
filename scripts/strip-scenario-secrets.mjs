// Vite plugin (live website only): the role-plays' hidden parts never reach the browser (Raad, 30 December
// 2026: secret limits, hidden interests, tactics, character instructions and marking notes stay on the
// server). It removes these fields from the scenario files in the browser bundle only; the server (api/)
// imports the files directly and keeps everything. Public parts stay: title, brief, background, picture,
// opening, level, ids, the counterpart's name, voice and style.
export const SECRET_FIELDS = ['situation', 'hidden', 'tactics', 'query', 'feedbackFocus', 'interests', 'deals', 'clues', 'sheet']
const FILES = [/\/src\/coach\/scenarios\.js$/, /\/src\/coach\/level[123]\/scenarios\.js$/]

function walk(node, fn) {
  if (!node || typeof node.type !== 'string') return
  fn(node)
  for (const k of Object.keys(node)) {
    const v = node[k]
    if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && walk(c, fn))
    else if (v && typeof v.type === 'string') walk(v, fn)
  }
}

export function stripSecrets(code, parse) {
  const cuts = []
  walk(parse(code), (n) => {
    if (n.type !== 'Property' || n.computed) return
    const key = n.key.type === 'Identifier' ? n.key.name : n.key.value
    if (SECRET_FIELDS.includes(key)) cuts.push([n.value.start, n.value.end])
  })
  // Replace each value with undefined, last first so the positions stay right.
  let out = code
  for (const [a, b] of cuts.sort((x, y) => y[0] - x[0])) out = out.slice(0, a) + 'undefined' + out.slice(b)
  return { code: out, removed: cuts.length }
}

export function scenarioSecrets(live) {
  return {
    name: 'scenario-secrets',
    apply: 'build',
    transform(code, id) {
      if (!live || !FILES.some((r) => r.test(id.split('?')[0]))) return null
      const { code: out, removed } = stripSecrets(code, (c) => this.parse(c))
      if (!removed) this.error(`scenario-secrets: nothing removed from ${id}`)
      return { code: out, map: null }
    },
  }
}
