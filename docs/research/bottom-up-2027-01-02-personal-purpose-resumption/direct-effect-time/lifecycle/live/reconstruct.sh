#!/usr/bin/env bash
set -euo pipefail
N="$(cd "$(dirname "$0")"&&pwd)";E="$(cd "$N/../.."&&pwd)";P="$E/prospective";L="$(realpath -m "${1:?scratch}")"
bash "$P/reconstruct.sh" "$L"
(cd "$N/host";sha256sum -c freeze.sha256)
(cd "$N";sha256sum -c analysis-freeze.sha256)
cp "$N"/host/*.mjs "$L/work/"
(cd "$L/work";patch -p0 < "$N/host/native-live.diff";node --check native-timing-reliability-bridge.mjs;node --check native-genome-port.mjs;node --check held-gesture-live-run.mjs)
