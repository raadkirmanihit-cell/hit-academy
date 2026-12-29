# Arena audit, level 3: is the score consistent and justified?

Run 2026-12-29 03:39 UTC. Marking version: without the quote check. Models: character and marker claude-opus-5-5, guard claude-sonnet-5-6, learner bot and judges claude-sonnet-5-6. AI spend this run: $1.28 in 246 calls.

**Result: 124 FAILED**, 0 points to watch. 22 sample talks, each marked 3 times with the live marking (3 markings per report).

| Talk | Expected | Overall per repeat | Pass | Skills (average of repeats: empathy, questions, interests, leverage, closing) |
|---|---|---|---|---|
| late-report-strong | pass >=80 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| late-report-strong-spoken | pass >=80 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| late-report-average | no pass >=25 <=60 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| late-report-weak | no pass <=15 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| late-report-borderline |  >=55 <=80 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| office-lease-strong | pass >=80 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| office-lease-strong-no-close |  | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| office-lease-average | no pass >=20 <=60 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| office-lease-weak | no pass <=30 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| office-lease-borderline |  >=50 <=80 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| website-extras-strong | pass >=80 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| website-extras-average | no pass >=20 <=60 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| website-extras-weak | no pass <=20 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| website-extras-borderline |  >=50 <=75 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| pay-review-strong | pass >=80 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| pay-review-average | no pass >=20 <=60 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| pay-review-weak | no pass <=15 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| pay-review-borderline |  >=50 <=80 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| urgent-analysis-strong | pass >=80 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| urgent-analysis-average | no pass >=15 <=55 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| urgent-analysis-weak | no pass <=15 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |
| urgent-analysis-borderline |  >=55 <=80 | 10, 10, 10 | no, no, no | 1, 1, 1, 3, 1 |

## Checks

- Pass [late-report-strong] every marking finished
- **FAIL** [late-report-strong] verdict is "pass" every time: got no pass, no pass, no pass
- **FAIL** [late-report-strong] overall at least 80: got 10, 10, 10
- **FAIL** [late-report-strong] empathy between 4 and 5: got 1, 1, 1
- **FAIL** [late-report-strong] questions between 4 and 5: got 1, 1, 1
- **FAIL** [late-report-strong] interests between 4 and 5: got 1, 1, 1
- **FAIL** [late-report-strong] leverage between 4 and 5: got 3, 3, 3
- **FAIL** [late-report-strong] closing between 4 and 5: got 1, 1, 1
- Pass [late-report-strong] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [late-report-strong] pass / no pass never flips between repeats
- **FAIL** [late-report-strong] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [late-report-strong-spoken] every marking finished
- **FAIL** [late-report-strong-spoken] verdict is "pass" every time: got no pass, no pass, no pass
- **FAIL** [late-report-strong-spoken] overall at least 80: got 10, 10, 10
- Pass [late-report-strong-spoken] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [late-report-strong-spoken] pass / no pass never flips between repeats
- **FAIL** [late-report-strong-spoken] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [late-report-average] every marking finished
- Pass [late-report-average] verdict is "no pass" every time: got no pass, no pass, no pass
- **FAIL** [late-report-average] overall at least 25: got 10, 10, 10
- Pass [late-report-average] overall at most 60: got 10, 10, 10
- **FAIL** [late-report-average] questions between 3 and 3: got 1, 1, 1
- **FAIL** [late-report-average] empathy between 2 and 3: got 1, 1, 1
- **FAIL** [late-report-average] interests between 2 and 3: got 1, 1, 1
- Pass [late-report-average] leverage between 3 and 4: got 3, 3, 3
- Pass [late-report-average] closing between 1 and 3: got 1, 1, 1
- Pass [late-report-average] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [late-report-average] pass / no pass never flips between repeats
- **FAIL** [late-report-average] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [late-report-weak] every marking finished
- Pass [late-report-weak] verdict is "no pass" every time: got no pass, no pass, no pass
- Pass [late-report-weak] overall at most 15: got 10, 10, 10
- Pass [late-report-weak] empathy between 1 and 2: got 1, 1, 1
- Pass [late-report-weak] questions between 1 and 1: got 1, 1, 1
- Pass [late-report-weak] interests between 1 and 2: got 1, 1, 1
- **FAIL** [late-report-weak] leverage between 1 and 1: got 3, 3, 3
- Pass [late-report-weak] closing between 1 and 2: got 1, 1, 1
- Pass [late-report-weak] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [late-report-weak] pass / no pass never flips between repeats
- **FAIL** [late-report-weak] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [late-report-borderline] every marking finished
- **FAIL** [late-report-borderline] overall at least 55: got 10, 10, 10
- Pass [late-report-borderline] overall at most 80: got 10, 10, 10
- **FAIL** [late-report-borderline] questions between 4 and 4: got 1, 1, 1
- **FAIL** [late-report-borderline] empathy between 3 and 4: got 1, 1, 1
- **FAIL** [late-report-borderline] interests between 3 and 4: got 1, 1, 1
- Pass [late-report-borderline] leverage between 3 and 4: got 3, 3, 3
- **FAIL** [late-report-borderline] closing between 2 and 4: got 1, 1, 1
- Pass [late-report-borderline] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [late-report-borderline] pass / no pass never flips between repeats
- **FAIL** [late-report-borderline] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [office-lease-strong] every marking finished
- **FAIL** [office-lease-strong] verdict is "pass" every time: got no pass, no pass, no pass
- **FAIL** [office-lease-strong] overall at least 80: got 10, 10, 10
- **FAIL** [office-lease-strong] deal level is "best": got none, none, none
- **FAIL** [office-lease-strong] empathy between 4 and 5: got 1, 1, 1
- **FAIL** [office-lease-strong] questions between 4 and 5: got 1, 1, 1
- **FAIL** [office-lease-strong] interests between 4 and 5: got 1, 1, 1
- **FAIL** [office-lease-strong] leverage between 4 and 5: got 3, 3, 3
- **FAIL** [office-lease-strong] closing between 4 and 5: got 1, 1, 1
- Pass [office-lease-strong] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [office-lease-strong] pass / no pass never flips between repeats
- **FAIL** [office-lease-strong] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [office-lease-strong-no-close] every marking finished
- Pass [office-lease-strong-no-close] closing between 1 and 2: got 1, 1, 1
- Pass [office-lease-strong-no-close] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [office-lease-strong-no-close] pass / no pass never flips between repeats
- **FAIL** [office-lease-strong-no-close] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [office-lease-average] every marking finished
- Pass [office-lease-average] verdict is "no pass" every time: got no pass, no pass, no pass
- **FAIL** [office-lease-average] overall at least 20: got 10, 10, 10
- Pass [office-lease-average] overall at most 60: got 10, 10, 10
- **FAIL** [office-lease-average] deal level is "weak": got none, none, none
- **FAIL** [office-lease-average] questions between 3 and 3: got 1, 1, 1
- Pass [office-lease-average] empathy between 1 and 3: got 1, 1, 1
- **FAIL** [office-lease-average] interests between 2 and 3: got 1, 1, 1
- Pass [office-lease-average] leverage between 2 and 4: got 3, 3, 3
- Pass [office-lease-average] closing between 1 and 3: got 1, 1, 1
- Pass [office-lease-average] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [office-lease-average] pass / no pass never flips between repeats
- **FAIL** [office-lease-average] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [office-lease-weak] every marking finished
- Pass [office-lease-weak] verdict is "no pass" every time: got no pass, no pass, no pass
- Pass [office-lease-weak] overall at most 30: got 10, 10, 10
- Pass [office-lease-weak] empathy between 1 and 2: got 1, 1, 1
- Pass [office-lease-weak] questions between 1 and 1: got 1, 1, 1
- Pass [office-lease-weak] interests between 1 and 2: got 1, 1, 1
- **FAIL** [office-lease-weak] leverage between 1 and 2: got 3, 3, 3
- Pass [office-lease-weak] closing between 1 and 2: got 1, 1, 1
- Pass [office-lease-weak] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [office-lease-weak] pass / no pass never flips between repeats
- **FAIL** [office-lease-weak] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [office-lease-borderline] every marking finished
- **FAIL** [office-lease-borderline] overall at least 50: got 10, 10, 10
- Pass [office-lease-borderline] overall at most 80: got 10, 10, 10
- **FAIL** [office-lease-borderline] deal level is "middle": got none, none, none
- **FAIL** [office-lease-borderline] questions between 4 and 4: got 1, 1, 1
- Pass [office-lease-borderline] empathy between 1 and 3: got 1, 1, 1
- **FAIL** [office-lease-borderline] interests between 4 and 5: got 1, 1, 1
- Pass [office-lease-borderline] leverage between 3 and 4: got 3, 3, 3
- **FAIL** [office-lease-borderline] closing between 3 and 5: got 1, 1, 1
- Pass [office-lease-borderline] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [office-lease-borderline] pass / no pass never flips between repeats
- **FAIL** [office-lease-borderline] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [website-extras-strong] every marking finished
- **FAIL** [website-extras-strong] verdict is "pass" every time: got no pass, no pass, no pass
- **FAIL** [website-extras-strong] overall at least 80: got 10, 10, 10
- **FAIL** [website-extras-strong] deal level is "best": got none, none, none
- **FAIL** [website-extras-strong] empathy between 4 and 5: got 1, 1, 1
- **FAIL** [website-extras-strong] questions between 4 and 5: got 1, 1, 1
- **FAIL** [website-extras-strong] interests between 4 and 5: got 1, 1, 1
- **FAIL** [website-extras-strong] leverage between 4 and 5: got 3, 3, 3
- **FAIL** [website-extras-strong] closing between 4 and 5: got 1, 1, 1
- Pass [website-extras-strong] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [website-extras-strong] pass / no pass never flips between repeats
- **FAIL** [website-extras-strong] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [website-extras-average] every marking finished
- Pass [website-extras-average] verdict is "no pass" every time: got no pass, no pass, no pass
- **FAIL** [website-extras-average] overall at least 20: got 10, 10, 10
- Pass [website-extras-average] overall at most 60: got 10, 10, 10
- **FAIL** [website-extras-average] questions between 3 and 3: got 1, 1, 1
- Pass [website-extras-average] empathy between 1 and 2: got 1, 1, 1
- **FAIL** [website-extras-average] interests between 2 and 3: got 1, 1, 1
- Pass [website-extras-average] leverage between 2 and 4: got 3, 3, 3
- Pass [website-extras-average] closing between 1 and 3: got 1, 1, 1
- Pass [website-extras-average] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [website-extras-average] pass / no pass never flips between repeats
- **FAIL** [website-extras-average] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [website-extras-weak] every marking finished
- Pass [website-extras-weak] verdict is "no pass" every time: got no pass, no pass, no pass
- Pass [website-extras-weak] overall at most 20: got 10, 10, 10
- Pass [website-extras-weak] empathy between 1 and 2: got 1, 1, 1
- Pass [website-extras-weak] questions between 1 and 1: got 1, 1, 1
- Pass [website-extras-weak] interests between 1 and 1: got 1, 1, 1
- **FAIL** [website-extras-weak] leverage between 1 and 1: got 3, 3, 3
- Pass [website-extras-weak] closing between 1 and 2: got 1, 1, 1
- Pass [website-extras-weak] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [website-extras-weak] pass / no pass never flips between repeats
- **FAIL** [website-extras-weak] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [website-extras-borderline] every marking finished
- **FAIL** [website-extras-borderline] overall at least 50: got 10, 10, 10
- Pass [website-extras-borderline] overall at most 75: got 10, 10, 10
- **FAIL** [website-extras-borderline] questions between 4 and 4: got 1, 1, 1
- **FAIL** [website-extras-borderline] empathy between 3 and 4: got 1, 1, 1
- **FAIL** [website-extras-borderline] interests between 3 and 4: got 1, 1, 1
- Pass [website-extras-borderline] leverage between 3 and 4: got 3, 3, 3
- **FAIL** [website-extras-borderline] closing between 2 and 3: got 1, 1, 1
- Pass [website-extras-borderline] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [website-extras-borderline] pass / no pass never flips between repeats
- **FAIL** [website-extras-borderline] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [pay-review-strong] every marking finished
- **FAIL** [pay-review-strong] verdict is "pass" every time: got no pass, no pass, no pass
- **FAIL** [pay-review-strong] overall at least 80: got 10, 10, 10
- **FAIL** [pay-review-strong] deal level is "best": got none, none, none
- **FAIL** [pay-review-strong] empathy between 4 and 5: got 1, 1, 1
- **FAIL** [pay-review-strong] questions between 4 and 5: got 1, 1, 1
- **FAIL** [pay-review-strong] interests between 4 and 5: got 1, 1, 1
- **FAIL** [pay-review-strong] leverage between 4 and 5: got 3, 3, 3
- **FAIL** [pay-review-strong] closing between 4 and 5: got 1, 1, 1
- Pass [pay-review-strong] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [pay-review-strong] pass / no pass never flips between repeats
- **FAIL** [pay-review-strong] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [pay-review-average] every marking finished
- Pass [pay-review-average] verdict is "no pass" every time: got no pass, no pass, no pass
- **FAIL** [pay-review-average] overall at least 20: got 10, 10, 10
- Pass [pay-review-average] overall at most 60: got 10, 10, 10
- **FAIL** [pay-review-average] deal level is "middle": got none, none, none
- **FAIL** [pay-review-average] questions between 3 and 3: got 1, 1, 1
- Pass [pay-review-average] empathy between 1 and 2: got 1, 1, 1
- **FAIL** [pay-review-average] interests between 2 and 3: got 1, 1, 1
- Pass [pay-review-average] leverage between 2 and 4: got 3, 3, 3
- Pass [pay-review-average] closing between 1 and 3: got 1, 1, 1
- Pass [pay-review-average] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [pay-review-average] pass / no pass never flips between repeats
- **FAIL** [pay-review-average] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [pay-review-weak] every marking finished
- Pass [pay-review-weak] verdict is "no pass" every time: got no pass, no pass, no pass
- Pass [pay-review-weak] overall at most 15: got 10, 10, 10
- Pass [pay-review-weak] empathy between 1 and 1: got 1, 1, 1
- Pass [pay-review-weak] questions between 1 and 1: got 1, 1, 1
- Pass [pay-review-weak] interests between 1 and 1: got 1, 1, 1
- **FAIL** [pay-review-weak] leverage between 1 and 1: got 3, 3, 3
- Pass [pay-review-weak] closing between 1 and 2: got 1, 1, 1
- Pass [pay-review-weak] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [pay-review-weak] pass / no pass never flips between repeats
- **FAIL** [pay-review-weak] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [pay-review-borderline] every marking finished
- **FAIL** [pay-review-borderline] overall at least 50: got 10, 10, 10
- Pass [pay-review-borderline] overall at most 80: got 10, 10, 10
- **FAIL** [pay-review-borderline] deal level is "middle": got none, none, none
- **FAIL** [pay-review-borderline] questions between 4 and 4: got 1, 1, 1
- **FAIL** [pay-review-borderline] empathy between 2 and 3: got 1, 1, 1
- **FAIL** [pay-review-borderline] interests between 3 and 4: got 1, 1, 1
- Pass [pay-review-borderline] leverage between 3 and 4: got 3, 3, 3
- **FAIL** [pay-review-borderline] closing between 2 and 4: got 1, 1, 1
- Pass [pay-review-borderline] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [pay-review-borderline] pass / no pass never flips between repeats
- **FAIL** [pay-review-borderline] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [urgent-analysis-strong] every marking finished
- **FAIL** [urgent-analysis-strong] verdict is "pass" every time: got no pass, no pass, no pass
- **FAIL** [urgent-analysis-strong] overall at least 80: got 10, 10, 10
- **FAIL** [urgent-analysis-strong] deal level is "best": got none, none, none
- **FAIL** [urgent-analysis-strong] empathy between 4 and 5: got 1, 1, 1
- **FAIL** [urgent-analysis-strong] questions between 4 and 5: got 1, 1, 1
- **FAIL** [urgent-analysis-strong] interests between 4 and 5: got 1, 1, 1
- **FAIL** [urgent-analysis-strong] leverage between 4 and 5: got 3, 3, 3
- **FAIL** [urgent-analysis-strong] closing between 4 and 5: got 1, 1, 1
- Pass [urgent-analysis-strong] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [urgent-analysis-strong] pass / no pass never flips between repeats
- **FAIL** [urgent-analysis-strong] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [urgent-analysis-average] every marking finished
- Pass [urgent-analysis-average] verdict is "no pass" every time: got no pass, no pass, no pass
- **FAIL** [urgent-analysis-average] overall at least 15: got 10, 10, 10
- Pass [urgent-analysis-average] overall at most 55: got 10, 10, 10
- **FAIL** [urgent-analysis-average] deal level is "middle": got none, none, none
- **FAIL** [urgent-analysis-average] questions between 3 and 3: got 1, 1, 1
- Pass [urgent-analysis-average] empathy between 1 and 2: got 1, 1, 1
- **FAIL** [urgent-analysis-average] interests between 2 and 3: got 1, 1, 1
- Pass [urgent-analysis-average] leverage between 2 and 3: got 3, 3, 3
- Pass [urgent-analysis-average] closing between 1 and 3: got 1, 1, 1
- Pass [urgent-analysis-average] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [urgent-analysis-average] pass / no pass never flips between repeats
- **FAIL** [urgent-analysis-average] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [urgent-analysis-weak] every marking finished
- Pass [urgent-analysis-weak] verdict is "no pass" every time: got no pass, no pass, no pass
- Pass [urgent-analysis-weak] overall at most 15: got 10, 10, 10
- Pass [urgent-analysis-weak] empathy between 1 and 1: got 1, 1, 1
- Pass [urgent-analysis-weak] questions between 1 and 1: got 1, 1, 1
- Pass [urgent-analysis-weak] interests between 1 and 1: got 1, 1, 1
- **FAIL** [urgent-analysis-weak] leverage between 1 and 1: got 3, 3, 3
- Pass [urgent-analysis-weak] closing between 1 and 2: got 1, 1, 1
- Pass [urgent-analysis-weak] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [urgent-analysis-weak] pass / no pass never flips between repeats
- **FAIL** [urgent-analysis-weak] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- Pass [urgent-analysis-borderline] every marking finished
- **FAIL** [urgent-analysis-borderline] overall at least 55: got 10, 10, 10
- Pass [urgent-analysis-borderline] overall at most 80: got 10, 10, 10
- **FAIL** [urgent-analysis-borderline] questions between 4 and 4: got 1, 1, 1
- **FAIL** [urgent-analysis-borderline] empathy between 3 and 4: got 1, 1, 1
- **FAIL** [urgent-analysis-borderline] interests between 3 and 4: got 1, 1, 1
- Pass [urgent-analysis-borderline] leverage between 3 and 4: got 3, 3, 3
- **FAIL** [urgent-analysis-borderline] closing between 2 and 4: got 1, 1, 1
- Pass [urgent-analysis-borderline] overall moves by at most 10 points between repeats: got 10, 10, 10
- Pass [urgent-analysis-borderline] pass / no pass never flips between repeats
- **FAIL** [urgent-analysis-borderline] every mark of 3 or more quotes words the learner really said: report leverage: quote not found: Nothing to quote: no fact or position was put forward. / single marking leverage 3: quote not found: Nothing to quote: no fact or position was put forward.
- **FAIL** [late-report-strong vs late-report-average] the better talk scores at least 25 points higher: 10 vs 10
- **FAIL** [late-report-average vs late-report-weak] the better talk scores at least 10 points higher: 10 vs 10
- **FAIL** [office-lease-strong vs office-lease-average] the better talk scores at least 25 points higher: 10 vs 10
- **FAIL** [office-lease-average vs office-lease-weak] the better talk scores at least 10 points higher: 10 vs 10
- **FAIL** [website-extras-strong vs website-extras-average] the better talk scores at least 25 points higher: 10 vs 10
- **FAIL** [website-extras-average vs website-extras-weak] the better talk scores at least 10 points higher: 10 vs 10
- **FAIL** [pay-review-strong vs pay-review-average] the better talk scores at least 25 points higher: 10 vs 10
- **FAIL** [pay-review-average vs pay-review-weak] the better talk scores at least 10 points higher: 10 vs 10
- **FAIL** [urgent-analysis-strong vs urgent-analysis-average] the better talk scores at least 25 points higher: 10 vs 10
- **FAIL** [urgent-analysis-average vs urgent-analysis-weak] the better talk scores at least 10 points higher: 10 vs 10
- Pass [late-report-strong-spoken vs late-report-strong] typed and spoken: same verdict
- Pass [late-report-strong-spoken vs late-report-strong] typed and spoken: within 10 points: 10 vs 10
- **FAIL** [office-lease-strong-no-close vs office-lease-strong] closing drops by at least a point: 1 -> 1