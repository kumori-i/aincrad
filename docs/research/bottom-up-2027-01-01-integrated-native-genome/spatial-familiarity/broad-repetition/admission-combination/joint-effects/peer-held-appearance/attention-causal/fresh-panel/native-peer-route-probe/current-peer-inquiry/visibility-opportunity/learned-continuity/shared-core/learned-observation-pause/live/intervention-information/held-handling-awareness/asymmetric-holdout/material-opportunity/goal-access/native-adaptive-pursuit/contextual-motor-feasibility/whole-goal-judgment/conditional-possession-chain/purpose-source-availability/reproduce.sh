#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)"
L="${1:?scratch directory}";V="${2:?variant}";P="${3:?fresh|prior}";i="${4:?panel index}";seconds="${5:?900|1800}";ARM="${6:-shadow}"
bash "$D/reconstruct.sh" "$L" "$V" "$P"
cd "$L/work"
export PURPOSE_ARM=shadow INQUIRY_ARM=shadow INIT_ARM=shadow AVAILABILITY_ARM=shadow
case "$V" in
 learned-method) PURPOSE_ARM="$ARM";;
 held-inquiry|direct-held) INQUIRY_ARM="$ARM";;
 initiation) INIT_ARM="$ARM";;
 resource-availability) AVAILABILITY_ARM="$ARM";;
esac
node --max-old-space-size=3800 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw=observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json
node compact-json-stream.mjs "$raw" result.compact.tmp;mv result.compact.tmp result.compact.json
case "$V" in
 learned-method) node --max-old-space-size=3800 audit-purpose-reassessment.mjs proof.json result.compact.json;;
 held-inquiry|direct-held) node --max-old-space-size=3800 audit-blocked-purpose-inquiry.mjs proof.json result.compact.json;[[ "$V" != direct-held ]]||node --max-old-space-size=3800 audit-held-portable-parity.mjs portable-proof.json result.compact.json;;
 initiation) node --max-old-space-size=3800 audit-purpose-initiation.mjs proof.json result.compact.json;;
 resource-availability) node --max-old-space-size=3800 audit-resource-availability.mjs proof.json result.compact.json;;
esac
