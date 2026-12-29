#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c MANIFEST.sha256
sha256sum -c frozen.sha256
for f in chain-memory.mjs chain-world.mjs context-novelty.mjs mixed-world.mjs optional-menu.mjs relation-evidence.mjs relation-learner.mjs; do cmp "$f" "../bottom-up-2026-12-29-context-novelty/$f"; done
node guards.mjs
AINCRAD_DNA_PORTABLE=1 node run.mjs
sha256sum -c expected.sha256
