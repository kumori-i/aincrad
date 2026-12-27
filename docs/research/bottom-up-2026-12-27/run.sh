#!/usr/bin/env bash
# Research-only replays. Node 24, git, patch, sha256sum; no npm install or saves.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
repo=${AINCRAD_REPO:-$(cd "$here/../../.." && pwd)}
main=9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4
previous=fa81a481ecc419dbb455f01476df7b33d991284f
phase=${1:-all}
if [[ "$phase" == all ]]; then
 lab=$(mktemp -d)
 trap 'rm -rf "$lab"' EXIT
else
 [[ $# == 2 ]] || { echo "Usage: run.sh [prepare|adaptive|routes] WORK_DIR"; exit 2; }
 lab=$(realpath -m "$2")
fi
names=(forward-custody opposite-custody route-shadow route-active motor-audit stall-curiosity)
verify_summary() {
 node --input-type=module - "$1" "$2" <<'JS'
import a from 'node:assert/strict'; import fs from 'node:fs';
const norm=(k,v)=>k==='worldId'?'<world>':v;
const r=p=>JSON.parse(JSON.stringify(JSON.parse(fs.readFileSync(p)),norm));
a.deepEqual(r(process.argv[2]),r(process.argv[3]));
console.log('Expected summary matched: '+process.argv[2]);
JS
}
prepare() {
 [[ ! -e "$lab" || -z "$(ls -A "$lab")" ]] || { echo "Choose a new empty workspace."; exit 2; }
 mkdir -p "$lab/base"
 git -C "$repo" archive "$main" src package.json | tar -x -C "$lab/base"
 cp -a "$here"/aincrad-native-* "$lab/"
 for n in "${names[@]}"; do
  (
   cd "$lab/aincrad-native-$n-20261226"
   cp -a "$lab/base" source
   (cd source; patch --batch -p1 < ../source.patch) > patch.log
   sha256sum -c source.sha256 > source-verified.log
   sha256sum -c package.sha256
   for t in verify-contract.mjs verify-custody.mjs verify-learner.mjs verify-physics.mjs verify-guards.mjs verify-rank.mjs; do
    if [[ -f "$t" ]]; then node "$t"; fi
   done
  )
 done
 # Regenerate the five no-hook controls using previously published runner.
 mkdir -p "$lab/prior"
 git -C "$repo" archive "$previous" docs/research/bottom-up-2026-12-25/native | tar -x -C "$lab/prior" --strip-components=4
 (
  cd "$lab/prior"
  cp -a "$lab/base" source
  sha256sum -c main-source.sha256 > main-verified.log
  for patchname in controller discovery; do (cd source; patch --batch -p1 < "../$patchname.patch"); done
  sha256sum -c patched-source.sha256 > patched-verified.log
  node --input-type=module - <<'JS'
import a from 'node:assert/strict'; import fs from 'node:fs';
const r=p=>JSON.parse(fs.readFileSync(p));
const panel=[...r('diagnostic-panel.json'),...r('fresh-panel.json')];
a.deepEqual(panel,r('../aincrad-native-route-shadow-20261226/panel.json'));
fs.writeFileSync('panel.json',JSON.stringify(panel,null,2)+'\n');
JS
 )
 touch "$lab/PREPARED"
}
adaptive() {
 [[ -f "$lab/PREPARED" ]]
 for n in forward-custody opposite-custody; do
  (
   cd "$lab/aincrad-native-$n-20261226"
   count=$(node -p "require('./panel.json').length")
   for ((i=0;i<count;i++)); do
    for law in stable reversed; do
     node adaptive-run.mjs "$i" active 180 "$law" > "$law-active-$i.log" 2>&1 & p1=$!
     node adaptive-run.mjs "$i" shadow 180 "$law" > "$law-shadow-$i.log" 2>&1 & p2=$!
     wait "$p1"; wait "$p2"
     echo "$n $law $i complete"
    done
   done
   node verify-holdout.mjs --active > verified.log
   verify_summary summary.json expected.json
  )
 done
 touch "$lab/ADAPTIVE_PASSED"
}
routes() {
 [[ -f "$lab/PREPARED" ]]
 mkdir -p "$lab/aincrad-native-active-20261225" "$lab/aincrad-native-fresh-20261225"
 (
  cd "$lab/prior"
  for i in 0 1 2 3 4; do
   node active-run.mjs "$i" native 180 > "native-$i.log" 2>&1
   if ((i<2)); then cp "native-$i.json" "../aincrad-native-active-20261225/native-$i.json"
   else cp "native-$i.json" "../aincrad-native-fresh-20261225/native-$((i-2)).json"; fi
   echo "No-hook control $i complete"
  done
 )
 (
  cd "$lab/aincrad-native-route-shadow-20261226"
  for i in 0 1 2 3 4; do
   node route-run.mjs "$i" > "route-$i.log" 2>&1
   echo "Route audit $i complete"
  done
  node verify.mjs > verified.log
  verify_summary summary.json expected.json
 )
 (
  cd "$lab/aincrad-native-route-active-20261226"
  for i in 0 1 2 3 4; do
   node route-run.mjs "$i" active > "active-$i.log" 2>&1 & p1=$!
   node route-run.mjs "$i" shadow > "shadow-$i.log" 2>&1 & p2=$!
   wait "$p1"; wait "$p2"
   echo "Route active/shadow $i complete"
  done
  node verify.mjs > verified.log
  verify_summary summary.json expected.json
 )
 (
  cd "$lab/aincrad-native-motor-audit-20261226"
  node route-run.mjs 0 active > active-0.log 2>&1
  for i in 2 4; do
   node route-run.mjs "$i" active > "active-$i.log" 2>&1 & p1=$!
   node route-run.mjs "$i" shadow > "shadow-$i.log" 2>&1 & p2=$!
   wait "$p1"; wait "$p2"
   echo "Motor audit $i complete"
  done
  node verify.mjs > verified.log
  verify_summary summary.json expected.json
 )
 (
  cd "$lab/aincrad-native-stall-curiosity-20261226"
  for i in 0 2 4; do
   node route-run.mjs "$i" active > "active-$i.log" 2>&1 & p1=$!
   node route-run.mjs "$i" shadow > "shadow-$i.log" 2>&1 & p2=$!
   wait "$p1"; wait "$p2"
   echo "Stall curiosity $i complete"
  done
  node verify.mjs > verified.log
  node verify-continuation.mjs > continuation-verified.log
  verify_summary summary.json expected.json
  verify_summary continuation.json expected-continuation.json
 )
 touch "$lab/ROUTES_PASSED"
}
case "$phase" in
 prepare) prepare;;
 adaptive) adaptive;;
 routes) routes;;
 all) prepare; adaptive; routes; echo 'ALL 63 RESEARCH SIMULATIONS PASSED';;
 *) echo "Unrecognized phase." >&2; exit 2;;
esac
