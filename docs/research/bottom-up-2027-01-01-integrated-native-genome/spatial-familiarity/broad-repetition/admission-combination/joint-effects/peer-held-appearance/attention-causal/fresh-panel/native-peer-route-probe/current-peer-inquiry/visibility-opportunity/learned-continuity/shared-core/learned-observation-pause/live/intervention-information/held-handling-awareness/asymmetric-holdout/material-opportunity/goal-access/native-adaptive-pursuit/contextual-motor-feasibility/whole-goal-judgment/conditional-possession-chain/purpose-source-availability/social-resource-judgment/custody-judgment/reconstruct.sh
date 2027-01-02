#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)"
L="$(realpath -m "${1:?scratch}")";P="${2:?prior|fresh|further|new}";MODE="${3:-shadow}"
case "$P" in prior|fresh|further) panel="$P";;new)panel=further;;*)exit 2;;esac
bash "$D/../reconstruct.sh" "$L" "$panel" causal
W="$L/work"
if [[ "$P" == new ]];then
 (cd "$D/host";sha256sum -c fresh-freeze.sha256)
 cp "$D/host/observation-pause-holdout-panel.json" "$W/"
 (cd "$W";patch -p0 < "$D/host/fresh-seeds.diff")
fi
if [[ "$MODE" == live || "$MODE" == choice ]];then
 (cd "$D/host";sha256sum -c live-freeze.sha256)
 cp "$D/host/"{native-social-access-port.mjs,own-social-access-expectation.mjs} "$W/"
 (cd "$W";patch -p0 < "$D/host/live-shadow.diff";node --check held-gesture-live-run.mjs)
elif [[ "$MODE" != shadow ]];then exit 2;fi
if [[ "$MODE" == choice ]];then
 (cd "$D/host";sha256sum -c choice-freeze.sha256)
 cp "$D/host/tentative-social-access-alternative.mjs" "$W/"
 (cd "$W";patch -p0 < "$D/host/choice.diff";node --check held-gesture-live-run.mjs)
fi
