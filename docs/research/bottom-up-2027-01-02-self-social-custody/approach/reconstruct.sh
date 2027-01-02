#!/usr/bin/env bash
set -euo pipefail
H="$(cd "$(dirname "$0")"&&pwd)";N="$(cd "$H/.."&&pwd)"
L="$(realpath -m "${1:?scratch}")";PANEL="${2:-calibration}"
bash "$N/reconstruct.sh" "$L" fresh live
W="$L/work"
(cd "$H/host";sha256sum -c route-freeze.sha256)
cp "$H/host/tentative-observed-custody-approach.mjs" "$W/"
(cd "$W";patch -p0 < "$H/host/native-route.diff";node --check held-gesture-live-run.mjs;node --check source/src/discovery.js;node --check source/src/controller.js)
if [[ "$PANEL" == holdout ]];then
 (cd "$H/host";sha256sum -c holdout-freeze.sha256)
 cp "$H/host/observation-pause-holdout-panel.json" "$W/"
 (cd "$W";patch -p0 < "$H/host/holdout-seeds.diff")
elif [[ "$PANEL" != calibration ]];then exit 2;fi
