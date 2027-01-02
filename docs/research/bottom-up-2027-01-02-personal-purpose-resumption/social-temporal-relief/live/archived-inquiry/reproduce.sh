#!/usr/bin/env bash
set -euo pipefail
C="$(cd "$(dirname "$0")"&&pwd)";L="$(cd "$C/.."&&pwd)";S="$(cd "$L/.."&&pwd)";T="$(cd "$S/.."&&pwd)";R="$(realpath -m "${1:?scratch}")";PANEL="${2:?calibration|fresh}";i="${3:?index}";arm="${4:?active|memory-withheld|shadow}";seconds="${5:-900}"
bash "$C/reconstruct.sh" "$R" "$PANEL"
cd "$R/work"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow CUSTODY_APPROACH_ARM=active RESUME_ARM=shadow PERSONAL_ARM=shadow ARCHIVED_RELIEF_ARM="$arm" node --max-old-space-size=2600 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
python "$C/prepare-archive-trace.py" "$raw" archive-trace.json.gz
node --max-old-space-size=2800 "$T/audit-personal.mjs" personal-audit.json archive-trace.json.gz "$R/work"
node --max-old-space-size=2800 "$S/audit-native-pose.mjs" pose-audit.json archive-trace.json.gz
node --max-old-space-size=2800 "$L/audit-live-social.mjs" social-live-audit.json archive-trace.json.gz pose-audit.json personal-audit.json
node --max-old-space-size=2800 "$C/audit-archive.mjs" archive-audit.json archive-trace.json.gz "$R/work"
