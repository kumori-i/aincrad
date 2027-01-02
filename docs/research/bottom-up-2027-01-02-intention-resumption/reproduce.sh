#!/usr/bin/env bash
set -euo pipefail
N="$(cd "$(dirname "$0")"&&pwd)";L="$(realpath -m "${1:?scratch path}")";PANEL="${2:?calibration|fresh}";i="${3:?index}";arm="${4:-shadow}"
bash "$N/reconstruct.sh" "$L" "$PANEL"
cd "$L/work"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow CUSTODY_APPROACH_ARM=active RESUME_ARM="$arm" node --max-old-space-size=2800 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
python "$N/prepare-intention-trace.py" "$raw" intention-trace.json.gz
node --max-old-space-size=2800 "$N/audit-intention.mjs" intention-audit.json intention-trace.json.gz
