#!/usr/bin/env bash
set -euo pipefail
T="$(cd "$(dirname "$0")"&&pwd)";N="$(cd "$T/../bottom-up-2027-01-02-intention-resumption"&&pwd)"
L="$(realpath -m "${1:?scratch path}")";PANEL="${2:?calibration|fresh}"
bash "$N/reconstruct.sh" "$L" "$PANEL"
W="$L/work"
(cd "$T/host";sha256sum -c freeze.sha256)
cp "$T"/host/{private-personal-purpose,opportunity-feasibility-appraisal,body-relevance,own-readiness,body-chain-memory,native-readiness-port}.mjs "$W/"
(cd "$W";patch -p0 < "$T/host/fresh-seeds.diff";patch -p0 < "$T/host/personal-purpose.diff")
if [[ "$PANEL" = fresh ]];then cp "$T/host/observation-pause-holdout-panel.json" "$W/";fi
(cd "$W";node --check held-gesture-live-run.mjs;node --check source/src/discovery.js)
