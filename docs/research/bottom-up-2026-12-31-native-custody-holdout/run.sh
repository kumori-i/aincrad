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
mkdir "$lab/native-holdout" "$lab/native-custody-holdout"
cp "$base/"* "$lab/native-holdout/"
cp "$ret/"*.mjs "$lab/native-holdout/"
cp "$reg/decision-regulation.mjs" "$lab/native-holdout/"
for f in typed-outcome.mjs paid-receipt.mjs custody-opportunity.mjs; do cp "$typed/$f" "$lab/native-holdout/"; done
cp "$hold/"*.mjs "$hold/"*.json "$hold/"*.sha256 "$lab/native-holdout/"
cd "$lab/native-holdout"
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
cp ./*.mjs results.json "$lab/native-custody-holdout/"
cp "$here/"*.mjs "$here/"*.json "$here/"*.sha256 "$lab/native-custody-holdout/"
cd "$lab/native-custody-holdout"
ln -s ../native-holdout/source source
sha256sum -c frozen.sha256
sha256sum -c audit-expected.sha256
cmp custody-run.mjs "$typed/native-run.mjs"
cmp holdout-panel.json ../native-holdout/panel.json
node --input-type=module -e 'import fs from "node:fs";for(const r of JSON.parse(fs.readFileSync("results.json")).runs)if(r.kind==="fresh-shadow"&&r.offers.length)console.log(r.i)' > gates.txt
while read -r i; do for mode in active shadow withheld; do node custody-run.mjs "$i" "$mode" holdout; done; done < gates.txt
node verify-custody.mjs
sha256sum -c expected.sha256
