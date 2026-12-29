#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c MANIFEST.sha256
sha256sum -c frozen.sha256
for f in chain-world.mjs chain-memory.mjs relation-evidence.mjs relation-learner.mjs optional-menu.mjs; do cmp "$f" "../bottom-up-2026-12-29-linked-relation/$f"; done
cmp mixed-world.mjs ../bottom-up-2026-12-29-mixed-relation/mixed-world.mjs
node guards.mjs
node run.mjs
sha256sum -c expected.sha256
