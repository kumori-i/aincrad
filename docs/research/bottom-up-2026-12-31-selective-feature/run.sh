#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
typed="$repo/docs/research/bottom-up-2026-12-30-native-custody"
reg="$repo/docs/research/bottom-up-2026-12-30-native-regulation"
pred="$repo/docs/research/bottom-up-2026-12-31-outcome-prediction"
cur="$repo/docs/research/bottom-up-2026-12-31-predictive-curiosity"
peer="$repo/docs/research/bottom-up-2026-12-31-peer-custody"
inq="$repo/docs/research/bottom-up-2026-12-31-peer-inquiry"
life="$repo/docs/research/bottom-up-2026-12-31-native-lifetime"
feat="$repo/docs/research/bottom-up-2026-12-31-feature-prediction"
for pkg in "$here" "$base" "$ret" "$typed" "$reg" "$pred" "$cur" "$peer" "$inq" "$life" "$feat"; do (cd "$pkg"; sha256sum -c MANIFEST.sha256); done
lab="$(mktemp -d)";trap 'rm -rf "$lab"' EXIT
cd "$lab";cp "$base/"* .;cp "$ret/"*.mjs .
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source;patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256;sha256sum -c package.sha256
(cd source;patch --batch -p1 < "$inq/attention-source.patch")
sha256sum -c "$inq/attention-source.sha256"
cp "$typed/"{typed-outcome,paid-receipt,custody-opportunity}.mjs .
cp "$reg/decision-regulation.mjs" .
cp "$cur/predictive-curiosity.mjs" .
cp "$peer/"{peer-custody-memory,visible-custody-transition}.mjs .
cp "$inq/"{peer-inquiry,peer-attention}.mjs .
cp "$pred/native-prediction-port.mjs" .
cp "$repo/dna/experimental/"{outcome-predictor,general-specific,feature-predictor,selective-feature}.mjs .
cp "$feat/appearance-port.mjs" .
cp "$life/"{lifetime-run,lifetime-learner}.mjs .
sha256sum -c "$life/dependencies.sha256"
cp "$here/"*.mjs "$here/"*.sha256 "$here/"*.md "$here/prior-starts.json" .
sha256sum -c freeze.sha256
node select.mjs
sha256sum -c panel-freeze.sha256
sha256sum -c guard-check.sha256
node guards-selective.mjs
cp panel.json mixed-panel.json
for i in $(node -e 'for(const i of JSON.parse(require("fs").readFileSync("panel.json")).keys()) console.log(i)');do node lifetime-run.mjs "$i" shadow mixed 480;done
node audit-selective.mjs; sha256sum -c expected.sha256
