#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
reg="$repo/docs/research/bottom-up-2026-12-30-native-regulation"
typed="$repo/docs/research/bottom-up-2026-12-30-native-custody"
for pkg in "$here" "$base" "$ret" "$reg" "$typed"; do (cd "$pkg"; sha256sum -c MANIFEST.sha256); done
lab="$(mktemp -d)"
trap 'rm -rf "$lab"' EXIT
cp "$base/"* "$lab/"
cp "$ret/"*.mjs "$lab/"
cp "$reg/decision-regulation.mjs" "$lab/"
for f in typed-outcome.mjs paid-receipt.mjs custody-opportunity.mjs; do cp "$typed/$f" "$lab/"; done
cp "$here/"*.mjs "$here/"*.json "$here/"*.sha256 "$lab/"
cd "$lab"
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source; patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256
sha256sum -c package.sha256
sha256sum -c selection-freeze.sha256
sha256sum -c frozen.sha256
node verify-prior.mjs "$repo"
node select.mjs
sha256sum -c panel-freeze.sha256
for i in 0 1 2 3 4 5; do node imitation-run.mjs "$i" shadow; done
node audit.mjs
sha256sum -c audit-expected.sha256
sha256sum -c causal-freeze.sha256
cmp regulation-run.mjs "$reg/native-run.mjs"
cmp holdout-panel.json panel.json
for i in 0 2 3 5; do for mode in active shadow withheld; do node regulation-run.mjs "$i" "$mode" holdout; done; done
node verify.mjs
sha256sum -c expected-causal.sha256
