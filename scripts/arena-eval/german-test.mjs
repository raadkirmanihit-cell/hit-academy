// Free checks for the German Arena trial (31 December 2026). No AI calls. Run: node scripts/arena-eval/german-test.mjs
import assert from 'node:assert/strict'
import { allScenarios, scenarioById } from '../../src/coach/scenarios.js'
import { OPENINGS_DE, openingFor, langOfTurns, formOfTurns, cleanLang, cleanForm, germanCharacter, GERMAN_MARKER } from '../../src/coach/arenaLang.js'
import { countHedges, FILLERS } from '../../src/activities/speechMetrics.js'
import { promptFor, settingFor, keywordsFor } from '../../api/_transcribe.js'

let n = 0
const ok = (c, m) => { assert.ok(c, m); n++ }

// Every role-play (and every style variant) opens in German.
for (const s of allScenarios()) {
  const ids = [s.id, ...Object.keys(s.styles || {}).map((k) => `${s.id}@${k}`)]
  for (const id of ids) {
    const sc = scenarioById(id)
    ok(OPENINGS_DE[id]?.sie && OPENINGS_DE[id]?.du, `German opening (Sie and du) missing for ${id}`)
    ok(openingFor(sc, 'de') === OPENINGS_DE[id].sie && openingFor(sc, 'de', 'du') === OPENINGS_DE[id].du, `openingFor de ${id}`)
    ok(openingFor(sc, 'en', 'du') === sc.opening, `openingFor en ${id}`)
    // Figures in the English opening are kept in the German ones (format aside).
    const nums = (t) => (String(t).match(/\d[\d,.]*/g) || []).map((x) => x.replace(/[,.]/g, ''))
    for (const f of ['sie', 'du']) {
      const t = OPENINGS_DE[id][f]
      ok(JSON.stringify(nums(sc.opening)) === JSON.stringify(nums(t)), `same figures in ${id} (${f})`)
      ok(!/[—–]/.test(t), `no dashes in ${id} (${f})`)
    }
    // The du version never says Sie/Ihnen/Ihr to the learner, and the Sie version never du/dich/dir/dein.
    ok(!/\b(Sie|Ihnen|Ihre?[mnrs]?)\b/.test(OPENINGS_DE[id].du.replace(/\b(setzt sich|nehmen Sie)\b/g, '')), `du version of ${id} has a Sie form`)
    ok(!/\b(du|dich|dir|dein\w*|euch|eure?\w*)\b/i.test(OPENINGS_DE[id].sie), `Sie version of ${id} has a du form`)
  }
}
// Unknown role-plays fall back to English; anything but 'de' is English.
ok(openingFor({ id: 'nope', opening: 'Hi' }, 'de') === 'Hi', 'fallback')
ok(cleanLang('fr') === 'en' && cleanLang('de') === 'de' && cleanLang() === 'en', 'cleanLang')
ok(langOfTurns([{ role: 'meta' }, { role: 'assistant', content: 'x', lang: 'de' }]) === 'de', 'langOfTurns de')
ok(langOfTurns([{ role: 'assistant', content: 'x' }]) === 'en' && langOfTurns(null) === 'en', 'langOfTurns en')
ok(/Hochdeutsch/.test(germanCharacter('sie')) && /British English/.test(GERMAN_MARKER), 'instructions')
ok(/chose "du"/.test(germanCharacter('du')) && /chose "Sie"/.test(germanCharacter()) && /chose "Sie"/.test(germanCharacter('x')), 'form in instructions')
ok(cleanForm('du') === 'du' && cleanForm('DU') === 'sie' && cleanForm() === 'sie', 'cleanForm')
ok(formOfTurns([{ role: 'assistant', content: 'x', lang: 'de', form: 'du' }]) === 'du' && formOfTurns([{ role: 'assistant' }]) === 'sie', 'formOfTurns')

// German fillers are counted as fillers; English counting is unchanged.
const fillers = (t) => countHedges(t).filter((h) => FILLERS.includes(h.word)).reduce((a, h) => a + h.n, 0)
ok(fillers('Ähm, also, äh, ich hatte, öh, gedacht, hm, 1.200 €.') === 4, 'German fillers')
ok(fillers('Um, so, hmm... I was, er, thinking, uh, Thursday.') === 4, 'English fillers unchanged')
ok(countHedges('Vielleicht könnten wir eigentlich ein bisschen runtergehen.').length === 3, 'German softeners')

// Speech-to-text instructions switch to German; English stays as it was.
ok(/Deutsch/.test(promptFor('Chris said: 1.320 €', true, 'de')) && /British English/.test(promptFor('x', true)), 'promptFor')
ok(/Deutsch/.test(settingFor(true, 'de')) && /British English/.test(settingFor(true)), 'settingFor')
ok(keywordsFor('', true, 'de').includes('ähm') && keywordsFor('', true).includes('erm'), 'keywords')

// German page text (Raad 31 Dec: the Deutsch switch turns the Arena page and briefings German).
{
  const { scenarioView, SCENARIO_IDS_DE } = await import('../../src/coach/arenaDe.js')
  const { allScenarios, scenarioById } = await import('../../src/coach/scenarios.js')
  const figs = (t) => (String(t).match(/\d[\d.,]*/g) || []).map((x) => x.replace(/[.,]$/, '').replace(/[.,](?=\d{3}\b)/g, '').replace(',', '.')).sort().join(' ')
  for (const sc of allScenarios()) {
    ok(SCENARIO_IDS_DE.includes(sc.id), `${sc.id}: German page text exists`)
    const v = scenarioView(sc, true)
    ok(v.title !== sc.title && v.brief !== sc.brief && v.counterpart.role !== sc.counterpart.role, `${sc.id}: title, brief and role are German`)
    ok(v.background.length === sc.background.length, `${sc.id}: same briefing cards`)
    sc.background.forEach((b, i) => {
      ok(v.background[i].items.length === b.items.length, `${sc.id}: card ${b.h} has the same number of points`)
      ok(v.background[i].key === b.h, `${sc.id}: card ${b.h} keeps its icon`)
      b.items.forEach((t, j) => ok(figs(t) === figs(v.background[i].items[j]), `${sc.id}: ${b.h} point ${j + 1} has the same figures (${figs(t)} vs ${figs(v.background[i].items[j])})`))
    })
    ok(figs(sc.brief) === figs(v.brief), `${sc.id}: brief has the same figures`)
    const all = [v.title, v.you, v.brief, v.counterpart.role, ...v.background.flatMap((b) => [b.h, ...b.items])].join(' ')
    ok(!/[\u2013\u2014]/.test(all), `${sc.id}: no dashes in German page text`)
    ok(!/\b(du|dich|dir|dein\w*)\b/i.test(all), `${sc.id}: page text uses Sie`)
    // Display only: the English scenario the AI uses is untouched.
    ok(scenarioById(sc.id).title === sc.title && scenarioView(sc, false) === sc, `${sc.id}: English scenario untouched`)
  }
  ok(scenarioView(scenarioById('fleet@reactive'), true).title === scenarioView(scenarioById('fleet'), true).title, 'style variants get the German text too')
}

// Suggested route in German (PR 169): same phases and steps as English, Sie, no dashes, German only where it exists.
{
  const { ROUTES } = await import('../../src/coach/routes.js')
  const { ROUTES_DE, routeForView, PHASES_DE } = await import('../../src/coach/arenaDe.js')
  const { hintPrompt } = await import('../../api/_hint.js')
  for (const [id, r] of Object.entries(ROUTES_DE)) {
    ok(ROUTES[id] && ROUTES[id].steps.length === r.steps.length && r.steps.length === PHASES_DE.length, `${id}: German route has the same steps`)
    const all = [r.start, ...r.steps.flatMap((x) => [x.t, x.d])].join(' ')
    ok(!/[\u2013\u2014]/.test(all) && !/\b(du|dich|dir|dein\w*)\b/i.test(all), `${id}: German route uses Sie, no dashes`)
  }
  ok(routeForView('late-report', false) === null && routeForView('job-offer', true) === null, 'German route only when German is on and exists')
  const sc = scenarioById('late-report')
  ok(!/German trial/.test(hintPrompt(sc, [{ role: 'assistant', content: 'x' }])), 'English hint prompt unchanged')
  ok(/in German and address the learner as "du"/.test(hintPrompt(sc, [{ role: 'assistant', content: 'x', lang: 'de', form: 'du' }])), 'German hint in the chosen form')
}

console.log(`${n} German trial checks passed`)
