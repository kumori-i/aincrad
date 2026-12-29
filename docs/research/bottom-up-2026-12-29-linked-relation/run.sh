#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c MANIFEST.sha256
sha256sum -c frozen.sha256
for f in relation-evidence.mjs relation-learner.mjs optional-menu.mjs; do cmp "$f" "../bottom-up-2026-12-29-reversal-relation/$f"; done
node guards.mjs
node run.mjs results-final.json
node audit.mjs > audit-strict.json
sha256sum -c expected.sha256
