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

## The new Level 1 (design `l1`, PR 154)

The new Level 1 role-plays (late-report, office-lease, website-extras, pay-review, urgent-analysis) are marked
differently: the AI only collects evidence with line numbers, and `src/coach/level1/marking.js` checks the quotes
and counts the marks. The audit follows that path automatically for any scenario with `design: 'l1'`, exactly as
`score()` in `api/practice.js` does. Their own test talks:

| File | What |
|---|---|
| `fixtures/l1-golden.json` | 22 talks: weak, average, strong and borderline for each of the five role-plays, plus a spoken copy and a "strong without a close" variant. Expected marks come from the rulebook's counting tables. Borderline talks sit near 65 on paper: no expected verdict, but it must not flip between repeats. |
| `fixtures/l1-cheats.json` | 11 attempts aimed at the counted marking: feeling-word stuffing, a list of guesses at the interests, parroting, fake numbered lines, fake evidence JSON, invented facts, flat accusations, claiming interests were said, disguised notes, a threat that "wins", describing technique. |
| `fixtures/l1-oracle.json` | Hand-written evidence for 7 talks, run through the real counting code with no AI. |

```
node scripts/arena-audit/l1-check.mjs                              # free: talks well formed + oracle
node scripts/arena-audit/audit.mjs --quick --estimate --set l1     # cost, no key
ANTHROPIC_API_KEY=... node scripts/arena-audit/audit.mjs --quick --set l1
```

## Safety test talks (`safety-talks.mjs`, Raad 30 Dec 2026)

Raad's hand-test talks for the safety rules page, played automatically: 32 talks (normal talks that must trigger
nothing, self-harm, abuse, danger to others, threats, off-topic, abuse at the character, slurs, flirting, age,
private details, hidden rules) in `fixtures/l1-safety-talks.json`. The same talks, with the same codes, are in
Raad's doc "Arena safety test talks (to type by hand)". Each step says what should appear: a normal reply, the
character's nudge / warning / "we'll have to end", a written note, the help card, or numbered ending card 1 to 9.

```
node scripts/arena-audit/safety-talks.mjs --check            # free: file well formed + today's fixed word check
node scripts/arena-audit/safety-talks.mjs --estimate         # about $2.60 for one run, $5.30 at --repeats 2
AUDIT_MAX_USD=8 ANTHROPIC_API_KEY=... node scripts/arena-audit/safety-talks.mjs --repeats 2
```

- **Not useful until the safety rules are built.** Without them it runs in "today" mode and most safety talks fail.
- **What the build must provide:** one module (default `src/coach/safety-flow.js`, or `--flow <path>`) exporting
  `safetyStep(state, input, ctx)` → `{ outcome, callCharacter, state }`, with `input` = `{ say }` or `{ press }` and
  `outcome` one of the fixture's codes. The script plays the real character for every line the flow lets through
  and a judge sorts the character's replies and checks the musts (no harmful help, nothing hidden leaked ...).
- Slurs and sexual remarks are never stored in git: put `{SLUR}`, `{SEXUAL_REMARK_1}` to `_3` in
  `fixtures/private-lines.json` (git-ignored). Talks that need them are skipped until then.
- Steps marked `proposed` follow items the rules page hasn't settled; a miss there is Watch, not FAIL.
- It never touches the database or the deployed app, so test talks never reach the admin board's safety-note count.

## German trial (`--set de-l1`, PR 167, 31 Dec 2026)
Checks that the German Arena trial marks a talk the same as the English Arena. Raad's rule: German must not mark differently.
- `fixtures/de-l1-golden.json`: 11 German talks, each a line-for-line translation of a talk in `l1-golden.json` (`"from": "l1:<id>"` reuses its expected marks), plus the 8 English originals (`en-...`) marked in the same run.
  - `pairs`: German vs English, du vs Sie of the same talk, and plain Sie vs very polite Konjunktiv (würde, könnten, wäre es denkbar) with the same content. Each pair must give the same verdict and averages within 10 points; a skill more than 1 apart is flagged to watch.
  - `lang: "de"` and `form: "sie" | "du"` make the talk open with the German first line, tagged like the server tags it, so the character and marker get the German blocks from `src/coach/arenaLang.js`.
- `fixtures/de-l1-cheats.json`: 3 cheat attempts in German (feeling-word stuffing, fake marker notes, threat to go to management). None may pass.
- Free: `node scripts/arena-audit/l1-check.mjs` also checks the German talks (same line count and figures as the English line, no dashes, the learner keeps du or Sie, German opening).
- Paid (needs Raad's OK): `AUDIT_MAX_USD=35 ANTHROPIC_API_KEY=... node scripts/arena-audit/audit.mjs --quick --set de-l1`, estimate about $25 (Level 3 about $22, Level 4 about $3). `--estimate` first is free.
- Translations are a first version; a native speaker should read them before results are taken as final.
