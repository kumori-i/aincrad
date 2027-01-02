#!/usr/bin/env bash
set -euo pipefail
A="$(cd "$(dirname "$0")"&&pwd)";D="$(cd "$A/.."&&pwd)";L="$(realpath -m "${1:?scratch}")";PANEL="${2:?calibration|fresh}"
bash "$D/reconstruct.sh" "$L" "$PANEL"
(cd "$A/host";sha256sum -c freeze.sha256)
cp "$A/host/own-delayed-effect-assembly.mjs" "$L/work/"
(cd "$L/work";patch -p0 < "$A/host/assembly.diff";node --check held-gesture-live-run.mjs;node --check native-genome-port.mjs)
