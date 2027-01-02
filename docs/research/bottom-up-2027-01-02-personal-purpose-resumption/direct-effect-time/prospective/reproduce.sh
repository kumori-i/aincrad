#!/usr/bin/env bash
set -euo pipefail
P="$(cd "$(dirname "$0")"&&pwd)";E="$(cd "$P/.."&&pwd)";T="$(cd "$E/.."&&pwd)";D="$T/delay-live";C="$D/assembly/temporal-care";L="$(realpath -m "${1:?scratch}")";i="${2:?site index 0 or 1}"
bash "$P/reconstruct.sh" "$L"
cd "$L/work"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow CUSTODY_APPROACH_ARM=active RESUME_ARM=shadow PERSONAL_ARM=shadow TEMPORAL_CARE_ARM=shadow node --max-old-space-size=2800 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout 1800 shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
python "$C/prepare-care-trace.py" "$raw" care-trace.json.gz
node --max-old-space-size=2800 "$T/audit-personal.mjs" personal-audit.json care-trace.json.gz "$L/work"
node --max-old-space-size=2800 "$D/audit-live-delay.mjs" delay-audit.json care-trace.json.gz personal-audit.json
node --max-old-space-size=2800 "$C/audit-care.mjs" temporal-care-audit.json care-trace.json.gz
node "$E/audit-direct-effect-time.mjs" direct-effect-time.json care-trace.json.gz
node "$E/audit-direct-effect-time-all-paid.mjs" direct-effect-time-all-paid.json care-trace.json.gz
node "$E/audit-direct-timing-experts.mjs" direct-timing-expert-replay.json direct-effect-time.json
node "$E/audit-direct-timing-experts-all-paid.mjs" direct-timing-expert-all-paid.json direct-effect-time-all-paid.json
python "$P/verify-novel-parity.py" direct-effect-time.json direct-effect-time-all-paid.json novel-ledger-parity.json
