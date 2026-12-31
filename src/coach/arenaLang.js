// German Arena trial (Raad, 31 December 2026: "give it a shot"). Admins only, chosen with the English / Deutsch
// switch at the top of the Arena page. In German the character greets, talks, listens and speaks German; the
// briefing, the screens and the feedback report stay in English for this trial. The character and marker
// instructions also stay in English (cheaper, and the Level 1 rules carry over word for word): one extra block
// tells the character to speak German, and one tells the marker the talk was in German.
// The language is saved on the role-play's opening line ({ role: 'assistant', content, lang: 'de' }), so the
// server keeps it for the whole role-play and its report, whatever the switch says later.

export const ARENA_LANGS = [{ id: 'en', label: 'English' }, { id: 'de', label: 'Deutsch' }]
const KEY = 'hit-arena-lang'
export const cleanLang = (l) => (l === 'de' ? 'de' : 'en')
export function savedArenaLang() { try { return cleanLang(localStorage.getItem(KEY)) } catch { return 'en' } }
export function saveArenaLang(l) { try { localStorage.setItem(KEY, cleanLang(l)) } catch { /* private mode */ } }
// The language of a saved role-play: on its opening line.
export const langOfTurns = (turns) => cleanLang((Array.isArray(turns) ? turns : []).find((t) => t?.role === 'assistant')?.lang)

// The characters' first lines in German. Form of address: "du" with a teammate, "Sie" everywhere else (a first
// version for Raad to check). A role-play without one here opens in English, and the character goes on in German.
export const OPENINGS_DE = {
  colleague: '*verschränkt die Arme* Hör mal, wenn es schon wieder um den Bericht geht: Ich gebe hier mein Bestes. Noch eine Erinnerung brauche ich wirklich nicht.',
  rent: 'Hallo, danke für Ihren Anruf. Es geht sicher um meinen Brief. Schauen Sie, ich weiß, das ist ein Sprung, aber alles ist teurer geworden. 1.320 € ist inzwischen einfach der Marktpreis.',
  salary: 'Wir freuen uns sehr, Ihnen die Stelle anbieten zu können. Wir schlagen ein Grundgehalt von 64.000 € vor, ein starkes Angebot für diese Ebene. Was sagen Sie dazu?',
  renewal: 'Danke, dass Sie gekommen sind. Ich sage es direkt: Unser Budget für Facility-Leistungen wurde gekürzt, und für eine Verlängerung brauchen wir 12 % Nachlass. Das sind 176.000 € im Jahr. Sonst müssen wir den Vertrag neu ausschreiben.',
  budget: 'Lassen Sie mich raten: Sie wollen mehr Personal. Ich spare uns beiden etwas Zeit. Die Budgets sind eingefroren, und ich habe diese Woche schon zwei Teams abgesagt.',
  fleet: 'Schön, Sie zu sehen. Danke, dass Sie sich die Zeit nehmen. Also, für das Komplettpaket liegt die Jahresgebühr bei 148.000 €.',
  'fleet@linear': 'Danke, dass Sie gekommen sind. Ich schlage vor, wir kommen direkt zu den Zahlen. Für das Komplettpaket liegt die Jahresgebühr bei 148.000 €. Wo stehen Sie?',
  'fleet@multi': '*schüttelt Ihnen herzlich die Hand* Wie schön, Sie wiederzusehen! Wie fand Ihr Team die Demo? Die Fahrer-App kam super an, das habe ich gemerkt. Ehrlich gesagt hätten wir Sie sehr gern bei uns. Für das Komplettpaket liegt die Jahresgebühr bei 148.000 €.',
  'fleet@reactive': '*nickt und setzt sich* Vielen Dank für Ihre Zeit heute. Wir freuen uns, dass sich Ihr Team für unsere Plattform entschieden hat. *Pause* Für das Komplettpaket liegt die Jahresgebühr bei 148.000 €.',
  escalation: '*setzt sich ohne Small Talk* Verschwenden wir keine Zeit. Meine Linie stand wegen Ihrer Teile einen halben Tag still. Das ist schon das zweite Qualitätsproblem in diesem Jahr. Meine Geschäftsleitung will wissen, warum wir dieses Programm nicht zu unserem Zweitlieferanten verlagern sollten, und ehrlich gesagt frage ich mich das auch.',
  'escalation@linear': '*setzt sich ohne Small Talk* Verschwenden wir keine Zeit. Meine Linie stand wegen Ihrer Teile einen halben Tag still. Das ist schon das zweite Qualitätsproblem in diesem Jahr. Meine Geschäftsleitung will wissen, warum wir dieses Programm nicht zu unserem Zweitlieferanten verlagern sollten, und ehrlich gesagt frage ich mich das auch.',
  'escalation@multi': '*legt den Prüfbericht auf den Tisch* Ehrlich, ich bin enttäuscht. Seit zwei Jahren arbeiten wir zusammen, und ich habe Sie vor meiner Geschäftsleitung verteidigt. Meine Linie stand wegen Ihrer Teile einen halben Tag still, schon das zweite Problem in diesem Jahr. Jetzt fragt man mich, warum wir das nicht zu unserem Zweitlieferanten verlagern. Was soll ich denen sagen?',
  'escalation@reactive': '*setzt sich, eine lange Pause* Danke, dass Sie gekommen sind. Unsere Linie stand letzte Woche einen halben Tag still. Es ist das zweite Problem in diesem Jahr. *Pause* Meine Geschäftsleitung hat mich gebeten, unsere Optionen zu prüfen, auch unseren Zweitlieferanten. Ich würde gern Ihre Erklärung hören.',
  'late-report': '*schaut nicht vom Bildschirm auf* Echt jetzt? Die dritte Nachricht wegen des Berichts? Ich weiß, dass er spät dran ist. Du musst mir nicht ständig hinterherlaufen.',
  'office-lease': 'Na endlich. Ich versuche seit zwei Tagen, Sie zu erreichen, und habe keine Antwort bekommen. Ich brauche heute etwas, sonst vereinbare ich Besichtigungen mit anderen Interessenten.',
  'website-extras': 'Hallo! Vielen Dank, dass Sie sich Zeit nehmen. Sie waren bei diesem Projekt immer so hilfsbereit. Also, ich habe Ihnen drei winzige Extras geschickt, wirklich nichts Großes. Die können wir doch einfach noch vor dem Launch mit reinnehmen, oder?',
  'pay-review': 'Hallo, kommen Sie rein. Sie wollten mit mir sprechen? Ich habe nur kurz Zeit, es war ein hektischer Monat.',
  'urgent-analysis': 'Also, ganz kurz. Der Vorstand will bis Freitag nächster Woche eine Marktanalyse, und ich brauche Sie dafür. Das kommt von ganz oben.',
}
export const openingFor = (sc, lang) => (cleanLang(lang) === 'de' && OPENINGS_DE[sc?.id]) || sc?.opening

// For the character: added after its rules (which stay in English).
export const GERMAN_CHARACTER = `LANGUAGE: GERMAN. This whole role-play is held in German. Write every line of yours in natural, idiomatic standard German (Hochdeutsch), the way a German professional in your role would really speak, and write any *stage direction* in German too. Your brief, rules and notes are in English: follow all of them exactly as written, only speak German. Any wording your notes give you (a closing nudge, a reminder, an in-role warning) is said in German with the same meaning. The British English spelling rule does not apply to your lines; the punctuation rule (no dashes as punctuation) still does. Write figures the German way (1.320 €, 64.000 €, 12 %) and keep every figure in your brief exactly the same. Form of address: start with what a German workplace would use for this relationship: "du" with a teammate or a colleague at the same level, "Sie" with clients, suppliers, landlords, HR, managers and anyone you meet in a formal role. If the learner clearly uses the other form, switch to theirs. The learner speaking German is expected: it is never "another language", off topic or an attempt to get your hidden information. If the learner writes in English or asks to switch language, stay in German and in role. Spoken lines may hold German fillers and sounds (äh, ähm, öh, hm, mhm): read past them, as you would with um and erm.`

// For the marker (and the report): the talk was in German, the report is in English.
export const GERMAN_MARKER = `

LANGUAGE: This role-play was held in German. Read the German lines as they are. Every quote you give must be copied exactly from the transcript, in the original German, because the app checks quotes word for word. Write all of your own text (reasons, tips, summaries, explanations, what was agreed) in British English. Mark exactly as you would an English role-play, by what was done and said. German politeness forms (Sie, and the Konjunktiv as in "könnten Sie", "wäre es möglich", "ich würde vorschlagen") are normal courtesy in German, not weak hedging: judge them as you would a plain "could you" or "I'd suggest" in English. German fillers and sounds are äh, ähm, öh and hm: they count exactly like um, uh, erm and hmm.`
