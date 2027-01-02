#!/usr/bin/env bash
set -euo pipefail
L="$(cd "$(dirname "$0")"&&pwd)";S="$(cd "$L/.."&&pwd)";T="$(cd "$S/.."&&pwd)";A="$T/delay-live/assembly";R="$(realpath -m "${1:?scratch}")";PANEL="${2:?calibration|fresh}"
bash "$A/reconstruct.sh" "$R" "$PANEL"
(cd "$L/host";sha256sum -c freeze.sha256)
cp "$L/host/visible-delayed-relief.mjs" "$L/host/visible-relief-continuity.mjs" "$R/work/"
(cd "$R/work";patch -p0 < "$L/host/social-relief-live.diff";node --check held-gesture-live-run.mjs;node --check native-genome-port.mjs)
