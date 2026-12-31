#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
reg="$repo/docs/research/bottom-up-2026-12-30-native-regulation"
typed="$repo/docs/research/bottom-up-2026-12-30-native-custody"
hold="$repo/docs/research/bottom-up-2026-12-31-native-holdout"
for pkg in "$here" "$base" "$ret" "$reg" "$typed" "$hold"; do (cd "$pkg"; sha256sum -c MANIFEST.sha256); done
lab="$(mktemp -d)"
trap 'rm -rf "$lab"' EXIT
mkdir "$lab/native-holdout" "$lab/native-arbitration"
cd "$lab/native-holdout"
cp "$base/"* .
cp "$ret/"*.mjs .
cp "$reg/decision-regulation.mjs" .
for f in typed-outcome.mjs paid-receipt.mjs custody-opportunity.mjs; do cp "$typed/$f" .; done
cp "$hold/"*.mjs "$hold/"*.json "$hold/"*.sha256 .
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
node regulation-run.mjs 0 active holdout
cp ./*.mjs "$lab/native-arbitration/"
cd "$lab/native-arbitration"
cp "$here/"*.mjs "$here/"*.json "$here/"*.sha256 .
ln -s ../native-holdout/source source
cmp conflict-panel.json ../native-holdout/panel.json
sha256sum -c frozen.sha256
for m in active pressure withheld shadow; do node native-run.mjs 0 "$m" conflict; done
node verify-arbitration.mjs
sha256sum -c expected.sha256
