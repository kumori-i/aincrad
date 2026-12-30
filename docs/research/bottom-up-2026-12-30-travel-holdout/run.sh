#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c MANIFEST.sha256
sha256sum -c preregister.sha256
p=../bottom-up-2026-12-30-travel-continuation
a=../bottom-up-2026-12-30-travel-retention
for f in chain-memory.mjs context-novelty.mjs relation-evidence.mjs relation-learner.mjs selective-curiosity.mjs travel-proof.mjs travel-world.mjs guards.mjs choice.mjs choice-guards.mjs; do cmp "$f" "$p/$f"; done
sed 's/seed=6001;seed<=6064/seed=7001;seed<=7064/' "$a/run.mjs" | cmp - audit.mjs
sed 's/seed=6001;seed<=6064/seed=7001;seed<=7064/' "$p/run.mjs" | cmp - run.mjs
node guards.mjs
node choice-guards.mjs
node audit.mjs audit-results.json
sha256sum -c audit-expected.sha256
v=$(mktemp);trap 'rm -f "$v"' EXIT
node extract-first.mjs audit-results.json "$v"
cmp expected-first.json "$v"
node run.mjs results-final.json
sha256sum -c expected.sha256
