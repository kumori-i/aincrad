# Reproduce the January 2 material-opportunity experiments

All tests use the frozen source capsule and exact fixed spawn panel;
no other checkout, production data or saved agent history is needed.
The script rejects unexpected source digests, scope/horizon, phenotype
mode and initial world digest before native run. Allow substantial CPU
time and local storage: raw native JSONs are ~100–180MB each.

From this directory, run:

```sh
bash reproduce-phenotypes.sh unit-plant /tmp/aincrad-unit-plant
bash reproduce-phenotypes.sh unit-cohort /tmp/aincrad-unit-cohort
bash reproduce-phenotypes.sh plant /tmp/aincrad-plant
bash reproduce-phenotypes.sh appearance /tmp/aincrad-appearance
bash reproduce-phenotypes.sh cohort /tmp/aincrad-cohort
bash reproduce-phenotypes.sh original /tmp/aincrad-original
bash reproduce-phenotypes.sh cohort-disabled /tmp/aincrad-disabled
```

The `work` folder under each path contains the raw output and portable
audit sources. Plant and cohort each carry their own matching audit
implementation; source-specific physical stock audit is not a genome
knowledge interface. Compare disabled parity, e.g. from plant work:

```sh
node --max-old-space-size=4096 audit-disabled-exact.mjs disabled-exact-proof.json \
  observation-pause-holdout-phenotype-ordinary-0.json \
  /tmp/aincrad-original/work/observation-pause-holdout-held-gesture-live-0.json
```

From cohort-disabled work, compare its 180-second timed prefix against
`/tmp/aincrad-plant/work/observation-pause-holdout-phenotype-ordinary-0.json`
using `audit-disabled-prefix.mjs`. Full physical/learning, sample chain,
component, need-differential, and recognized-social diagnostics take an
output path followed by one or more raw run files in their matching work
folder. Run `audit-cohort-stock.mjs` additionally on each paired cohort
site. For route diagnostics, use `audit-need-route-persistence.mjs`
then `goal-access/shadow-goal-access-uncertainty.mjs` (copy or call by
absolute path). The shadow heuristic outputs uncertainty only; it
never modifies native decisions. Some generated runtime IDs are
nonsemantic and normalized *only* in the exact comparison (raw hashes
are archival checksums from the original generation, not a requirement
that a new independently generated world UUID matches).

The committed compact proof gzip files contain actual receipts,
conditional sequences, per-life measures and nulls. They are not
raw simulated worlds. To reproduce the aggregate after checking the
archived artifacts, run from this directory:

```sh
python summarize-phenotype-panel.py /tmp/panel-summary.json \
  plant-phenotype/proofs fruit-cohorts/proofs
```

Native engine reports/hidden genotype are used for independent audit
only. The agent sees public sensory descriptors, native physical
opportunities and its own bodily experience; no labels or rewards
are supplied to the genome. All variants opt-in, fresh runtime only;
normal serialized save format and stable app path remain unmodified.
