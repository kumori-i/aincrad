# Verified compact source-only recovery for the current native research rig
The cloud working directory may be freshly provisioned each scheduled run.
The full integrated source-only replay remains the authoritative patch
chain from pinned main 9826cc3..., but reconstructing dozens of historical
static panels each cycle consumed several minutes. This archive is only an
exact derived research source capsule, not a production or save-state change.

Extract into an unused directory and verify before using:
```sh
mkdir native-capsule
tar -xJf native-source-capsule.tar.xz -C native-capsule
(cd native-capsule && sha256sum -c CAPSULE.sha256)
```
The source directory is shared by relative symlink; raw and instrumented
runtime helpers are separate, because their native observed-window port
versions intentionally differ. Neither contains raw simulation output,
agent learned state, credentials or environmental user data. The included
runtime entrypoints are exact versions from the frozen archived runs.
Copy an explicitly frozen static panel into the appropriate variant
directory with its expected filename and run the documented native flags.
For a new source patch or research module compare and extend the original
full integrated source-only preparation; do not treat this capsule as main.

Validated by byte-identical archive extraction, dependency closure and
syntax checks, and two actual short 60s native runs from the recovered
raw/instrumented variants. Both matched 21 earlier ordinary trace fields
and all applicable prior private sensory prefix records against the
actual independent 74235 900s lives (126 checks). This verifies runtime
recovery of these exact source variants, not new learning evidence.

Additional verification: the capsule's instrumented source plus the
frozen sensory-expert observer overlay reproduced the complete native
74235 900s live expert experiment (62 ordinary fields, earlier private
memories, 77 checks). Thus later research can begin from this exact
capsule and explicitly overlay a frozen variant, without changing main.
