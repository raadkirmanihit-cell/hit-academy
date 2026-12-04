import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { liveModulesCode } from './scripts/content-outline.mjs'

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

// base './' keeps the build portable: it runs from any folder or host.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }
  const live = !!(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY)
  return {
    plugins: [react(), courseModules(live)],
    base: './',
    build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
  }
})
