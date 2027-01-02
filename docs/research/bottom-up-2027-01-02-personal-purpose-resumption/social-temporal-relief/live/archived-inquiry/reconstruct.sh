#!/usr/bin/env bash
set -euo pipefail
C="$(cd "$(dirname "$0")"&&pwd)";L="$(cd "$C/.."&&pwd)";R="$(realpath -m "${1:?scratch}")";PANEL="${2:?calibration|fresh}"
bash "$L/reconstruct.sh" "$R" "$PANEL"
(cd "$C/host";sha256sum -c freeze.sha256)
cp "$C"/host/{private-hypothesis-archive,private-hypothesis-assembly,archived-relief-inquiry}.mjs "$R/work/"
(cd "$R/work";patch -p0 < "$C/host/archive-inquiry.diff";node --check held-gesture-live-run.mjs;node --check native-genome-port.mjs)
