#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
fresh="$repo/docs/research/bottom-up-2026-12-28-deferred"
typed="$repo/docs/research/bottom-up-2026-12-30-native-custody"
hold="$repo/docs/research/bottom-up-2026-12-31-native-holdout"
pred="$repo/docs/research/bottom-up-2026-12-31-outcome-prediction"
gs="$repo/docs/research/bottom-up-2026-12-31-general-specific"
for pkg in "$here" "$base" "$ret" "$fresh" "$typed" "$hold" "$pred" "$gs"; do (cd "$pkg"; sha256sum -c MANIFEST.sha256); done
lab="$(mktemp -d)"
trap 'rm -rf "$lab"' EXIT
mkdir "$lab"/{social,fresh,native-holdout,native-prediction-fresh,native-predictive-curiosity}
cd "$lab/social"
cp "$base/"* .
cp "$ret/"*.mjs .
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source; patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256
sha256sum -c package.sha256
for dest in fresh native-holdout native-prediction-fresh native-predictive-curiosity; do
 cp ./*.mjs "$lab/$dest/"
 ln -s ../social/source "$lab/$dest/source"
done
cp "$fresh/panel.json" "$lab/fresh/"
cp "$hold/panel.json" "$lab/native-holdout/"
cp "$gs/panel.json" "$lab/native-prediction-fresh/"
for dest in social fresh native-holdout native-prediction-fresh; do
 cd "$lab/$dest"
 for i in $(node -e 'for(const i of JSON.parse(require("fs").readFileSync("panel.json")).keys()) console.log(i)'); do node imitation-run.mjs "$i" shadow; done
done
cd "$lab/native-predictive-curiosity"
for f in typed-outcome.mjs paid-receipt.mjs; do cp "$typed/$f" .; done
cp "$pred/native-prediction-port.mjs" .
cp "$repo/dna/experimental/"{outcome-predictor,general-specific}.mjs .
cp "$here/"*.mjs "$here/"*.json "$here/"*.sha256 "$here/"*.md .
sha256sum -c frozen.sha256
sha256sum -c audit-freeze.sha256
node audit-curiosity.mjs
sha256sum -c audit-expected.sha256
node guards-curiosity.mjs
sha256sum -c causal-freeze.sha256
sha256sum -c verify-freeze.sha256
cmp causal-panel.json ../native-prediction-fresh/panel.json
for i in 1 2 3 4 5; do
 for mode in active shadow withheld; do node curiosity-run.mjs "$i" "$mode" causal; done
done
node verify-curiosity.mjs
sha256sum -c expected.sha256
