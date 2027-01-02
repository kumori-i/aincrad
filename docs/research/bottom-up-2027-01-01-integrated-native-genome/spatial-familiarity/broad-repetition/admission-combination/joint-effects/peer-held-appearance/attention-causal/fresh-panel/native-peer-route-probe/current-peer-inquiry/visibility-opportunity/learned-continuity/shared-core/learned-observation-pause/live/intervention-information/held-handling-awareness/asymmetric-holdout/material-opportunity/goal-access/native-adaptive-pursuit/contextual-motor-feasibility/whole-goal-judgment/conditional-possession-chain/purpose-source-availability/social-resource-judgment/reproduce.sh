#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)"
L="$(realpath -m "${1:?scratch directory}")";P="${2:?prior|fresh|further}";i="${3:?panel index}";seconds="${4:?900|1800}";extent="${5:-withheld}";LIVE="${6:-no-live}";availability="${7:-shadow}";social="${8:-shadow}"
bash "$D/reconstruct.sh" "$L" "$P" "$LIVE"
cd "$L/work"
EXTENT_ARM="$extent" AVAILABILITY_ARM="$availability" SOCIAL_RESOURCE_ARM="$social" node --max-old-space-size=3800 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw=observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json
python "$D/prepare-social-trace.py" "$raw" social-trace.json.gz
node --max-old-space-size=3800 "$D/replay-social-resource.mjs" social-proof.json.gz social-trace.json.gz | tee social-summary.jsonl
