#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
typed="$repo/docs/research/bottom-up-2026-12-30-native-custody"
prev="$repo/docs/research/bottom-up-2026-12-31-outcome-prediction"
for pkg in "$here" "$base" "$ret" "$typed" "$prev"; do (cd "$pkg"; sha256sum -c MANIFEST.sha256); done
lab="$(mktemp -d)"
trap 'rm -rf "$lab"' EXIT
cd "$lab"
cp "$base/"* .
cp "$ret/"*.mjs .
for f in typed-outcome.mjs paid-receipt.mjs; do cp "$typed/$f" .; done
cp "$prev/native-prediction-port.mjs" .
cp "$repo/dna/experimental/"{outcome-predictor,general-specific}.mjs .
cp "$here/"*.mjs "$here/"*.json "$here/"*.sha256 "$here/"*.md .
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source; patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256
sha256sum -c package.sha256
sha256sum -c frozen-before-panel.sha256
sha256sum -c audit-freeze.sha256
node verify-prior.mjs "$repo"
node select.mjs
sha256sum -c panel-freeze.sha256
for i in $(node -e 'for(const i of JSON.parse(require("fs").readFileSync("panel.json")).keys()) console.log(i)'); do node imitation-run.mjs "$i" shadow; done
node audit-general-specific.mjs
sha256sum -c expected.sha256
node guards-general-specific.mjs
