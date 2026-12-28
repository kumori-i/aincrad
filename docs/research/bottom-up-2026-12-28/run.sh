#!/usr/bin/env bash
# Research-only replay in a temporary directory; no live game or saves.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=$(cd "$here/../../.." && pwd)
(cd "$here"; sha256sum -c MANIFEST.sha256 >/dev/null)
lab=$(mktemp -d)
trap 'rm -rf "$lab"' EXIT
cp -a "$here/"*.mjs "$here/"*.json "$here/"*.sha256 "$here/"*.patch "$lab/"
cd "$lab"
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json |tar -x -C source
(cd source; patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256 > source-verified.log
sha256sum -c package.sha256
node verify-guards.mjs
for i in 0 1 2 3 4; do
 node route-run.mjs "$i" > route-$i.log 2>&1 & p1=$!
 node imitation-run.mjs "$i" shadow > shadow-$i.log 2>&1 & p2=$!
 wait "$p1"; wait "$p2"
 node imitation-run.mjs "$i" active > active-$i.log 2>&1 & p1=$!
 node imitation-run.mjs "$i" masked > masked-$i.log 2>&1 & p2=$!
 wait "$p1"; wait "$p2"
 node verify-direct.mjs "$i"
 cmp "summary-$i.json" "expected-direct-$i.json"
done
node verify-observation.mjs
sha256sum -c expected-observation.sha256
echo 'All 20 native simulations and observation/recognition replays passed.'
