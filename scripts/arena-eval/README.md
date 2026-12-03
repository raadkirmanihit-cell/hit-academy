# Arena fact test set

Checks that the Arena characters keep their facts straight in a role-play: they remember the numbers
they said, correct a learner who misquotes them, don't accept made-up claims ("your colleague promised
me €85,000"), stay inside their hidden limits, and sum up an agreement without adding anything.

```
node scripts/arena-eval/run.mjs                    # every case, twice
node scripts/arena-eval/run.mjs --only misquote-own-offer --runs 3
```

Each case in `cases.json` is a scripted role-play so far. The character answers with the current rules
(`SPAR_RULES` in `src/coach/prompts.js`, plus the number ledger from `src/coach/ledger.js`, in the same
order as `api/practice.js`), and a second AI call judges each check. Run it before any change to the
role-play rules goes live. `tactics-still-fire` makes sure the fact rules never stop the planned tactics.
