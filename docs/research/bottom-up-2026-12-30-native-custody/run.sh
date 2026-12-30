#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
fresh="$repo/docs/research/bottom-up-2026-12-28-deferred"
reg="$repo/docs/research/bottom-up-2026-12-30-native-regulation"
for pkg in "$here" "$base" "$ret" "$fresh" "$reg"; do (cd "$pkg"; sha256sum -c MANIFEST.sha256); done
lab="$(mktemp -d)"
trap 'rm -rf "$lab"' EXIT
mkdir "$lab/social" "$lab/fresh" "$lab/native-curiosity" "$lab/typed-outcome"
cp "$base/"* "$lab/social/"
cp "$ret/"*.mjs "$lab/social/"
cd "$lab/social"
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source; patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256
sha256sum -c package.sha256
cp ./*.mjs "$lab/fresh/"
cp "$fresh/panel.json" "$lab/fresh/"
ln -s ../social/source "$lab/fresh/source"
for i in 0 1 2 3 4; do node imitation-run.mjs "$i" shadow; done
cd "$lab/fresh"
for i in 0 1 2 3; do node imitation-run.mjs "$i" shadow; done
cp "$lab/social/"*.mjs "$lab/native-curiosity/"
cp "$reg/"*.mjs "$reg/"*.json "$reg/"*.sha256 "$lab/native-curiosity/"
cd "$lab/native-curiosity"
ln -s ../social/source source
sha256sum -c frozen.sha256
node audit.mjs
sha256sum -c audit-expected.sha256
node --input-type=module -e 'import fs from "node:fs";for(const r of JSON.parse(fs.readFileSync("audit-results.json")).runs)if(r.gates.length)console.log(r.dir+" "+r.i)' > gates.txt
while read -r panel i; do for mode in active shadow withheld; do node native-run.mjs "$i" "$mode" "$panel"; done; done < gates.txt
node verify-regulation.mjs
sha256sum -c expected.sha256
cp "$lab/social/"*.mjs "$lab/typed-outcome/"
cp "$reg/decision-regulation.mjs" "$lab/typed-outcome/"
cp "$here/"*.mjs "$here/"*.json "$here/"*.sha256 "$lab/typed-outcome/"
cd "$lab/typed-outcome"
ln -s ../social/source source
sha256sum -c frozen.sha256
node audit.mjs
sha256sum -c audit-expected.sha256
node guards.mjs
node --input-type=module -e 'import fs from "node:fs";for(const r of JSON.parse(fs.readFileSync("results.json")).runs)if(r.kind==="ordinary-shadow"&&r.offers.length)console.log(r.dir+" "+r.i)' > gates.txt
while read -r panel i; do for mode in active shadow withheld; do node native-run.mjs "$i" "$mode" "$panel"; done; done < gates.txt
node verify.mjs
sha256sum -c expected.sha256
