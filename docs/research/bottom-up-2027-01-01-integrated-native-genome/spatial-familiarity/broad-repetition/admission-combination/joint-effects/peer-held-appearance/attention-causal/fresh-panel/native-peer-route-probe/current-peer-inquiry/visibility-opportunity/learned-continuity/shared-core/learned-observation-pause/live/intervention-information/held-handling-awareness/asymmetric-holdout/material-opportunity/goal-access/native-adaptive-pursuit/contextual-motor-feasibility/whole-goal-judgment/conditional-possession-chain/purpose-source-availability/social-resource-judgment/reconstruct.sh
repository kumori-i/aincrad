#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)"
L="$(realpath -m "${1:?scratch directory}")"; P="${2:?prior|fresh|further}";LIVE="${3:-no-live}"
case "$P" in prior|fresh) base="$P";;further) base=fresh;;*) exit 2;;esac
bash "$D/../reconstruct.sh" "$L" resource-availability "$base"
W="$L/work"
if [[ "$P" == further ]];then
  (cd "$D/extent-host";sha256sum -c freeze.sha256)
  cmp "$W/held-handling-presentation.mjs" "$D/extent-host/held-handling-presentation.before.mjs"
  cp "$D/extent-host/"{held-handling-presentation.mjs,observation-pause-holdout-panel.json,test-outline.mjs} "$W/"
  (cd "$W";patch -p0 < "$D/extent-host/holdout-seeds.diff";EXTENT_ARM=visible node test-outline.mjs)
fi
if [[ "$LIVE" == live || "$LIVE" == calibrated || "$LIVE" == causal ]];then
  (cd "$D/live-host";sha256sum -c freeze.sha256)
  cp "$D/live-host/"{private-peer-resource-judgment.mjs,native-peer-resource-port.mjs,test-native-peer-resource-port.mjs} "$W/"
  (cd "$W";patch -p0 < "$D/live-host/native-live.diff";node test-native-peer-resource-port.mjs)
  if [[ "$LIVE" == calibrated || "$LIVE" == causal ]];then
    (cd "$D/calibrated-live-host";sha256sum -c freeze.sha256)
    cp "$D/calibrated-live-host/"{private-peer-resource-judgment.mjs,own-resource-expert-arbitration.mjs,native-peer-resource-port.mjs,test-native-peer-resource-port.mjs} "$W/"
    (cd "$W";node test-native-peer-resource-port.mjs)
  fi
  if [[ "$LIVE" == causal ]];then
    (cd "$D/causal-social-host";sha256sum -c freeze.sha256)
    cp "$D/causal-social-host/"{native-peer-resource-port.mjs,tentative-peer-resource-alternative.mjs,test-tentative-alternative.mjs} "$W/"
    (cd "$W";patch -p0 < "$D/causal-social-host/causal-social.diff";node test-tentative-alternative.mjs)
  fi
elif [[ "$LIVE" != no-live ]];then exit 2
fi
cd "$W";node --check held-gesture-live-run.mjs
echo "$W"
