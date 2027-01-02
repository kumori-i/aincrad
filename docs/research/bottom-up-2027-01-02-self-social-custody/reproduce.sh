#!/usr/bin/env bash
set -euo pipefail
N="$(cd "$(dirname "$0")"&&pwd)";L="$(realpath -m "${1:?scratch}")";panel="${2:?prior|fresh}";i="${3:?index}";seconds="${4:-1800}";mode="${5:-sensor}";arm="${6:-shadow}"
bash "$N/reconstruct.sh" "$L" "$panel" "$mode"
cd "$L/work"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow CUSTODY_INQUIRY_ARM="$arm" node --max-old-space-size=3800 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
if [[ "$mode" != control ]];then
 raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
 python "$N/prepare-custody-trace.py" "$raw" custody-trace.json.gz
 node --max-old-space-size=3800 "$N/replay-custody-relation.mjs" relations.json.gz custody-trace.json.gz
 node --max-old-space-size=3800 "$N/audit-custody-relation.mjs" audit.json custody-trace.json.gz relations.json.gz
 node --max-old-space-size=3800 "$N/screen-custody-inquiry.mjs" choice-screen.json.gz custody-trace.json.gz relations.json.gz "$L/work"
fi
