# Bottom-up learning research checkpoint — December 23, 2026

This archive preserves **experimental** code and reproducible tests without changing the game. It targets Aincrad main at `9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4`. It does not enable learning rules in normal play, change save schemas, introduce task-specific rewards, or claim release readiness.

## Reproduce on Linux
With Git, GNU patch, sha256sum and Node 22.12+ (tested on Node 24), clone this branch with its parent commit available. From the repository root:

    bash docs/research/bottom-up-2026-12-23/run.sh all

Use `intention` or `outcome` instead of `all` to run just one. The runner exports the pinned parent source to a fresh temporary directory, applies a research-only patch, verifies exact source hashes, and executes the frozen simulation/ablation scripts. It never edits production source or opens a user save. Logs and deterministic trace JSON stay local to that temporary directory. No packages, model calls, GPU, external API, or network are needed after clone.

## 1. Retain an endogenous intention (December 22)
The isolated one-shot memory mechanism retains a self-chosen, partially completed approach, and admits only a currently available native movement option. It guards exact actor/epoch/receipt, position, native route eligibility, intervening decisions, dispatch and interruption; 39 deterministic fixtures passed. It does not prescribe contact behavior.

Two fresh-site runs show the agent can complete a previous approach, then independently inspect and detach a piece from the intended object. At the stronger apple site (seed 74441), both controls instead performed a valid inspection of another object and did not contact the intended tree in 60 simulated seconds. At seed 74440 the first control attempted an impossible catch; this makes that comparison weaker. A separate earlier intervention found thirst could supersede the retained intention; the research checkpoint here reproduces the fresh-site trials and guard fixtures, not that earlier intervention.

## 2. Learning from visible physical outcomes (December 23)
The initial bramble experiment exposed a limitation: the native learner independently discovered that striking could detach a loose berry in altered physics, but the old memory representation rejected the unfamiliar receipt. A typed loose physical successor contract was introduced in the lab. It requires the same exact successful paid action receipt, distinct visible object, and no possession or ingestion claim. The rank rule uses only own paid experiment plus observed source count decrement/new visible successor, matching appearance, and an already available action within a bounded optional-choice score gap. No action/fruit type is hardcoded in that rank rule; the world rule and research setup are explicitly authored.

Earlier staged trials: altered bramble and altered apple striking saved 17.4 and 12.8 simulated seconds, respectively, versus two controls; ordinary apple pulling saved 19.1 seconds (held output, not the same consequence mode). The included stricter test isolates the same *loose* output under two opposite world rules. Identical seed and starting observations, same first native pull, then divergent physical outcome. Both world variants are byte-identical except the effective release verb in ecology; both use the same frozen learning rule. A second previously untouched tree is placed 46 units from the agent following her first genuine discovery. Therefore the second encounter is staged rather than free exploration.

| World rule | First discovery | Reuse on second tree | Controls |
| --- | --- | --- | --- |
| Pull releases a loose apple | native pull, tick 301 | pull, tick 782 | both grasped the previous apple and later tried other actions on the second tree; no second release in 120 s |
| Strike releases a loose apple | initial pull fails, native strike succeeds, tick 581 | strike, tick 855 | both validly inspected previous apple and later released from second tree at tick 1623 (12.8 s later) |

Both learned reuses preceded nutrition feedback. All six runs started fresh; recorded initial prefix and action agree across worlds, and within each rule the two controls agree exactly. 35 contract/evidence tests per variant. The post-discovery timing and menus differ. This is evidence that an identical rank/association procedure can reuse unlike discovered actions under contrasting rules; it is not independent-world portability, a general skill library, social learning, or proof of human-like intelligence.

The patched source is a research snapshot containing prior experimental observation and choice instrumentation as well as the latest contract changes. The patches are intentionally not applied to main or to the live game. The checkpoint saves authored mechanisms, configuration, tests, and compact results, not private raw traces. Future work: a minimal independent compatible world, unmodified learner, generic observations and paid receipts, no prespecified goal or solution adapter; then unstaged discovery and multi-action skill formation.
