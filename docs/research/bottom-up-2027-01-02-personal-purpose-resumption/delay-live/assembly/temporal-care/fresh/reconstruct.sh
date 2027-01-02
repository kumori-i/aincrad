#!/usr/bin/env bash
set -euo pipefail
F="$(cd "$(dirname "$0")"&&pwd)";C="$(cd "$F/.."&&pwd)";L="$(realpath -m "${1:?scratch}")"
bash "$C/reconstruct.sh" "$L" fresh
(cd "$F/host";sha256sum -c freeze.sha256)
cp "$F/host/observation-pause-holdout-panel.json" "$L/work/"
(cd "$L/work";patch -p0 < "$F/host/fresh-seeds.diff";node --check held-gesture-live-run.mjs)
