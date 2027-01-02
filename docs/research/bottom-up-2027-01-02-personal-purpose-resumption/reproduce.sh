#!/usr/bin/env bash
set -euo pipefail
T="$(cd "$(dirname "$0")"&&pwd)";L="$(realpath -m "${1:?scratch}")";PANEL="${2:?calibration|fresh}";i="${3:?index}";arm="${4:-shadow}";seconds="${5:-900}"
bash "$T/reconstruct.sh" "$L" "$PANEL"
cd "$L/work"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow CUSTODY_APPROACH_ARM="${CUSTODY_APPROACH_ARM:-active}" RESUME_ARM=shadow PERSONAL_ARM="$arm" node --max-old-space-size=2900 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
python "$T/prepare-personal-trace.py" "$raw" personal-trace.json.gz
node --max-old-space-size=2900 "$T/audit-personal.mjs" personal-audit.json personal-trace.json.gz "$L/work"
