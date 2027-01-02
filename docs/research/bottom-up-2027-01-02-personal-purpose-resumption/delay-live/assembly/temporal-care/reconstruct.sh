#!/usr/bin/env bash
set -euo pipefail
C="$(cd "$(dirname "$0")"&&pwd)";A="$(cd "$C/.."&&pwd)";L="$(realpath -m "${1:?scratch}")";PANEL="${2:?calibration|fresh}"
bash "$A/reconstruct.sh" "$L" "$PANEL"
(cd "$C/host";sha256sum -c freeze.sha256)
cp "$C/host/temporal-care-alternative.mjs" "$L/work/"
(cd "$L/work";patch -p0 < "$C/host/temporal-care.diff";node --check held-gesture-live-run.mjs;node --check source/src/discovery.js;node --check source/src/controller.js)
