// The admin's language choice for the German trial (Raad, 31 December 2026). One choice for the course and the
// Arena: the same device setting as the Arena's English / Deutsch switch (src/coach/arenaLang.js, 'hit-arena-lang').
// Students never see German: the app only reads this for admins.
export const COURSE_LANGS = [{ id: 'en', label: 'English' }, { id: 'de', label: 'Deutsch' }]
const KEY = 'hit-arena-lang'
export const cleanLang = (l) => (l === 'de' ? 'de' : 'en')
export function savedLang() { try { return cleanLang(localStorage.getItem(KEY)) } catch { return 'en' } }
export function saveLang(l) { try { localStorage.setItem(KEY, cleanLang(l)) } catch { /* private mode */ } }

// The modules that have a German version so far. Each loads only when an admin picks Deutsch, so students
// never download it.
export const GERMAN = {
  m1: () => import('./m1.json'),
}
export const hasGerman = (moduleId) => Object.prototype.hasOwnProperty.call(GERMAN, moduleId)

// Words on the lesson screens around the content (buttons, labels).
const UI = {
  Module: 'Modul',
  Back: 'Zurück',
  Next: 'Weiter',
  'Start lesson 1': 'Lektion 1 starten',
  'Finish module': 'Modul abschließen',
  Outline: 'Gliederung',
  'Back to dashboard': 'Zurück zum Dashboard',
  of: 'von',
  sections: 'Abschnitten',
  Quiz: 'Quiz',
  You: 'Sie',
}
export const ui = (text, lang) => (lang === 'de' && UI[text]) || text
