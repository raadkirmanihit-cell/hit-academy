// The course content the public website carries. Module 1 is free, so it ships in full. Modules 2 to 7
// ship only as an outline: titles, the selling text, the page list (for progress and lesson links),
// the reading list and the one free preview exercise. Their lessons, activities and quiz are sent by
// the server (api/content.js) only to students who own the module.
// Used by vite.config.js for the live website build. The claude.ai preview keeps the full course.
import { pitch } from '../src/content/module-pitch.js'

export function outline(m) {
  const pv = pitch[m.id]?.preview
  const keep = (st, b) => pv && st.id === pv.step && b.t === pv.t && (!pv.id || b.id === pv.id)
  return {
    id: m.id, number: m.number, title: m.title, subtitle: m.subtitle, cover: m.cover, coverAlt: m.coverAlt, coverWide: m.coverWide,
    tags: m.tags, duration: m.duration, author: m.author, summary: m.summary, objectives: m.objectives, references: m.references,
    takeaways: [],
    quiz: { passMark: m.quiz?.passMark, questions: [] },
    sections: m.sections.map((s) => ({
      id: s.id, kind: s.kind, title: s.title,
      steps: s.steps.map((st) => ({ id: st.id, title: st.title, kind: st.kind, blocks: st.blocks.filter((b) => keep(st, b)) })),
    })),
    outline: true, // the full module is loaded from the server once the student owns it
  }
}

// The code of the virtual module 'virtual:course-modules' for the live build.
export async function liveModulesCode(root) {
  const { modules } = await import(new URL('src/content/index.js', root).href + `?t=${Date.now()}`)
  const outlines = Object.fromEntries(Object.entries(modules).filter(([id]) => id !== 'm1').map(([id, m]) => [id, outline(m)]))
  return `import m1 from '/src/content/module-01/index.js'\nexport const modules = { m1, ...${JSON.stringify(outlines)} }\n`
}
