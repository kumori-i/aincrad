#!/usr/bin/env bash
set -euo pipefail
A="$(cd "$(dirname "$0")"&&pwd)";D="$(cd "$A/.."&&pwd)";T="$(cd "$D/.."&&pwd)";L="$(realpath -m "${1:?scratch}")";PANEL="${2:?calibration|fresh}";i="${3:?index}";seconds="${4:-900}"
bash "$A/reconstruct.sh" "$L" "$PANEL"
cd "$L/work"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow CUSTODY_APPROACH_ARM=active RESUME_ARM=shadow PERSONAL_ARM=shadow node --max-old-space-size=2600 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
python "$D/prepare-delay-trace.py" "$raw" delay-trace.json.gz
node --max-old-space-size=2800 "$T/audit-personal.mjs" personal-audit.json delay-trace.json.gz "$L/work"
node --max-old-space-size=2800 "$D/audit-live-delay.mjs" delay-audit.json delay-trace.json.gz personal-audit.json
