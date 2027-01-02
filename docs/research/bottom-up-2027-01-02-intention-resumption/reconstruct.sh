#!/usr/bin/env bash
set -euo pipefail
N="$(cd "$(dirname "$0")"&&pwd)";P="$(cd "$N/../bottom-up-2027-01-02-self-social-custody"&&pwd)"
L="$(realpath -m "${1:?scratch path}")"; PANEL="${2:?calibration|fresh|no-care}"
bash "$P/approach/reconstruct.sh" "$L" holdout
W="$L/work"
(cd "$N/host";sha256sum -c freeze.sha256)
cp "$N/host/private-opportunity-intention.mjs" "$W/"
if [[ "${INITIAL_SHADOW:-0}" = 1 ]];then cp "$N/host/initial-shadow-intention.mjs" "$W/private-opportunity-intention.mjs";fi
(cd "$W"; patch -p0 < "$N/host/native-resume.diff";patch -p0 < "$N/host/fresh-seeds.diff")
if [[ "$PANEL" = fresh ]];then
 cp "$N/host/observation-pause-holdout-panel.json" "$W/"

elif [[ "$PANEL" = no-care ]];then
 cp "$P/host/observation-pause-holdout-panel.json" "$W/"
elif [[ "$PANEL" != calibration ]];then exit 2;fi
(cd "$W";node --check held-gesture-live-run.mjs;node --check source/src/controller.js;node --check source/src/discovery.js)
