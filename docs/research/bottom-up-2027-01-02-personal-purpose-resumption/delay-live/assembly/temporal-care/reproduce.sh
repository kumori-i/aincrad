#!/usr/bin/env bash
set -euo pipefail
C="$(cd "$(dirname "$0")"&&pwd)";A="$(cd "$C/.."&&pwd)";D="$(cd "$A/.."&&pwd)";T="$(cd "$D/.."&&pwd)";L="$(realpath -m "${1:?scratch}")";PANEL="${2:?calibration|fresh}";i="${3:?index}";arm="${4:?active|memory-withheld}";seconds="${5:-900}"
bash "$C/reconstruct.sh" "$L" "$PANEL"
cd "$L/work"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow CUSTODY_APPROACH_ARM=active RESUME_ARM=shadow PERSONAL_ARM=shadow TEMPORAL_CARE_ARM="$arm" node --max-old-space-size=2400 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
python "$C/prepare-care-trace.py" "$raw" care-trace.json.gz
node --max-old-space-size=2800 "$T/audit-personal.mjs" personal-audit.json care-trace.json.gz "$L/work"
node --max-old-space-size=2800 "$D/audit-live-delay.mjs" delay-audit.json care-trace.json.gz personal-audit.json
node --max-old-space-size=2800 "$C/audit-care.mjs" temporal-care-audit.json care-trace.json.gz
