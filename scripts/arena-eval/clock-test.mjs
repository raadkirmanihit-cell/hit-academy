// Free test of the 20-minute role-play clock (src/coach/clock.js).
import { talkMs, timeUp, pastLimit, TALK_MS, IDLE_CAP_MS } from '../../src/coach/clock.js'
let pass = 0, fail = 0
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m) } }
const m = 60000
const t = (role, at) => ({ role, content: 'x', at })
ok(talkMs([{ role: 'assistant', content: 'hi' }]) === 0, 'no reply yet = 0')
ok(talkMs([{ role: 'assistant', content: 'hi' }, t('user', 0), t('assistant', 10000)]) === 10000, 'counts from the first reply')
ok(talkMs([t('user', 0), t('assistant', 10000), t('user', 10000 + 3 * 24 * 60 * m)]) === 10000 + IDLE_CAP_MS, 'a long break counts as 2 minutes')
ok(talkMs([t('user', 0)], 30000) === 30000, 'open gap counts while running')
ok(talkMs([t('user', 0)], 10 * m) === IDLE_CAP_MS, 'open gap capped')
const steady = []; for (let i = 0; i <= 40; i++) steady.push(t(i % 2 ? 'assistant' : 'user', i * 30000))
ok(talkMs(steady) === 20 * m && timeUp(steady) && !pastLimit(steady), '40 lines 30 s apart = 20 min, up but within grace')
ok(pastLimit(steady, 20 * m + 31000), 'past the grace the server refuses')
ok(talkMs([{ role: 'user', content: 'old' }, t('assistant', 5)]) === 0, 'old role-plays without times: no clock')
ok(TALK_MS === 20 * m, '20 minutes')
console.log(`${pass} pass, ${fail} fail`)
process.exit(fail ? 1 : 0)
