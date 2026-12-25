# Bottom-up learning research checkpoint — 25 December 2026

Experimental research only; no changes to production agent logic, app defaults, simulation saves or the previous checkpoint. The source baseline is main `9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4`. This branch descends from the Dec 23 research checkpoint. The hypotheses are limited: agent-owned evidence and generic learning processes, not pretrained solutions, cross-world general intelligence or a product benchmark.

## Reproduce

On Linux with Node 24, Bash, patch and sha256sum, from the repository root:

```sh
bash docs/research/bottom-up-2026-12-25/run.sh
```

The runner uses a temporary directory, verifies the unchanged main source, applies two minimal experimental patches only to a temporary source copy, verifies that copy, and runs static/receipt guards and deterministic simulations. It does not touch the live game or user save. It runs with no external model/API or GPU. All five toy experiments compare a deterministic result hash. The native suite compares full compact expected results, including nulls, with newly captured receipts. No raw trial captures are committed.

## Independent physical workbench (not the game)

Each directory contains its own frozen snapshot, protocol, guard tests, runner and expected result hash. They are intentionally separate stages.

- **adaptive/**: source rule reverses secretly after eight paid actions. An agent remembers observed consequences and updates its hypothesis, not its DNA. In 84 of 128 matched comparisons a newly discovered action gave a changed physical result that the controls did not. Ten runs never tried the newly effective action.
- **curiosity/**: bounded exploration only after a firsthand contradicted expectation recovered all 17 missed discoveries across diagnostic and fresh tests (256 total reversal cases). All 256 unchanged-world paired trajectories stayed identical. No correct action, task goal or hidden reversal information supplied.
- **connection/**: exact firsthand joined intermediate identity permits a learned second action. A changed decision achieves a second physical result while its control does not in 31 of 128 matched comparisons.
- **prospective/**: a learned two-step chain can motivate the first action; one case completes seven simulated seconds sooner. Opportunity scarcity dominates: 42 cases have no prior chain, 85 no changed choice.
- **rooms/**: same frozen policy and physics, two natural rooms with independently visible objects and paid movement. Two cases complete a learned two-action chain after voluntary room transition, one 21 simulated seconds sooner. This is not broad task planning or evidence of transfer across arbitrary worlds.

## Native Aincrad evidence and action choice

Positive evidence requires exact admitted actor/session/epoch/action receipt, native event and experiment agreement, paid physical effort, directly observed source count decrease and newly visible distinct successor. Elapsed time is independently recorded; it must not be substituted for the paid effort. Private bounded memory (64 records) preserves cue/action/outcome and exact provenance. Only an already offered optional action on a distinct visible source, same cue and native score gap under 1.5, can be proposed. No nutrition or reward is used by this rank. The experimental callback operates strictly after native optional scoring and does not bypass early care, safety, sampling, movement, recovery, connected sequence or free-hand choices. One first eligible untouched-target intervention per run, not repeated optimization.

Each of five preselected starts gets three matched 180 simulated second runs (native, memory retained but withheld from choice, active). Native and withheld trajectories match exactly; active and withheld match up to the changed gate, including observed objects, body state, candidates and memory. The native suite held the original two starts fixed, plus three fresh starts selected by the geometry-only hashed rule (one apple site, two bramble sites; no reroll or relaxation). No source placement mid-run, no supplied target/verb, no test completion reward.

| Site | Agent / discovered physical method | Time saved vs both controls |
|---|---|---:|
| Diagnostic bramble | Mira, pull on different bramble | 12.183 s |
| Diagnostic apple | Aster, pull on different tree | 9.483 s |
| Fresh apple-region | Aster, pull on different grass tuft | 2.233 s |
| Fresh bramble 1 | Nine retained positives; no eligible choice | No intervention |
| Fresh bramble 2 | Five retained positives; no eligible choice | No intervention |

All three changed choices produced a verified native paid detachment; both controls first inspected successfully, then eventually detached the same target. The diagnostic agents had prior nutrition from other fruit (Aster had sustained feedback); the specific earlier successful output had zero absorbed calories at the reuse choice. The fresh grass case had zero calories from the only prior sample and no sustained nutritional feedback through the new paid result; it had prior water relief. This supports an additional physical-outcome learning signal, not proof of reward-free behavior generally. No new physical law was tested in native terrain, and two fresh starts had no qualifying choice at all. The next research gap is opportunity awareness and native counterevidence from actual paid observed non-change.

The lightweight independent world studies above have been implemented in stand-alone research modules. Native integration at this checkpoint is positive-only, not yet the complete adaptive curiosity/chain learner. Neither the archived experimental modules nor the temporary source patches are part of the app's production entry point.
