#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../../.." && pwd)
lab=$(mktemp -d)
trap 'rm -rf "$lab"' EXIT
echo "Running research in temporary source copies; checkout and saves unchanged."
for name in adaptive curiosity connection prospective rooms; do
 cp -a "$here/$name" "$lab/$name"
 (
  cd "$lab/$name"
  for test in verify-*.mjs; do node "$test"; done
  node run.mjs > run.log
  printf '%s  results.json\n' "$(cat expected.sha256)" | sha256sum -c -
  echo "REPLAY PASSED: $name"
 )
done
cp -a "$here/native" "$lab/native"
cd "$lab/native"
mkdir source
cp -a "$root/src" "$root/package.json" source/
sha256sum -c main-source.sha256 > source-verified.txt
for patch in controller discovery; do (cd source; patch -p1 < "../$patch.patch"); done
sha256sum -c patched-source.sha256 > patched-source-verified.txt
node select-panel.mjs > selection.log
node --input-type=module - <<'JS'
import a from 'node:assert/strict'; import fs from 'node:fs';
const r=p=>JSON.parse(fs.readFileSync(p));
a.deepEqual(r('panel.json'),r('fresh-panel.json'));
fs.writeFileSync('panel.json',JSON.stringify([...r('diagnostic-panel.json'),...r('fresh-panel.json')],null,2)+'\n');
JS
for i in 0 1 2 3 4; do
 pids=()
 for arm in native shadow active; do
  node active-run.mjs "$i" "$arm" 180 > "$arm-$i.log" 2>&1 & pids+=("$!")
 done
 for pid in "${pids[@]}"; do wait "$pid" || { cat ./*.log; exit 1; }; done
 echo "Completed native trio $i"
done
node verify-evidence-guards.mjs
node verify-shadow-guards.mjs
node verify-active.mjs > verified.log
node --input-type=module - <<'JS'
import a from 'node:assert/strict'; import fs from 'node:fs';
const r=p=>JSON.parse(fs.readFileSync(p));
a.deepEqual(r('summary.json'),r('expected.json'));
console.log('REPLAY PASSED: all 15 native simulations, 29 matched checks, three causal successes and two no-opportunity sites');
JS
echo "ALL RESEARCH REPLAYS PASSED"
