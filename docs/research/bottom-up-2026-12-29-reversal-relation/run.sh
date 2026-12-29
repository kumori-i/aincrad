#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c MANIFEST.sha256
sha256sum -c frozen.sha256
node guards.mjs ../bottom-up-2026-12-29-mixed-relation
node run.mjs
sha256sum -c expected.sha256
