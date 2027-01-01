# Recover the research host without rerunning every prior experiment

The source assembly now supports explicit preparation-only mode.
It reconstructs each frozen source dependency, native patch and
geometry-selected panel, validates source hashes and deterministic
geometry, and runs source-only guards. It intentionally skips
historical trajectories, diagnostics that require those old raw
traces, and their corresponding result-file checks. The ordinary
default full replay remains unchanged. No previous test is treated
as newly reproduced merely because source assembly succeeds.

From this repository, provide a fresh unused directory:

    AINCRAD_PREPARE_ONLY=1 AINCRAD_LAB_DIR=/tmp/aincrad-research-host bash docs/research/bottom-up-2027-01-01-integrated-native-genome/run.sh

To reproduce the next experiment's exact ordinary habitat baseline:

    cd /tmp/aincrad-research-host/native-mixed-opportunity/fresh
    node mixed-run.mjs 1 admission-withheld habitat 480 shadow

Use verify-habitat-recovery.mjs with the actual generated
habitat-admission-withheld-1.json path. It compares the 48-field
behavior digest (normalizing only the generated world identity)
against the earlier independently published site-1 result. A
cloud environment reset on Jan 1 required rebuilding the source.
The regenerated ordinary trajectory reproduced the exact recorded
digest and the complete site-1 result summary. The previous raw
scratch traces were not assumed to survive. The upcoming matched
adaptive-memory-use runs remain distinct new work.

The source-only entry point does not alter the original game,
defaults, saved games, or research branches.

The new entry point was tested in a second unused workspace:
exit code zero; all final adaptive-memory-use source and
fixture hashes passed. A historical full-replay ordering
issue (copying the physical-observation audit *after* its
hash check) was also corrected, without changing the native
runner or earlier frozen outputs. This test verifies source
reconstruction, not rerunning the complete historical study.
