// German page text for the Arena trial (Raad, 31 December 2026): when an admin switches the Arena to Deutsch,
// the Arena page and each role-play page show in German, including the scenario descriptions and briefings.
// Display only: the scenario objects the character and the marker use stay in English, and the feedback
// report stays in English for now. The app addresses the learner as "Sie" (the character uses Sie or du as
// picked on the role-play page). Terms: everyday words are translated; names of techniques (H.I.T. Method,
// BATNA, ZOPA) stay in English. First version, for a native speaker to check.
import { createContext, useContext } from 'react'
import { baseScenarioId } from './scenarios.js'

// 'en' everywhere outside the Arena page, so shared parts (voice buttons, microphone) are unchanged elsewhere.
export const ArenaLangContext = createContext('en')
export const useArenaDe = () => useContext(ArenaLangContext) === 'de'

export const LEVEL_DE = { Beginner: 'Einsteiger', Intermediate: 'Fortgeschritten', Advanced: 'Profi' }
export const levelName = (de, level) => (de ? LEVEL_DE[level] || level : level)
export const RANKS_DE = {
  Beginner: { title: 'Souverän verhandeln', line: 'Sie bleiben unter Druck ruhig und erhalten die Beziehung.' },
  Intermediate: { title: 'Strategisch verhandeln', line: 'Sie verhandeln über Interessen, Optionen und Alternativen.' },
  Advanced: { title: 'Meisterhaft verhandeln', line: 'Sie halten harten Taktiken stand und schließen gut ab.' },
}
// Style-quiz dimensions (src/content/style-profile.js), as named in the style-gap note.
export const STYLE_TITLES_DE = {
  Communicating: 'Kommunikation', 'Giving negative feedback': 'Kritik äußern', Persuading: 'Überzeugen', Leading: 'Führen',
  Deciding: 'Entscheiden', Trusting: 'Vertrauen', Disagreeing: 'Widersprechen', Scheduling: 'Zeitplanung',
}

const HEAD_DE = {
  'The situation': 'Die Situation',
  'Who you are dealing with': 'Mit wem Sie es zu tun haben',
  'What you know': 'Was Sie wissen',
  'What is at stake': 'Was auf dem Spiel steht',
  'Your goals': 'Ihre Ziele',
}

// Per role-play: title, "Play ..." line (you), brief, the counterpart's role and the briefing cards' items,
// in the same order as the English background.
const SCENARIOS_DE = {
  colleague: {
    title: 'Der frustrierte Kollege',
    you: 'die Projektleitung, die braucht, dass ein Kollege seinen Teil eines Berichts pünktlich liefert',
    brief: 'Ihr Kollege Alex hat zwei Termine für einen gemeinsamen Kundenbericht verpasst, und Sie müssen das vor der Präsentation am Freitag klären.',
    role: 'Kollege im Projekt',
    bg: [
      ['Sie leiten die Arbeit an einem Bericht für einen der wichtigsten Kunden Ihres Unternehmens.', 'Es ist Dienstag. Die Kundenpräsentation ist am Freitagmorgen, und Sie möchten den vollständigen Entwurf bis Donnerstagmittag, um ihn durchzusehen.', 'Alex ist für die Marktanalyse und die Datendiagramme zuständig und hat zwei vereinbarte Termine dafür verpasst.'],
      ['Alex, seit drei Jahren Kollege, normalerweise zuverlässig und beliebt.', 'Alex berichtet an einen anderen Manager, nicht an Sie.', 'In letzter Zeit wirkte Alex in Teammeetings gestresst und kurz angebunden.'],
      ['Ohne den Teil von Alex kann der Bericht nicht an den Kunden gehen.', 'Priya aus Ihrem Team hat diese Woche etwas Zeit.', 'Ihr eigener Manager hat Sie zweimal gefragt, ob der Bericht im Plan ist.'],
      ['Die Kundenbeziehung und Ihre Glaubwürdigkeit als Projektleitung.', 'Ihre Zusammenarbeit mit Alex und die Stimmung im Team.'],
      ['Ein realistischer Plan, an den sich alle halten, damit der Bericht am Freitag fertig ist.', 'Verstehen, was bei Alex wirklich los ist, und die Beziehung erhalten.'],
    ],
  },
  rent: {
    title: 'Die Mieterhöhung',
    you: 'die Mietpartei, deren Vermieter die Miete erhöhen will',
    brief: 'Ihr Vermieter will die Miete um 20 % erhöhen, und Sie haben angerufen, um darüber zu sprechen.',
    role: 'Vermieter der Wohnung',
    bg: [
      ['Sie wohnen seit vier Jahren in einer Dreizimmerwohnung und zahlen 1.100 € im Monat.', 'Sie haben immer pünktlich gezahlt und die Wohnung gut behandelt.', 'Ihr Vermieter hat geschrieben, dass die Miete in drei Monaten auf 1.320 € im Monat steigt (+20 %).'],
      ['Chris, ein privater Vermieter, dem nur diese eine Wohnung gehört.', 'Ihr Verhältnis war immer freundlich, wenn auch nicht eng.'],
      ['Laut Mietspiegel und aktuellen Anzeigen kosten ähnliche Wohnungen in der Nähe 1.180 € bis 1.250 €.', 'Sie haben zwei Wohnungen für 1.200 € gesehen. Sie sind kleiner oder weiter von Ihrer Arbeit entfernt.', 'Ein Umzug würde Sie etwa 3.000 € kosten (Makler, Umzug, doppelte Miete) und viel Stress bedeuten.', 'Der Küchenhahn tropft, und das Schlafzimmerfenster schließt nicht richtig. Sie haben beides im Frühjahr gemeldet, und nichts ist passiert.'],
      ['Ihr Monatsbudget und ein Zuhause, das Sie mögen, nah an Ihrer Arbeit.', 'Ein gutes Verhältnis zu der Person, die für Ihr Zuhause verantwortlich ist.'],
      ['Die Erhöhung fair halten, idealerweise bei höchstens 1.200 €.', 'Die Reparaturen erledigt bekommen.', 'Mit Chris auf gutem Fuß bleiben.'],
    ],
  },
  salary: {
    title: 'Das Gehaltsangebot',
    you: 'eine Person, die ein Jobangebot für eine Senior-Marketingrolle verhandelt',
    brief: 'Sie haben ein Angebot für eine Senior-Marketingrolle bekommen, die Sie wirklich wollen, und sprechen mit der Personalabteilung über das Angebot.',
    role: 'Personalleitung',
    bg: [
      ['Sie haben sich als Senior Marketing Manager bei einer wachsenden Konsumgütermarke beworben.', 'Die letzten Gespräche liefen gut, und die Führungskraft hat Ihnen gesagt, dass sie Sie im Team haben möchte.', 'Die Personalabteilung hat Sie zu einem Gespräch eingeladen, um das Angebot vorzustellen.'],
      ['Sam aus der Personalabteilung. Professionell und freundlich und dafür verantwortlich, dass die Gehälter in den Bändern des Unternehmens bleiben.'],
      ['Marktdaten für diese Rolle (zwei Gehaltsstudien und zwei Personalvermittler) liegen bei 72.000 € bis 78.000 €.', 'Sie verdienen derzeit 66.000 €.', 'Sie haben ein zweites Angebot über 70.000 € von einer kleineren Agentur. Es läuft in einer Woche ab.', 'Neben dem Grundgehalt können Pakete hier einen Bonus, einen Termin für die Gehaltsüberprüfung, ein Weiterbildungsbudget, Homeoffice-Tage, den Jobtitel und das Startdatum enthalten.'],
      ['Das ist der Job, den Sie am meisten wollen: die Marke, das Team und die Entwicklung.', 'Ihr Einstiegsgehalt ist die Basis für jede künftige Gehaltserhöhung.'],
      ['Mindestens 75.000 € oder ein Paket, das Ihnen gleich viel wert ist.', 'Die Beziehung zum neuen Arbeitgeber gut beginnen.'],
    ],
  },
  renewal: {
    title: 'Die Vertragsverlängerung',
    you: 'die Kundenbetreuung, deren größter Kunde für die Verlängerung 12 % Preisnachlass will',
    brief: 'Ihr größter Kunde will für die Vertragsverlängerung 12 % Preisnachlass, und Sie treffen die Einkaufsleitung, um darüber zu sprechen.',
    role: 'Einkaufsleitung des Kunden',
    bg: [
      ['Sie sind Kundenbetreuer bei einem Unternehmen, das Gebäude- und Reinigungsdienste für Büros anbietet.', 'Ihr größter Kunde arbeitet seit drei Jahren mit Ihnen und zahlt 200.000 € im Jahr.', 'Der Vertrag endet in zwei Monaten. Die Einkaufsleitung hat geschrieben, dass sie für die Verlängerung 12 % Nachlass will (176.000 €), sonst wird der Vertrag ausgeschrieben.'],
      ['Sam, Einkaufsleitung des Kunden. Professionell und freundlich, und an Einsparungen gemessen.'],
      ['Ihr Service war gut: 96 % der Aufgaben pünktlich erledigt und zwei Beschwerden im letzten Jahr, beide innerhalb eines Tages behoben.', 'Ihre eigenen Kosten sind dieses Jahr um etwa 4 % gestiegen, vor allem die Löhne.', 'Ihre Geschäftsführung hat Ihnen erlaubt, selbst bis auf 188.000 € (6 % Nachlass) zu gehen.', 'Sie könnten günstigere Optionen anbieten: weniger Reinigungen in selten genutzten Räumen oder einen Dreijahresvertrag.'],
      ['Der größte Kunde in Ihrem Portfolio und sein Umsatz.', 'Ihr Ansehen bei Ihrer Geschäftsführung, die erwartet, dass Sie die Marge schützen.'],
      ['Verlängerung zu 190.000 € oder mehr, oder ein Paket, das Ihnen gleich viel wert ist.', 'Eine gute Zusammenarbeit mit dem Kunden erhalten.'],
    ],
  },
  budget: {
    title: 'Die Anfrage nach einer zusätzlichen Stelle',
    you: 'die Teamleitung, die die Finanzleitung um Budget für eine zusätzliche Person im Team bittet',
    brief: 'Ihr Team ist nach zwei neuen Kunden überlastet, und Sie bitten die Finanzleitung um Budget für eine zusätzliche Person.',
    role: 'Finanzleitung',
    bg: [
      ['Sie leiten ein Customer-Success-Team mit sechs Personen.', 'Dieses Quartal hat Ihr Team zwei neue Kunden gewonnen, mit etwa 240.000 € neuem Umsatz im Jahr.', 'Seit zwei Monaten machen alle etwa acht Überstunden pro Woche, und eine Person im Team hat Ihnen gesagt, dass sie kurz vor dem Burn-out steht.', 'Das Unternehmen hat Anfang des Jahres ein Sparprogramm angekündigt.'],
      ['Dana, die Finanzleitung. Im ganzen Unternehmen als hart und direkt bekannt, und dafür, zuerst Nein zu sagen.'],
      ['Eine Vollzeitstelle kostet etwa 60.000 € im Jahr.', 'Eine externe Kraft für sechs Monate kostet etwa 30.000 €.', 'Beide neuen Kunden haben eine 90-Tage-Prüfklausel: Ist der Service schlecht, können sie gehen.'],
      ['Die Servicequalität für die neuen Kunden und der Umsatz, der daran hängt.', 'Die Gesundheit Ihres Teams und dass gute Leute bleiben.'],
      ['Die Freigabe für eine Vollzeitstelle.', 'Wenn nicht, mindestens eine externe Kraft für sechs Monate, ab sofort.', 'Eine Zusammenarbeit mit Dana, die die nächste Anfrage leichter macht.'],
    ],
  },
  fleet: {
    title: 'Der Flottenmanagement-Deal',
    you: 'die Person, die für ihr Unternehmen ein Flottenmanagementsystem einkauft',
    brief: 'Sie kaufen ein neues Flottenmanagementsystem für Ihr Unternehmen und treffen die Vertriebsleitung des Anbieters, um die Jahreslizenz zu vereinbaren.',
    role: 'Vertriebsleitung beim Anbieter',
    bg: [
      ['Sie leiten den Betrieb eines mittelgroßen Logistikunternehmens mit etwa 220 Fahrzeugen.', 'Ihr jetziges Flottensystem ist veraltet und sein Vertrag endet in vier Monaten, also muss das neue System vorher laufen.', 'Nach einer langen Auswahl bevorzugt Ihr Team die Plattform dieses Anbieters, vor allem wegen der Fahrer-App und der Auswertungen.', 'Es ist der letzte Monat im Geschäftsquartal des Anbieters.'],
      ['Jordan, Vertriebsleitung beim Anbieter. Erfahren, freundlich und als harter Verhandler bekannt.', 'Sie haben sich einmal getroffen, bei der Produktvorführung.'],
      ['Vergleichbare Systeme kosten 90.000 € bis 105.000 € im Jahr.', 'Sie haben ein schriftliches Angebot eines anderen Anbieters über 98.000 € im Jahr. Das Produkt ist solide, aber die Auswertungen sind schwächer.', 'Die Einführung kostet in diesem Markt meist 5.000 € bis 10.000 €.', 'Ihre Finanzleitung hat bis zu 100.000 € im Jahr freigegeben und achtet auf die Gesamtkosten über drei Jahre, nicht nur auf das erste Jahr.', 'Sie dürfen für bis zu drei Jahre unterschreiben. Ihr Unternehmen zahlt lieber vierteljährlich.'],
      ['Verpassen Sie das Fenster von vier Monaten, zahlen Sie das alte System Monat für Monat mit Aufschlag.', 'Ihre Glaubwürdigkeit bei der Finanzleitung, die den Deal mit dem anderen Angebot vergleichen wird.'],
      ['Eine Jahresgebühr so weit unter 100.000 € wie möglich, mit Einführung inklusive.', 'Vierteljährliche Zahlungen und keine Überraschungen nach der Einigung.', 'Eine gute Zusammenarbeit mit einem Anbieter, von dem Sie jahrelang abhängen werden.'],
    ],
  },
  escalation: {
    title: 'Die Qualitätseskalation beim Kunden',
    you: 'die Programmleitung für ein Kundenprogramm, das ein Qualitätsproblem hat',
    brief: 'Ein Qualitätsproblem hat die Produktionslinie Ihres Kunden gestoppt, und die Programmleitung des Kunden hat eskaliert. Sie sind die Programmleitung, die das klären muss.',
    role: 'Programmleitung beim Kunden',
    bg: [
      ['Sie sind Programmleitung bei einem Zulieferer, der ein neues elektronisches Steuergerät an einen großen Kunden liefert, ein Programm im Wert von etwa 12 Millionen € im Jahr.', 'Letzte Woche ist eine Lieferung von 4.000 Geräten wegen eines Steckerfehlers in der Wareneingangsprüfung des Kunden durchgefallen. Die Produktionslinie stand einen halben Tag still.', 'Das ist das zweite Problem in diesem Jahr. Das erste, im Frühjahr, war ein kleiner Etikettierfehler.', 'Die Programmleitung des Kunden hat an Ihre Geschäftsführung eskaliert und dieses Treffen angesetzt.'],
      ['Morgan, Programmleitung beim Kunden. Sie arbeiten seit zwei Jahren zusammen, meist gut.', 'Morgan steht unter Druck der eigenen Geschäftsführung wegen der Markteinführung eines neuen Produkts.'],
      ['Ihre Ursachenanalyse weist auf ein Teil eines Unterlieferanten hin und ist zu etwa 80 % fertig.', 'Sofortmaßnahmen laufen: Der gesamte Bestand wird nachgeprüft.', 'Sie können 1.000 vollständig geprüfte Geräte innerhalb von 5 Arbeitstagen liefern und den Rest innerhalb von 3 Wochen.', 'Die Korrektur verschiebt den nächsten Meilenstein (die Vorserienfreigabe) um etwa 3 Wochen, außer der Kunde akzeptiert eine Lieferung in Etappen.', 'Die Änderung am Stecker wurde im Frühjahr gemeinsam freigegeben. Laut Ihren Unterlagen kam die Freigabe des Kunden drei Wochen später als geplant, was Ihre Prüfzeit verkürzt hat.', 'Ihre Geschäftsführung erlaubt Ihnen, über eine Kostenteilung zu sprechen und technische Unterstützung anzubieten, aber nicht, die volle Haftung zu übernehmen.'],
      ['Das Vertrauen des Kunden und die Zukunft eines langfristigen Programms.', 'Vertragsstrafen und das Risiko, Geschäft an einen zweiten Lieferanten zu verlieren.', 'Die Glaubwürdigkeit und die Arbeitslast Ihres Teams in den kommenden Wochen.'],
      ['Die Lage beruhigen und Vertrauen wieder aufbauen.', 'Einen realistischen Plan zur Wiederherstellung und einen neuen Zeitplan vereinbaren.', 'Keine Schuld und keine Strafen akzeptieren, die über das Faire hinausgehen.'],
    ],
  },
  'late-report': {
    title: 'Der verspätete Bericht',
    you: 'die Projektleitung, die braucht, dass ein Kollege seinen Teil eines Kundenberichts pünktlich liefert',
    brief: 'Ihr Kollege Alex hat zwei Termine für seinen Teil eines Kundenberichts verpasst, und Sie brauchen vor der Präsentation am Freitag einen Plan.',
    role: 'Kollege im Projekt',
    bg: [
      ['Sie leiten die Arbeit an einem Bericht für einen der wichtigsten Kunden Ihres Unternehmens.', 'Es ist Dienstag. Die Kundenpräsentation ist am Freitagmorgen, und Sie möchten den vollständigen Entwurf bis Donnerstagmittag, um ihn durchzusehen.', 'Alex ist für die Marktanalyse und die Datendiagramme zuständig und hat zwei vereinbarte Termine dafür verpasst.', 'Sie haben Alex diese Woche schon zweimal wegen des Berichts geschrieben.', 'Der Bericht geht am Freitag unter den Namen des Projektteams an den Kunden.', 'Bei früheren Terminen haben oft diejenigen präsentiert, die den jeweiligen Teil geschrieben haben. Für Freitag steht bisher nur Ihr Name auf der Agenda.', 'Als Projektleitung entscheiden Sie über die Termine, wer wem hilft und wer präsentiert.'],
      ['Alex, seit drei Jahren Kollege, normalerweise zuverlässig.', 'Bis vor zwei Wochen war Alex dem Zeitplan voraus.', 'Alex berichtet an einen anderen Manager, nicht an Sie. Sie verstehen sich gut mit Alex\' Manager.'],
      ['Ohne den Teil von Alex kann der Bericht nicht an den Kunden gehen.', 'Priya aus Ihrem Team hat diese Woche etwas Zeit.', 'Ihr eigener Manager hat Sie zweimal gefragt, ob der Bericht im Plan ist.'],
      ['Die Kundenbeziehung und Ihre Glaubwürdigkeit als Projektleitung.', 'Ihre Zusammenarbeit mit Alex und die Stimmung im Team.'],
      ['Ein realistischer Plan, an den sich alle halten, damit der Bericht am Freitag fertig ist.', 'Verstehen, was bei Alex wirklich los ist, und die Beziehung erhalten.'],
    ],
  },
  'office-lease': {
    title: 'Der Büromietvertrag',
    you: 'die Person, der eine kleine Designagentur gehört und deren Büromietvertrag ausläuft',
    brief: 'Ihr Vermieter Chris will für Ihr Büro eine höhere Miete, wenn der Mietvertrag endet, und Sie haben angerufen, um darüber zu sprechen.',
    role: 'Eigentümer des Gebäudes',
    bg: [
      ['Sie führen eine Designagentur mit 8 Personen. Sie sind seit 4 Jahren in diesem Büro.', 'Ihr Mietvertrag endet in 3 Monaten. Sie zahlen 2.000 € im Monat.', 'Chris hat geschrieben, dass die Miete mit dem neuen Vertrag auf 2.400 € im Monat steigt.', 'Chris hat in den letzten zwei Tagen versucht, Sie anzurufen, und Sie haben nicht zurückgerufen.', 'Letzte Woche stand ein Umzugswagen vor dem Gebäude, und das Stockwerk über Ihnen steht seitdem leer.'],
      ['Chris, dem das Gebäude gehört und der auch die anderen Stockwerke vermietet.'],
      ['Ähnliche Büros in der Nähe kosten 2.100 € bis 2.250 € im Monat.', 'Ein Umzug würde Sie etwa 8.000 € kosten.', 'Ihre Agentur hat gute Rücklagen.', 'Ihre Agentur hat kleine Reparaturen im Büro immer selbst erledigt.', 'Sie haben jeden Monat pünktlich per Dauerauftrag gezahlt.'],
      ['Ihre monatlichen Kosten und ein Büro, das Ihr Team mag.', 'Ein gutes Verhältnis zu der Person, der Ihr Arbeitsplatz gehört.'],
      ['Eine faire Miete, die Sie sich leisten können, zu Bedingungen, die zu Ihrer Agentur passen.', 'Mit Chris auf gutem Fuß bleiben.'],
    ],
  },
  'website-extras': {
    title: 'Die Website-Extras',
    you: 'die Projektleitung in einer kleinen Webagentur, die eine Website für einen Kunden baut',
    brief: 'Ihre Ansprechperson beim Kunden, Robin, hat zwei Wochen vor dem Start drei Extras für eine Website zum Festpreis angefragt, und Sie treffen sich, um darüber zu sprechen.',
    role: 'Ansprechperson des Kunden für die Website',
    bg: [
      ['Sie sind Projektleitung in einer kleinen Webagentur und bauen eine Website für einen Kunden zum Festpreis von 12.000 €.', 'Der Start ist in zwei Wochen. Ihr Team hat vor dem Start etwa 10 Stunden Puffer.', 'Früher im Projekt haben Sie für Robin schon zwei kleine Extras kostenlos gemacht. Sie sind fertig, und die Zeit dafür ist schon verbraucht.', 'Der vereinbarte Umfang enthält einen Blogbereich (etwa 16 Stunden Arbeit, noch nicht begonnen).'],
      ['Robin, die Ansprechperson des Kunden für das Projekt.', 'Robin berichtet an den Inhaber des Unternehmens, der die Website freigeben muss.'],
      ['Robin hat drei Extras angefragt: ein Buchungsformular (etwa 16 Stunden), eine Newsletter-Anmeldung (etwa 4 Stunden) und eine zweite Sprache (etwa 30 Stunden, plus Übersetzungen vom Kunden).', 'Zusätzliche Arbeit wird normalerweise mit 80 € pro Stunde berechnet.', 'Ihre Agentur teilt größere Kundenwünsche oft in eine zweite Phase auf.', 'Abgesehen von diesem Puffer von 10 Stunden ist Ihr Team bis zum Start ausgebucht, hat aber im Monat danach freie Kapazität.'],
      ['Der Starttermin, die Zeit Ihres Teams und die Marge der Agentur.', 'Ein gutes Verhältnis zu einem Kunden, den Sie behalten möchten.'],
      ['Pünktlich starten, ohne Arbeit zu verschenken.', 'Robin und den Kunden zufrieden halten.'],
    ],
  },
  'pay-review': {
    title: 'Das Gehaltsgespräch',
    you: 'eine Person aus der Analyse, die ihre Führungskraft um eine Gehaltserhöhung bittet',
    brief: 'Sie haben Ihre Führungskraft Taylor um ein Gespräch über Ihr Gehalt gebeten.',
    role: 'Ihre Führungskraft',
    bg: [
      ['Sie sind seit drei Jahren Analyst in Ihrem Team. Ihr Gehalt beträgt 50.000 €; Ihre letzte Erhöhung war vor zwei Jahren.', 'Ihr Kollege Sam ist letzten Monat gegangen. Sams Arbeit wurde im Team verteilt, und Sie haben den größten Teil übernommen. Sams Stelle ist noch nicht neu besetzt.', 'Außerdem arbeiten Sie den neuen Junior im Team ein.'],
      ['Taylor, Ihre Führungskraft.'],
      ['Zwei Gehaltsstudien sehen ähnliche Stellen bei 54.000 € bis 58.000 €.', 'Ihre Ergebnisse: Sie haben das Kundenreporting aufgebaut, das dem Team etwa 6 Stunden pro Woche spart, und Sie haben zwei neue Kollegen eingearbeitet.', 'Sie haben kein anderes Jobangebot.', 'Ein Kollege aus einem anderen Team ist letztes Jahr zum Senior-Analysten aufgestiegen.', 'Als ein Kollege Taylor letztes Frühjahr um eine Gehaltserhöhung bat, kam die Antwort erst nach drei Monaten.'],
      ['Ihr Gehalt, die Basis für jede künftige Erhöhung.', 'Ihre Zusammenarbeit mit Ihrer Führungskraft.'],
      ['10 % mehr, also 55.000 €.', 'Ein klarer Plan, schriftlich.'],
    ],
  },
  'urgent-analysis': {
    title: 'Die dringende Analyse',
    you: 'eine Person aus der Analyse, die gerade von ihrer Führungskraft eine dringende Aufgabe bekommen hat',
    brief: 'Ihre Führungskraft Pat hat Ihnen gerade eine dringende Marktanalyse zusätzlich zu einem vollen Arbeitspensum gegeben, und Sie haben ein paar Minuten, um zu klären, wie es weitergeht.',
    role: 'Ihre Führungskraft',
    bg: [
      ['Sie sind Analyst. Ihre nächsten zwei Wochen (80 Stunden) sind voll verplant: der monatliche Kundenbericht (30 Stunden, fällig in zwei Wochen), eine interne Prozessprüfung (20 Stunden) und Routinearbeit (30 Stunden).', 'Pat hat Ihnen gerade eine dringende Marktanalyse für die Geschäftsführung gegeben, fällig am Freitag nächster Woche. Sie schätzen sie auf etwa 40 Stunden.'],
      ['Pat, Ihre Führungskraft. Pat hat das Team vor zwei Monaten übernommen.', 'Pats Zeitfenster in Vorstandssitzungen beträgt meist nicht mehr als 15 Minuten.'],
      ['Ihre zwei Wochen sind schon vor dieser neuen Aufgabe voll.', 'Die Prozessprüfung war ein Lieblingsprojekt Ihrer früheren Führungskraft, die das Unternehmen vor zwei Monaten plötzlich verlassen hat.'],
      ['Die Analyse für die Geschäftsführung, der Kundenbericht und Ihre eigene Arbeitslast.', 'Ihre Zusammenarbeit mit einer neuen Führungskraft.'],
      ['Ein Plan, den Sie wirklich schaffen, ohne jeden Abend zu arbeiten.', 'Pat helfen, bei der Geschäftsführung gut dazustehen.'],
    ],
  },
}

// The scenario as shown on screen. With German on, the visible text is German; everything else is the
// English scenario, unchanged. key keeps the English heading so the briefing cards keep their icons.
export function scenarioView(sc, de) {
  const d = de && sc && SCENARIOS_DE[baseScenarioId(sc.id)]
  if (!d) return sc
  return {
    ...sc,
    title: d.title,
    you: d.you,
    brief: d.brief,
    level: sc.level,
    levelName: LEVEL_DE[sc.level] || sc.level,
    counterpart: { ...sc.counterpart, role: d.role },
    background: (sc.background || []).map((b, i) => ({ ...b, key: b.h, h: HEAD_DE[b.h] || b.h, items: d.bg[i] || b.items })),
  }
}
export const hasGermanView = (id) => !!SCENARIOS_DE[baseScenarioId(id)]
export const SCENARIO_IDS_DE = Object.keys(SCENARIOS_DE)

// "Suggested route" in German (PR 169 routes, 2 January 2027). Same five phases and the same steps as routes.js,
// display only. Only the Level 1 role-plays that have a German page are covered; the rest stay English.
export const PHASES_DE = ['Eröffnen', 'Interessen erkunden', 'Tiefer nachfragen', 'Optionen entwickeln und tauschen', 'Abschließen']
export const ROUTE_NOTE_DE = 'Ein Leitfaden, kein Drehbuch. Nutzen Sie Ihre eigenen Worte und passen Sie sich an, wenn das Gespräch eine andere Richtung nimmt. Ein Schritt zählt erst, wenn er wirkt.'
const routeDe = (start, open, name) => ({
  start,
  steps: [
    { t: PHASES_DE[0], d: open },
    { t: PHASES_DE[1], d: `Stellen Sie offene Fragen dazu, was ${name} wichtig ist, und lassen Sie ${name} ausreden.` },
    { t: PHASES_DE[2], d: 'Greifen Sie auf, was nebenbei gesagt wird. Spiegeln Sie es oder fragen Sie nach.' },
    { t: PHASES_DE[3], d: 'Bieten Sie Optionen an, die die Bedürfnisse beider Seiten erfüllen. Tauschen Sie, statt etwas zu verschenken.' },
    { t: PHASES_DE[4], d: 'Vereinbaren Sie, wer was bis wann tut. Sprechen Sie es selbst aus und holen Sie sich ein klares Ja.' },
  ],
})
export const ROUTES_DE = {
  'late-report': routeDe('Alex ist wütend, bevor Sie ein Wort gesagt haben.', 'Lassen Sie ihn Dampf ablassen. Erkennen Sie seine Gefühle an, bevor Sie die Frist ansprechen.', 'Alex'),
  'office-lease': routeDe('Chris ist verärgert über Ihre verpassten Anrufe und will heute eine Antwort.', 'Übernehmen Sie in einem Satz Verantwortung für die verpassten Anrufe. Lassen Sie sich von „heute“ nicht zu einer Zahl drängen.', 'Chris'),
  'website-extras': routeDe('Robin ist charmant und nennt die Extras „winzig“.', 'Seien Sie herzlich, aber sagen Sie nicht vorschnell Ja, bevor Sie wissen, was die Extras kosten.', 'Robin'),
  'pay-review': routeDe('Sie haben um dieses Gespräch gebeten, und Taylor weicht schwierigen Themen aus.', 'Sagen Sie, warum Sie hier sind, gestützt auf Ihre Ergebnisse. Führen Sie das Gespräch freundlich zurück, wenn es abschweift.', 'Taylor'),
  'urgent-analysis': routeDe('Pat hat es eilig und lädt eine große Anfrage bei Ihnen ab.', 'Zeigen Sie, dass Sie helfen wollen. Beginnen Sie nicht mit „Ich kann nicht“, und bleiben Sie ruhig, wenn Pat Sie unterbricht.', 'Pat'),
}
export const routeForView = (id, de) => (de && ROUTES_DE[id]) || null
