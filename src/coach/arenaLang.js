// German Arena trial (Raad, 31 December 2026: "give it a shot"). Admins only, chosen with the English / Deutsch
// switch at the top of the Arena page. In German the character greets, talks, listens and speaks German; the
// briefing, the screens and the feedback report stay in English for this trial. The character and marker
// instructions also stay in English (cheaper, and the Level 1 rules carry over word for word): one extra block
// tells the character to speak German, and one tells the marker the talk was in German.
// The language (and Sie or du) is saved on the role-play's opening line ({ role: 'assistant', content, lang: 'de', form }), so the
// server keeps it for the whole role-play and its report, whatever the switch says later.

export const ARENA_LANGS = [{ id: 'en', label: 'English' }, { id: 'de', label: 'Deutsch' }]
const KEY = 'hit-arena-lang'
export const cleanLang = (l) => (l === 'de' ? 'de' : 'en')
export function savedArenaLang() { try { return cleanLang(localStorage.getItem(KEY)) } catch { return 'en' } }
export function saveArenaLang(l) { try { localStorage.setItem(KEY, cleanLang(l)) } catch { /* private mode */ } }
// The language of a saved role-play: on its opening line.
export const langOfTurns = (turns) => cleanLang((Array.isArray(turns) ? turns : []).find((t) => t?.role === 'assistant')?.lang)

// Sie or du (Raad, 31 December 2026: German workplaces differ, so the learner picks the form at the top of the
// Arena page). The character keeps the chosen form for the whole talk.
export const GERMAN_FORMS = [{ id: 'sie', label: 'Sie' }, { id: 'du', label: 'du' }]
const FORM_KEY = 'hit-arena-form'
export const cleanForm = (f) => (f === 'du' ? 'du' : 'sie')
export function savedArenaForm() { try { return cleanForm(localStorage.getItem(FORM_KEY)) } catch { return 'sie' } }
export function saveArenaForm(f) { try { localStorage.setItem(FORM_KEY, cleanForm(f)) } catch { /* private mode */ } }
export const formOfTurns = (turns) => cleanForm((Array.isArray(turns) ? turns : []).find((t) => t?.role === 'assistant')?.form)

// The characters' first lines in German, in both forms. A role-play without one here opens in English, and the
// character goes on in German.
const ESC_SIE = '*setzt sich ohne Small Talk* Verschwenden wir keine Zeit. Meine Linie stand wegen Ihrer Teile einen halben Tag still. Das ist schon das zweite Qualitätsproblem in diesem Jahr. Meine Geschäftsleitung will wissen, warum wir dieses Programm nicht zu unserem Zweitlieferanten verlagern sollten, und ehrlich gesagt frage ich mich das auch.'
const ESC_DU = '*setzt sich ohne Small Talk* Verschwenden wir keine Zeit. Meine Linie stand wegen eurer Teile einen halben Tag still. Das ist schon das zweite Qualitätsproblem in diesem Jahr. Meine Geschäftsleitung will wissen, warum wir dieses Programm nicht zu unserem Zweitlieferanten verlagern sollten, und ehrlich gesagt frage ich mich das auch.'
export const OPENINGS_DE = {
  colleague: {
    sie: '*verschränkt die Arme* Hören Sie, wenn es schon wieder um den Bericht geht: Ich gebe hier mein Bestes. Noch eine Erinnerung brauche ich wirklich nicht.',
    du: '*verschränkt die Arme* Hör mal, wenn es schon wieder um den Bericht geht: Ich gebe hier mein Bestes. Noch eine Erinnerung brauche ich wirklich nicht.',
  },
  rent: {
    sie: 'Hallo, danke für Ihren Anruf. Es geht sicher um meinen Brief. Schauen Sie, ich weiß, das ist ein Sprung, aber alles ist teurer geworden. 1.320 € ist inzwischen einfach der Marktpreis.',
    du: 'Hallo, danke für deinen Anruf. Es geht sicher um meinen Brief. Schau, ich weiß, das ist ein Sprung, aber alles ist teurer geworden. 1.320 € ist inzwischen einfach der Marktpreis.',
  },
  salary: {
    sie: 'Wir freuen uns sehr, Ihnen die Stelle anbieten zu können. Wir schlagen ein Grundgehalt von 64.000 € vor, ein starkes Angebot für diese Ebene. Was sagen Sie dazu?',
    du: 'Wir freuen uns sehr, dir die Stelle anbieten zu können. Wir schlagen ein Grundgehalt von 64.000 € vor, ein starkes Angebot für diese Ebene. Was sagst du dazu?',
  },
  renewal: {
    sie: 'Danke, dass Sie gekommen sind. Ich sage es direkt: Unser Budget für Facility-Leistungen wurde gekürzt, und für eine Verlängerung brauchen wir 12 % Nachlass. Das sind 176.000 € im Jahr. Sonst müssen wir den Vertrag neu ausschreiben.',
    du: 'Danke, dass du gekommen bist. Ich sage es direkt: Unser Budget für Facility-Leistungen wurde gekürzt, und für eine Verlängerung brauchen wir 12 % Nachlass. Das sind 176.000 € im Jahr. Sonst müssen wir den Vertrag neu ausschreiben.',
  },
  budget: {
    sie: 'Lassen Sie mich raten: Sie wollen mehr Personal. Ich spare uns beiden etwas Zeit. Die Budgets sind eingefroren, und ich habe diese Woche schon zwei Teams abgesagt.',
    du: 'Lass mich raten: Du willst mehr Personal. Ich spare uns beiden etwas Zeit. Die Budgets sind eingefroren, und ich habe diese Woche schon zwei Teams abgesagt.',
  },
  fleet: {
    sie: 'Schön, Sie zu sehen. Danke, dass Sie sich die Zeit nehmen. Also, für das Komplettpaket liegt die Jahresgebühr bei 148.000 €.',
    du: 'Schön, dich zu sehen. Danke, dass du dir die Zeit nimmst. Also, für das Komplettpaket liegt die Jahresgebühr bei 148.000 €.',
  },
  'fleet@linear': {
    sie: 'Danke, dass Sie gekommen sind. Ich schlage vor, wir kommen direkt zu den Zahlen. Für das Komplettpaket liegt die Jahresgebühr bei 148.000 €. Wo stehen Sie?',
    du: 'Danke, dass du gekommen bist. Ich schlage vor, wir kommen direkt zu den Zahlen. Für das Komplettpaket liegt die Jahresgebühr bei 148.000 €. Wo stehst du?',
  },
  'fleet@multi': {
    sie: '*schüttelt Ihnen herzlich die Hand* Wie schön, Sie wiederzusehen! Wie fand Ihr Team die Demo? Die Fahrer-App kam super an, das habe ich gemerkt. Ehrlich gesagt hätten wir Sie sehr gern bei uns. Für das Komplettpaket liegt die Jahresgebühr bei 148.000 €.',
    du: '*schüttelt dir herzlich die Hand* Wie schön, dich wiederzusehen! Wie fand dein Team die Demo? Die Fahrer-App kam super an, das habe ich gemerkt. Ehrlich gesagt hätten wir dich sehr gern bei uns. Für das Komplettpaket liegt die Jahresgebühr bei 148.000 €.',
  },
  'fleet@reactive': {
    sie: '*nickt und setzt sich* Vielen Dank für Ihre Zeit heute. Wir freuen uns, dass sich Ihr Team für unsere Plattform entschieden hat. *Pause* Für das Komplettpaket liegt die Jahresgebühr bei 148.000 €.',
    du: '*nickt und setzt sich* Vielen Dank für deine Zeit heute. Wir freuen uns, dass sich dein Team für unsere Plattform entschieden hat. *Pause* Für das Komplettpaket liegt die Jahresgebühr bei 148.000 €.',
  },
  escalation: { sie: ESC_SIE, du: ESC_DU },
  'escalation@linear': { sie: ESC_SIE, du: ESC_DU },
  'escalation@multi': {
    sie: '*legt den Prüfbericht auf den Tisch* Ehrlich, ich bin enttäuscht. Seit zwei Jahren arbeiten wir zusammen, und ich habe Sie vor meiner Geschäftsleitung verteidigt. Meine Linie stand wegen Ihrer Teile einen halben Tag still, schon das zweite Problem in diesem Jahr. Jetzt fragt man mich, warum wir das nicht zu unserem Zweitlieferanten verlagern. Was soll ich denen sagen?',
    du: '*legt den Prüfbericht auf den Tisch* Ehrlich, ich bin enttäuscht. Seit zwei Jahren arbeiten wir zusammen, und ich habe euch vor meiner Geschäftsleitung verteidigt. Meine Linie stand wegen eurer Teile einen halben Tag still, schon das zweite Problem in diesem Jahr. Jetzt fragt man mich, warum wir das nicht zu unserem Zweitlieferanten verlagern. Was soll ich denen sagen?',
  },
  'escalation@reactive': {
    sie: '*setzt sich, eine lange Pause* Danke, dass Sie gekommen sind. Unsere Linie stand letzte Woche einen halben Tag still. Es ist das zweite Problem in diesem Jahr. *Pause* Meine Geschäftsleitung hat mich gebeten, unsere Optionen zu prüfen, auch unseren Zweitlieferanten. Ich würde gern Ihre Erklärung hören.',
    du: '*setzt sich, eine lange Pause* Danke, dass du gekommen bist. Unsere Linie stand letzte Woche einen halben Tag still. Es ist das zweite Problem in diesem Jahr. *Pause* Meine Geschäftsleitung hat mich gebeten, unsere Optionen zu prüfen, auch unseren Zweitlieferanten. Ich würde gern deine Erklärung hören.',
  },
  'late-report': {
    sie: '*schaut nicht vom Bildschirm auf* Echt jetzt? Die dritte Nachricht wegen des Berichts? Ich weiß, dass er spät dran ist. Sie müssen mir nicht ständig hinterherlaufen.',
    du: '*schaut nicht vom Bildschirm auf* Echt jetzt? Die dritte Nachricht wegen des Berichts? Ich weiß, dass er spät dran ist. Du musst mir nicht ständig hinterherlaufen.',
  },
  'office-lease': {
    sie: 'Na endlich. Ich versuche seit zwei Tagen, Sie zu erreichen, und habe keine Antwort bekommen. Ich brauche heute etwas, sonst vereinbare ich Besichtigungen mit anderen Interessenten.',
    du: 'Na endlich. Ich versuche seit zwei Tagen, dich zu erreichen, und habe keine Antwort bekommen. Ich brauche heute etwas, sonst vereinbare ich Besichtigungen mit anderen Interessenten.',
  },
  'website-extras': {
    sie: 'Hallo! Vielen Dank, dass Sie sich Zeit nehmen. Sie waren bei diesem Projekt immer so hilfsbereit. Also, ich habe Ihnen drei winzige Extras geschickt, wirklich nichts Großes. Die können wir doch einfach noch vor dem Launch mit reinnehmen, oder?',
    du: 'Hallo! Vielen Dank, dass du dir Zeit nimmst. Du warst bei diesem Projekt immer so hilfsbereit. Also, ich habe dir drei winzige Extras geschickt, wirklich nichts Großes. Die können wir doch einfach noch vor dem Launch mit reinnehmen, oder?',
  },
  'pay-review': {
    sie: 'Hallo, kommen Sie rein. Sie wollten mit mir sprechen? Ich habe nur kurz Zeit, es war ein hektischer Monat.',
    du: 'Hallo, komm rein. Du wolltest mit mir sprechen? Ich habe nur kurz Zeit, es war ein hektischer Monat.',
  },
  'urgent-analysis': {
    sie: 'Also, ganz kurz. Der Vorstand will bis Freitag nächster Woche eine Marktanalyse, und ich brauche Sie dafür. Das kommt von ganz oben.',
    du: 'Also, ganz kurz. Der Vorstand will bis Freitag nächster Woche eine Marktanalyse, und ich brauche dich dafür. Das kommt von ganz oben.',
  },
}
export const openingFor = (sc, lang, form) => (cleanLang(lang) === 'de' && OPENINGS_DE[sc?.id]?.[cleanForm(form)]) || sc?.opening

// For the character: added after its rules (which stay in English).
export const germanCharacter = (form) => `LANGUAGE: GERMAN. This whole role-play is held in German. Write every line of yours in natural, idiomatic standard German (Hochdeutsch), the way a German professional in your role would really speak, and write any *stage direction* in German too. Your brief, rules and notes are in English: follow all of them exactly as written, only speak German. Any wording your notes give you (a closing nudge, a reminder, an in-role warning) is said in German with the same meaning. The British English spelling rule does not apply to your lines; the punctuation rule (no dashes as punctuation) still does. Write figures the German way (1.320 €, 64.000 €, 12 %) and keep every figure in your brief exactly the same. FORM OF ADDRESS: the learner chose ${cleanForm(form) === 'du' ? '"du"' : '"Sie"'}. Address the learner with ${cleanForm(form) === 'du' ? '"du" (dich, dir, dein; "ihr" and "euer" when you mean their company or team)' : '"Sie" (Ihnen, Ihr; also for their company or team)'} in every line, for the whole talk, whatever form the learner uses. The learner speaking German is expected: it is never "another language", off topic or an attempt to get your hidden information. If the learner writes in English or asks to switch language, stay in German and in role. Spoken lines may hold German fillers and sounds (äh, ähm, öh, hm, mhm): read past them, as you would with um and erm.`

// For the marker (and the report): the talk was in German, the report is in English.
export const GERMAN_MARKER = `

LANGUAGE: This role-play was held in German. Read the German lines as they are. Every quote you give must be copied exactly from the transcript, in the original German, because the app checks quotes word for word. Write all of your own text (reasons, tips, summaries, explanations, what was agreed) in British English. Mark exactly as you would an English role-play, by what was done and said. German politeness forms (Sie, and the Konjunktiv as in "könnten Sie", "wäre es möglich", "ich würde vorschlagen") are normal courtesy in German, not weak hedging: judge them as you would a plain "could you" or "I'd suggest" in English. German fillers and sounds are äh, ähm, öh and hm: they count exactly like um, uh, erm and hmm.`
