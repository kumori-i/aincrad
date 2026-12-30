#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sha256sum -c MANIFEST.sha256
sha256sum -c preregister.sha256
node guards.mjs
node run.mjs results-final.json
sha256sum -c expected.sha256
