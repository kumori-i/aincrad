#!/usr/bin/env bash
set -euo pipefail
P="$(cd "$(dirname "$0")"&&pwd)";T="$(cd "$P/../.."&&pwd)";C="$T/delay-live/assembly/temporal-care";L="$(realpath -m "${1:?scratch}")"
bash "$C/reconstruct.sh" "$L" fresh
(cd "$P/host";sha256sum -c freeze.sha256)
(cd "$P/..";sha256sum -c prospective/analysis-freeze.sha256)
cp "$P/host/observation-pause-holdout-panel.json" "$L/work/"
(cd "$L/work";patch -p0 < "$P/host/fresh-seeds.diff";node --check held-gesture-live-run.mjs)
