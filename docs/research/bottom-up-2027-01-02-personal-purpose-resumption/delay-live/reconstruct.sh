#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)";T="$(cd "$D/.."&&pwd)";L="$(realpath -m "${1:?scratch}")";PANEL="${2:?calibration|fresh}"
bash "$T/reconstruct.sh" "$L" "$PANEL"
(cd "$D/host";sha256sum -c freeze.sha256)
cp "$D/host/own-delayed-effect.mjs" "$L/work/"
(cd "$L/work";patch -p0 < "$D/host/delay-live.diff";node --check held-gesture-live-run.mjs)
