#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c MANIFEST.sha256
p=../bottom-up-2026-12-30-travel-retention
for f in chain-memory.mjs context-novelty.mjs relation-evidence.mjs relation-learner.mjs selective-curiosity.mjs travel-proof.mjs travel-world.mjs guards.mjs expected-first.json; do cmp "$f" "$p/$f"; done
node guards.mjs
node choice-guards.mjs
node run.mjs results-final.json
sha256sum -c expected.sha256
