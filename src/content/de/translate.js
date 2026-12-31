// German course trial (Raad, 31 December 2026: "why not try it out?"). Admins only for now.
//
// How it works: the English module stays the one source of the course. Each German file
// (src/content/de/m1.json, ...) is a list of pairs, English text -> German text, one entry per
// paragraph, bullet, quiz option and so on. translateModule() swaps every English text that has a
// German pair and leaves everything else (ids, images, audio, scores) untouched.
//
// When the English changes, the changed text no longer has a German pair, so it shows in English
// until it is translated again. `node scripts/german/check.mjs m1` lists exactly those lines, and
// only those need a new translation and a new review: the rest stays as reviewed.
//
// Graded quiz explanations are kept in a separate file (m1-quiz.js) that only the server reads,
// because the browser must never get the quiz answers (see src/platform/quizCheck.js).

// Keys whose values are codes, never text a learner reads.
const CODE_KEYS = new Set([
  'id', 'key', 'tag', 'answer', 'next', 'order', 'from', 'kind', 'type', 'diagram', 'icon', 'icons', 'side', 'color',
  'tone', 'ratio', 'initials', 'url', 'cite', 'image', 'images', 'img', 'src', 'cover', 'audio', 'modelAudio', 'file',
])
// Not translated either: reference lists (book and article titles keep their published language).
const SKIP_KEYS = new Set(['references'])

// Text a learner reads: has letters, and is not a one-word code such as 'p', 'lead' or 'aggressive'.
const isText = (s) => /[A-Za-zÀ-ÿ]/.test(s) && !/^[a-z][A-Za-z0-9_-]*$/.test(s.trim()) && !/^(https?:|img\/|audio\/|worksheets\/|var\()/.test(s)

// Calls fn(text, at) for every translatable text in reading order. `at` says where it is, for quiz feedback.
function eachText(node, fn, parentKey = '', parent = null, quiz = false) {
  if (typeof node === 'string') return isText(node) ? fn(node, { quiz }) : undefined
  if (Array.isArray(node)) {
    // Dialogue lines ['Alex', 'text', 'note']: the first item is the speaker, a name the cast is keyed by.
    const isLine = (parentKey === 'lines' || parentKey === 'script') && node.length >= 2 && typeof node[0] === 'string'
    node.forEach((x, i) => { if (!(isLine && i === 0)) eachText(x, fn, parentKey, node, quiz) })
    return
  }
  if (!node || typeof node !== 'object') return
  for (const [k, v] of Object.entries(node)) {
    if (CODE_KEYS.has(k) || SKIP_KEYS.has(k)) continue
    if (k === 'name' && node.t === 'diagram') continue // a drawing's name in the code
    if (k === 'you' && node.script) continue // the learner's speaker name in a "Now you" script
    eachText(v, fn, k, node, quiz || k === 'quiz')
  }
}

// Every text of a module once, in reading order. Graded quiz explanations (fb) are listed apart.
export function textsOf(module) {
  const texts = [], quizFeedback = [], seen = new Set()
  const walkQuiz = (q) => {
    for (const question of q?.questions || []) {
      for (const o of question.options || []) if (o.fb && !seen.has(o.fb)) { seen.add(o.fb); quizFeedback.push(o.fb) }
    }
  }
  const { quiz, ...rest } = module
  eachText(rest, (s) => { if (!seen.has(s)) { seen.add(s); texts.push(s) } })
  if (quiz) {
    const { questions = [], ...qrest } = quiz
    eachText(qrest, (s) => { if (!seen.has(s)) { seen.add(s); texts.push(s) } })
    for (const question of questions) {
      const { options = [], ...q } = question
      eachText(q, (s) => { if (!seen.has(s)) { seen.add(s); texts.push(s) } })
      for (const { fb, correct, ...o } of options) eachText(o, (s) => { if (!seen.has(s)) { seen.add(s); texts.push(s) } }) // eslint-disable-line no-unused-vars
    }
    walkQuiz(quiz)
  }
  return { texts, quizFeedback }
}

// A copy of the module with every text that has a German pair in `dict` swapped. `you` is the
// learner's speaker label in dialogues, shown as "Sie".
export function translateModule(module, dict) {
  if (!module || !dict) return module
  const tr = (node, parentKey = '', parentNode = null) => {
    if (typeof node === 'string') return isText(node) && Object.prototype.hasOwnProperty.call(dict, node) ? dict[node] : node
    if (Array.isArray(node)) {
      const isLine = (parentKey === 'lines' || parentKey === 'script') && node.length >= 2 && typeof node[0] === 'string'
      return node.map((x, i) => (isLine && i === 0 ? x : tr(x, parentKey, node)))
    }
    if (!node || typeof node !== 'object') return node
    const out = {}
    for (const [k, v] of Object.entries(node)) {
      if (CODE_KEYS.has(k) || SKIP_KEYS.has(k) || (k === 'name' && node.t === 'diagram') || (k === 'you' && node.script)) out[k] = v
      else out[k] = tr(v, k, node)
    }
    return out
  }
  return { ...tr(module), lang: 'de' }
}

// A single text (used for the quiz explanations the server sends back).
export const translateText = (s, dict) => (typeof s === 'string' && dict && Object.prototype.hasOwnProperty.call(dict, s) ? dict[s] : s)
