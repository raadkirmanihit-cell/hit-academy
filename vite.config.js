import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { pathToFileURL } from 'node:url'
import { liveModulesCode } from './scripts/content-outline.mjs'
import { scenarioSecrets } from './scripts/strip-scenario-secrets.mjs'
import { stripQuiz } from './src/platform/quizCheck.js'

// 'virtual:course-modules' is the course content the browser gets.
// Live website (Supabase settings present): Module 1 in full, Modules 2 to 7 as an outline only.
// Their lessons come from the server for students who own them (api/content.js), so paid lessons and
// quiz answers are not in the public website files. Preview and local builds: the full course.
function courseModules(live) {
  const ID = 'virtual:course-modules', RID = '\0' + ID
  return {
    name: 'course-modules',
    resolveId: (id) => (id === ID ? RID : null),
    async load(id) {
      if (id !== RID) return null
      if (!live) return `export { modules } from '/src/content/index.js'\n`
      return liveModulesCode(new URL('./', import.meta.url))
    },
  }
}

// Live website: graded quizzes go without their answers and explanations (Module 1's too, which is in
// the public files). Each answer is checked by the server when the student picks it (api/content.js).
function quizWithoutAnswers(live) {
  return {
    name: 'quiz-without-answers',
    async load(id) {
      if (!live || !/[\\/]src[\\/]content[\\/]module-\d+[\\/]quiz\.js$/.test(id)) return null
      const { quiz } = await import(pathToFileURL(id).href + `?t=${Date.now()}`)
      return `export const quiz = ${JSON.stringify(stripQuiz(quiz))}\n`
    },
  }
}

// 'virtual:company-overlays' is the company edition (workplace examples, src/content/company/).
// Live website: Module 1's overlay only (the server applies the others to the lessons it sends).
// Preview and local builds: all seven.
function companyOverlays(live) {
  const ID = 'virtual:company-overlays', RID = '\0' + ID
  return {
    name: 'company-overlays',
    resolveId: (id) => (id === ID ? RID : null),
    load(id) {
      if (id !== RID) return null
      if (!live) return `export { overlays } from '/src/content/company/index.js'\n`
      return `import m1 from '/src/content/company/m1.js'\nexport const overlays = { m1 }\n`
    },
  }
}

// base './' keeps the build portable: it runs from any folder or host.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }
  const live = !!(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)
  return {
    plugins: [react(), quizWithoutAnswers(live), courseModules(live), companyOverlays(live), scenarioSecrets(live)],
    base: './',
    build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  }
})
