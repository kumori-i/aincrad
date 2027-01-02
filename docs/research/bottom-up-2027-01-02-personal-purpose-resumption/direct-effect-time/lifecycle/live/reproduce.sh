#!/usr/bin/env bash
set -euo pipefail
N="$(cd "$(dirname "$0")"&&pwd)";L="$(realpath -m "${1:?scratch}")"
bash "$N/reconstruct.sh" "$L"
cd "$L/work"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow CUSTODY_APPROACH_ARM=active RESUME_ARM=shadow PERSONAL_ARM=shadow TEMPORAL_CARE_ARM=shadow node --max-old-space-size=2800 held-gesture-live-run.mjs 0 admission-active observation-pause-holdout 1800 shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-0.json"
python "$N/prepare-live-trace.py" "$raw" live-trace.json.gz
