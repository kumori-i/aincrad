# Reproduction and tests (UTC 2027-01-02)
Parent research branch and frozen reconstruct retained. In the repository,
`D=$(find docs -type d -name custody-judgment | head -1)`.

- `bash "$D/reproduce.sh" /tmp/74269 new 0 1800 shadow`
- `bash "$D/reproduce.sh" /tmp/74270 new 1 1800 shadow`
- `bash "$D/reproduce.sh" /tmp/74263 prior 0 1800 live`
- `bash "$D/reproduce.sh" /tmp/74270-live new 1 1800 live`
- `bash "$D/reproduce.sh" /tmp/74264 prior 1 1800 choice shadow`
- `bash "$D/hierarchical-access/reproduce.sh" /tmp/74271 0`
- `bash "$D/hierarchical-access/reproduce.sh" /tmp/74272 1`

The result includes exact raw SHA-256 in each compressed proof and
audit and reconstructs the raw JSON from source, unchanged habitat
digests and full horizon. Native run-local random UUID is validated then
normalized only in whole-field parity. Raw files are not committed.
The independent access audit reconstructs the actual prior visible
identities and exact own receipt transitions; separate screen reconstructs
the actual optional native menu with earlier paid evidence and protects
body and rank. No screen result is itself causal.

`node "$D/host/test-native-social-access-port.mjs"`
`node "$D/compound-sensory/test-compound.mjs"`
`node "$D/hierarchical-access/test-hierarchy.mjs"`
`cd dna && npm test`
Root regression: `npm test` on committed source, not a dirty historical
runner checkout. The exact inventory regression and targeted tests are in
`inventory-regression`.

To regenerate visual-resource compound proof (after running fresh lives
and standalone parent replay `replay-social-resource.mjs`):
`node "$D/compound-sensory/replay-compound.mjs" /tmp/compound.json.gz <one or more prior social-resource proof files>`.
For hierarchy replay:
`node "$D/hierarchical-access/replay-hierarchical.mjs" /tmp/hierarchy.json.gz <one or more access proof files>`.

Positive opportunity/paid witness audits:
`node "$D/audit-positive-custody-opportunities.mjs" /tmp/observed.json.gz <trace> <access-proof> [more pairs]`
`node "$D/audit-positive-custody-receipts.mjs" /tmp/witness.json.gz /tmp/observed.json.gz <trace files>`
All actual private peer receipt results remain audit-only.
