# Selective curiosity from firsthand motor outcomes

Prior context-aware novelty enabled discovery of physical prerequisites but caused many futile retries. This new fixed holdout tests a single authored learning rule: if the actor has itself paid for an unchanged result with the same motor on at least four distinct bodies and has never observed a physical change from it in the retained valid ledger, stop restoring the optional novelty bonus for that motor. A later genuine physical change restores eligibility. No motor names (including “look”), correct action, task, reward, hidden rule, or new target are supplied. Existing scores and action availability are unmodified, context validity and identity proofs are frozen, and the single-step learner remains active. The policy is not a trained model or learned scalar value; it is an authored update rule driven by each individual's own earlier observations.

## Held-out results (128 matched triples)

| Metric | Selective | Blanket restored novelty | Score-withheld shadow |
| --- | ---: | ---: | ---: |
| Runs with a true firsthand dependency | 89 | 66 | 0 |
| Dependency records | 141 | 93 | 0 |
| Previously failed-action retries | 366 | 1,125 | 0 |
| Physical changes on retries | 158 | 110 | 0 |
| Unchanged retries | 208 | 1,015 | 0 |
| All paid physical relation changes | 2,140 | 1,910 | 2,072 |
| Total paid action seconds | 19,976 | 19,114 | 19,974 |

The 64 layouts are crossed with both mirrored motor laws, each triple has the same 96-decision budget. Selective reduces futile retries by 79.5% and produces 51.6% more dependency records than blanket. It has fewer futile retries in every pair, more physical changes in 109/128 pairs (17 equal, two fewer), and more dependency records in 47 (76 equal, five fewer). It spends slightly more paid action time than blanket; the comparison is at fixed action count, not fixed elapsed time. Compared with score-withheld shadow, selective has more physical changes in 65/128 pairs (46 equal, 17 fewer) and nearly identical total paid action seconds. This is not a claim that the policy always improves performance.

In the first divergence against shadow, 51 selective choices changed their chosen target while shadow left that target unchanged; 48 of these choices immediately formed the required firsthand dependency. Shadow changed its own chosen target where selective left it unchanged in 31 cases; 11 first divergences changed different targets in the two arms. Five pairs never diverged. For selective versus blanket, 18 first divergent selective choices produced an exclusive target change and two blanket choices did so. Both of the latter formed a dependency, demonstrating that selectivity can also defer useful inquiry. All earlier snapshots, menus and same-action receipts were exactly matched. Later differences are causal *policy* comparisons at trial level, not independent same-prefix action comparisons.

All 64 separate stable two-body companion triples had zero offers and identical receipts and scores; each arm made 513 relation changes and paid 3,735 action seconds. Sixteen guards passed. This is a deliberately simple independent workbench, not native Aincrad or general intelligence.

The shadow sequence-use audit found zero qualifying prospective initiation or continuation ranks. Selective had one continuation offer which was already chosen natively; blanket had seven continuation offers (four already selected). No causal chain reuse was tested. Thus prerequisite discovery has improved but later opportunity to try a new untouched pair is still limited. Next create a natural opportunity to encounter truly new pairs (e.g. movement through a larger world with hidden-before-arrival areas) without target injection, preserve actor-specific learned chains separately from transient observations, and keep the exact use-disabled control. Do not lower the threshold, retune seed/layout, or pretend discovered dependencies are already reusable planned skills.

## Reproduction and integration

The exact implementation is exposed as an explicit opt-in research extension in [DNA v0.2.0](../../../dna/README.md), separate from the unchanged core entry point and not loaded by native gameplay. The packaged runner uses the experimental entry point and verifies the output hash originally generated with the local exact reference modules. Byte equality, core guards, capability index and module exports are checked. Run `bash run.sh` in this checkpoint checkout using Node 24 and coreutils. No network, model or user save is needed; raw run logs are generated locally. See [verification](../../../dna/VERIFICATION-0.2.md).
