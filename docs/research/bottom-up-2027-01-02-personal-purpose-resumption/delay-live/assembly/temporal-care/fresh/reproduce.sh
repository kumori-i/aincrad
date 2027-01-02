#!/usr/bin/env bash
set -euo pipefail
F="$(cd "$(dirname "$0")"&&pwd)";C="$(cd "$F/.."&&pwd)";A="$(cd "$C/.."&&pwd)";D="$(cd "$A/.."&&pwd)";T="$(cd "$D/.."&&pwd)";L="$(realpath -m "${1:?scratch}")";i="${2:?index 0 or 1}";arm="${3:-shadow}";seconds="${4:-1800}"
bash "$F/reconstruct.sh" "$L"
cd "$L/work"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow CUSTODY_APPROACH_ARM=active RESUME_ARM=shadow PERSONAL_ARM=shadow TEMPORAL_CARE_ARM="$arm" node --max-old-space-size=2800 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
python "$C/prepare-care-trace.py" "$raw" care-trace.json.gz
node --max-old-space-size=2800 "$T/audit-personal.mjs" personal-audit.json care-trace.json.gz "$L/work"
node --max-old-space-size=2800 "$D/audit-live-delay.mjs" delay-audit.json care-trace.json.gz personal-audit.json
node --max-old-space-size=2800 "$C/audit-care.mjs" temporal-care-audit.json care-trace.json.gz
