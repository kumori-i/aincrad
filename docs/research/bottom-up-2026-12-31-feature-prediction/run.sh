#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
fresh="$repo/docs/research/bottom-up-2026-12-28-deferred"
typed="$repo/docs/research/bottom-up-2026-12-30-native-custody"
reg="$repo/docs/research/bottom-up-2026-12-30-native-regulation"
hold="$repo/docs/research/bottom-up-2026-12-31-native-holdout"
pred="$repo/docs/research/bottom-up-2026-12-31-outcome-prediction"
gs="$repo/docs/research/bottom-up-2026-12-31-general-specific"
cur="$repo/docs/research/bottom-up-2026-12-31-predictive-curiosity"
peer="$repo/docs/research/bottom-up-2026-12-31-peer-custody"
inq="$repo/docs/research/bottom-up-2026-12-31-peer-inquiry"
life="$repo/docs/research/bottom-up-2026-12-31-native-lifetime"
for pkg in "$here" "$base" "$ret" "$fresh" "$typed" "$reg" "$hold" "$pred" "$gs" "$cur" "$peer" "$inq" "$life"; do (cd "$pkg"; sha256sum -c MANIFEST.sha256); done
lab="$(mktemp -d)";trap 'rm -rf "$lab"' EXIT
mkdir "$lab"/{social,fresh,native-holdout,native-prediction-fresh,native-lifetime,native-feature-learning}
cd "$lab/social";cp "$base/"* .;cp "$ret/"*.mjs .
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source;patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256;sha256sum -c package.sha256
for dest in fresh native-holdout native-prediction-fresh native-lifetime native-feature-learning;do cp ./*.mjs "$lab/$dest/";ln -s ../social/source "$lab/$dest/source";done
cp "$fresh/panel.json" "$lab/fresh/"
cp "$hold/panel.json" "$lab/native-holdout/"
cp "$gs/panel.json" "$lab/native-prediction-fresh/"
for dest in social fresh native-holdout native-prediction-fresh;do
 cd "$lab/$dest"
 for i in $(node -e 'for(const i of JSON.parse(require("fs").readFileSync("panel.json")).keys()) console.log(i)');do node imitation-run.mjs "$i" shadow;done
done
for dest in native-lifetime native-feature-learning;do
 cd "$lab/$dest"
 cp "$typed/"{typed-outcome,paid-receipt,custody-opportunity}.mjs .
 cp "$reg/decision-regulation.mjs" .
 cp "$cur/predictive-curiosity.mjs" .
 cp "$peer/"{peer-custody-memory,visible-custody-transition}.mjs .
 cp "$inq/"{peer-inquiry,peer-attention}.mjs .
 cp "$pred/native-prediction-port.mjs" .
 cp "$repo/dna/experimental/"{outcome-predictor,general-specific}.mjs .
done
cd "$lab/native-lifetime"
cp "$life/"{lifetime-run,lifetime-learner}.mjs "$life/panel.json" .
rm source;cp -a ../social/source source
(cd source;patch --batch -p1 < "$inq/attention-source.patch")
sha256sum -c "$inq/attention-source.sha256"
sha256sum -c "$life/dependencies.sha256"
cp panel.json long-panel.json
for i in 0 1;do for m in active shadow;do node lifetime-run.mjs "$i" "$m" long 480;done;done
cd "$lab/native-feature-learning"
cp "$here/"*.mjs "$here/"*.sha256 "$here/"*.md .
cp "$repo/dna/experimental/feature-predictor.mjs" .
sha256sum -c freeze.sha256;sha256sum -c guard-check.sha256;sha256sum -c summary-check.sha256
node guards-feature.mjs;node audit-feature.mjs;node summarize.mjs
sha256sum -c expected.sha256
