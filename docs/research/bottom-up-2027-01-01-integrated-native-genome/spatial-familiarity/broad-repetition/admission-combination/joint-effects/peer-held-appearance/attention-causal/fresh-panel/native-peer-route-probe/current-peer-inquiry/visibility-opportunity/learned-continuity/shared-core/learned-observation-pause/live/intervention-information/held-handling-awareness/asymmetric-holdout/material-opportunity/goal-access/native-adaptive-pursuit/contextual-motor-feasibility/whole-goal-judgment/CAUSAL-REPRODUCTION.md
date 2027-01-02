# Reproducing the native matched causal assays
All controls have the same seed, full prior observation history and ordinary
decision path. Only one eligible intervention is enabled in each active life.
No save/default/main change. Run the following from a separate scratch area;
the base reproduction tool reconstructs exact frozen sources:
```sh
bash reproduce-whole-goal.sh route-causal /tmp/route-assay 0
bash reproduce-whole-goal.sh discrepancy-causal /tmp/discrepancy-assay
```
For a baseline shadow, reconstruct the same frozen host using the corresponding
shadow runner. The route-shadow action writes route-shadow files; the
discrepancy runner's shadow output is its ordinary access-shadow file.
For each active/rank-withheld/memory-withheld raw file, run its corresponding
live audit and `compact-causal-input.mjs RAW COMPACT route` (or `discrepancy`).
Use the compact script with the additional gate tick, actor and time on the
baseline raw file. Read those from the rank-withheld compact
`routeDecisions[0]` or first prospective discrepancy decision.
Then run `audit-route-causal-compact.mjs RESULT ACTIVE RANK MEMORY SHADOW`
or `audit-discrepancy-causal-compact.mjs RESULT ACTIVE RANK MEMORY SHADOW`.
The compact input includes hashes of the exact preceding native streams and
all normalized ordinary control fields; it does not merely compare summaries.
For large output files parse/compact each arm separately, not all raw files in
one Node process. See each causal raw-sha256.txt and compressed proof.
The contrast assay swaps in the separately frozen contrast runner and helper:
copy route-choices/contrast/held-gesture-live-run.mjs and
context-over-geometry-route.mjs into the reconstructed route host, verify
contrast-freeze.sha256, and run the same three arm commands with the selected
site. Use audit-contrast-live.mjs and audit-contrast-causal-compact.mjs,
with compact mode contrast; the baseline is the identical ordinary route
shadow. For site 7 shadow only, use the separately frozen streaming output
writer, then compact-json-stream.mjs before the audit.
