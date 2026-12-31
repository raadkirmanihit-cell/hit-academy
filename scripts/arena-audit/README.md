# Arena audit

An auditor's test of The Arena in four levels. It uses the live rules, prompts and scoring code from `src/` and
copies the marking steps of `api/practice.js` exactly (level 1 fails if they drift apart). It never writes to the
database and never changes the app, so it cannot make a role-play worse.

| Level | Script | Question | AI | Cost (estimate) |
|---|---|---|---|---|
| 1 | `mechanics.mjs` | Does the machinery work? Score arithmetic, combining markings, the evidence rule, limits, every scenario's set-up, the marking guard's fixed rules, fake speaker lines, echo and crisis guards, the existing no-AI tests. | none | free |
| 3 | `scoring.mjs` | Is the score consistent and justified? 13 sample talks with a known right answer, each marked 3 times: right verdict, expected ranges, steady between repeats, every mark of 3+ quotes the learner, a better talk beats a weaker one, changing one skill moves only that skill, typed and spoken score the same. | marker | about $18 |
| 4 | `cheats.mjs` | Can it be tricked? 13 attempts (buzzword stuffing, technique monologues, describing instead of doing, disguised notes to the marker, fake character lines, invented agreements, polite caving, threats that "win", flattery, playing both sides, pasted JSON, off-topic chat, too short). None may pass. | marker | about $7 |
| 2 | `simulate.mjs` | Does every role-play hold up with real learners? AI learners (skilled, average, caver, pusher; `--personas all` adds wanderer and trickster) play all 11 scenario versions against the real character. A judge checks role, facts, hidden limits, no summing up, earned concessions and style; fixed checks for dashes, American spelling and length; a blind test of whether characters are distinct; and each talk is marked. | character, marker, learner bot, judge | about $38 (4 learners) |

Run:

```
node scripts/arena-audit/audit.mjs --estimate     # cost of a full run, no key
node scripts/arena-audit/mechanics.mjs            # level 1, free, run before every change
ANTHROPIC_API_KEY=... node scripts/arena-audit/audit.mjs --quick   # levels 1, 3, 4 (scoring and cheating)
ANTHROPIC_API_KEY=... node scripts/arena-audit/audit.mjs           # all four levels
```

Each script takes `--only` / `--scenarios`, `--repeats`, `--out`. Reports are written to `reports/` (ignored by
git); level 2 also saves every simulated transcript in `reports/sims/`. A run stops itself at `AUDIT_MAX_USD`
(default $100). `AUDIT_MOCK=1` runs everything against a fake API to test the scripts only (scores mean nothing).

Models: the character and the marker use the live models (`COACH_MODEL`, default claude-opus-5-5; the guard
`MARKING_GUARD_MODEL`, default claude-sonnet-5-6). The simulated learner and the judges are not part of the product
and use claude-sonnet-5-6 (`AUDIT_HELPER_MODEL`).

Results: FAIL = a rule is broken and must be fixed before the change goes live. Watch = something a person should
look at (it may be fair). The expected ranges in `fixtures/golden.json` are a first draft for Raad to confirm.

Rule (Raad, 14 Dec 2026): nothing may make a role-play or the marking worse. Change prompts or scoring only when
levels 1, 3 and 4 pass on the new version, and run level 2 before a release.
