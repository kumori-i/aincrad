#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c MANIFEST.sha256
sha256sum -c frozen.sha256
p=../bottom-up-2026-12-29-selective-curiosity
for f in relation-evidence.mjs relation-learner.mjs selective-curiosity.mjs; do cmp "$f" "$p/$f"; done
v=$(mktemp);trap 'rm -f "$v"' EXIT
{ diff -u --label parent/chain-memory.mjs --label research/chain-memory.mjs "$p/chain-memory.mjs" chain-memory.mjs || test "$?" = 1
  diff -u --label parent/context-novelty.mjs --label research/context-novelty.mjs "$p/context-novelty.mjs" context-novelty.mjs || test "$?" = 1; } > "$v"
cmp retention.patch "$v"
node guards.mjs
node run.mjs results-final.json
sha256sum -c expected.sha256
