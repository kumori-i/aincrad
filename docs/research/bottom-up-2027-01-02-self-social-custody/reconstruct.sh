#!/usr/bin/env bash
set -euo pipefail
N="$(cd "$(dirname "$0")"&&pwd)"; repo="$(cd "$N/../../.."&&pwd)"
D="$repo/$(cat "$N/PARENT_PATH.txt")"; L="$(realpath -m "${1:?scratch}")"; PANEL="${2:-prior}"; MODE="${3:-sensor}"
bash "$D/reconstruct.sh" "$L" new choice
W="$L/work"
if [[ "$MODE" == sensor || "$MODE" == live || "$MODE" == inquiry ]];then
 (cd "$N/host";sha256sum -c sensor-freeze.sha256)
 cmp "$W/carried-presentation.mjs" "$N/host/carried-presentation.before.mjs"
 cp "$N/host/carried-presentation.mjs" "$W/"
 (cd "$W";patch -p0 < "$N/host/native-sensor.diff";node --check held-gesture-live-run.mjs)
elif [[ "$MODE" != control ]];then exit 2;fi
if [[ "$PANEL" == fresh ]];then
 (cd "$N/host";sha256sum -c fresh-freeze.sha256)
 cp "$N/host/observation-pause-holdout-panel.json" "$W/"
 (cd "$W";patch -p0 < "$N/host/fresh-seeds.diff")
elif [[ "$PANEL" != prior ]];then exit 2;fi

if [[ "$MODE" == live || "$MODE" == inquiry ]];then
 (cd "$N/host";sha256sum -c model-freeze.sha256;sha256sum -c live-freeze.sha256)
 cp "$N/host/"{own-social-custody-relation.mjs,native-custody-relation-port.mjs} "$W/"
 (cd "$W";patch -p0 < "$N/host/native-live.diff";node --check held-gesture-live-run.mjs)
fi

if [[ "$MODE" == inquiry ]];then
 (cd "$N/host";sha256sum -c inquiry-freeze.sha256)
 cp "$N/host/tentative-observed-custody-inquiry.mjs" "$W/"
 (cd "$W";patch -p0 < "$N/host/native-inquiry.diff";node --check held-gesture-live-run.mjs)
fi
