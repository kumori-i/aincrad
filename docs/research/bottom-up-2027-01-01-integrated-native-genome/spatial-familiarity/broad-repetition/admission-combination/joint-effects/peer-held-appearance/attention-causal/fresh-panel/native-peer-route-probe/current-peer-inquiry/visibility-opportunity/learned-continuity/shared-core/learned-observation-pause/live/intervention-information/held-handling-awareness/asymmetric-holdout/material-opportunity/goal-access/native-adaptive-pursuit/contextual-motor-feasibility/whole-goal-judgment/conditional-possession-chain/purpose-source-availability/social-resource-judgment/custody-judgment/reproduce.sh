#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)"
L="$(realpath -m "${1:?scratch}")";P="${2:?prior|new}";i="${3:?index}";seconds="${4:-1800}";MODE="${5:-shadow}";A="${6:-shadow}";S="${7:-shadow}"
bash "$D/reconstruct.sh" "$L" "$P" "$MODE"
cd "$L/work"
extent=withheld;[[ "$P" == new ]]&&extent=visible
EXTENT_ARM="$extent" AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM="$S" SOCIAL_ACCESS_ARM="$A" node --max-old-space-size=3800 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
python "$D/prepare-access-trace.py" "$raw" access-trace.json.gz
node --max-old-space-size=3800 "$D/replay-social-access.mjs" access-proof.json.gz access-trace.json.gz
node --max-old-space-size=3800 "$D/audit-social-access.mjs" access-audit.json access-trace.json.gz access-proof.json.gz
node --max-old-space-size=3800 "$D/screen-native-choices.mjs" choice-screen.json.gz access-trace.json.gz access-proof.json.gz "$L/work"
node --max-old-space-size=3800 "$D/../replay-social-resource.mjs" depletion-proof.json.gz access-trace.json.gz
node --max-old-space-size=3800 "$D/../calibrate-own-resource-experts.mjs" depletion-experts.json.gz depletion-proof.json.gz
