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

console.log(`${n} German trial checks passed`)
