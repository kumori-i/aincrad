#!/usr/bin/env bash
set -euo pipefail
H="$(cd "$(dirname "$0")"&&pwd)";N="$(cd "$H/.."&&pwd)"
L="$(realpath -m "${1:?scratch}")";P="${2:?calibration|holdout}";i="${3:?index}";arm="${4:-shadow}"
bash "$H/reconstruct.sh" "$L" "$P"
cd "$L/work"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow CUSTODY_APPROACH_ARM="$arm" node --max-old-space-size=3800 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
python "$N/prepare-custody-trace.py" "$raw" custody-trace.json.gz
node --max-old-space-size=3800 "$N/replay-custody-relation.mjs" relations.json.gz custody-trace.json.gz
node --max-old-space-size=3800 "$N/audit-custody-relation.mjs" audit.json custody-trace.json.gz relations.json.gz
node --max-old-space-size=3800 "$H/screen-approach.mjs" route-screen.json.gz custody-trace.json.gz relations.json.gz "$L/work"
