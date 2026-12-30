// Graded quizzes keep their answers on the server (Raad, 30 December 2026).
// The browser gets each question and its options only. When a student picks an option, the server checks
// it (api/content.js, action 'check') and sends back the result and the explanations for that one question.
// Used by api/content.js, the live website build (vite.config.js) and the claude.ai preview.

// A quiz without the right answers or explanations: question texts and option texts only.
export function stripQuiz(quiz) {
  if (!quiz) return quiz
  return {
    passMark: quiz.passMark,
    questions: (quiz.questions || []).map(({ options, ...q }) => ({ ...q, options: (options || []).map(({ correct, fb, ...o }) => o) })),
  }
}

// The same module with its quiz stripped.
export const withoutAnswers = (mod) => (mod?.quiz ? { ...mod, quiz: stripQuiz(mod.quiz) } : mod)

// What the student sees once they pick option `pick` of a question: right or not, which option was
// right, and the explanation of their pick and of the right option.
export function feedback(question, pick) {
  const right = question.options.findIndex((o) => o.correct)
  const o = question.options[pick]
  return { pick, correct: !!o?.correct, right, fb: o?.fb || '', rightFb: question.options[right]?.fb || '' }
}

// Marks a whole attempt: answers = { questionId: optionIndex }.
export function markQuiz(quiz, answers) {
  const { questions, passMark } = quiz
  const correct = questions.filter((q) => Number.isInteger(answers?.[q.id]) && q.options[answers[q.id]]?.correct).length
  const score = correct / questions.length
  return { score, correct, total: questions.length, passed: score >= passMark }
}
