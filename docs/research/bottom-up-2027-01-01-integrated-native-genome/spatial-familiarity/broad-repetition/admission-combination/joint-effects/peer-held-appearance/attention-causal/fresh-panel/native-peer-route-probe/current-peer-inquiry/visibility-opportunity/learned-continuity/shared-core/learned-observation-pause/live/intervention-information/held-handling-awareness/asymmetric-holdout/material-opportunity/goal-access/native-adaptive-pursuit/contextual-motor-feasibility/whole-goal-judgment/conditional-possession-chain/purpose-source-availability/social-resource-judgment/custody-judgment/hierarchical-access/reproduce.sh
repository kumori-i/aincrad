#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)"
L="$(realpath -m "${1:?scratch}")";i="${2:?panel index}"
bash "$D/../reconstruct.sh" "$L" new choice
(cd "$D/host";sha256sum -c freeze.sha256)
cp "$D/host/observation-pause-holdout-panel.json" "$L/work/"
cd "$L/work";patch -p0 < "$D/host/holdout-seeds.diff"
EXTENT_ARM=visible AVAILABILITY_ARM=active SOCIAL_RESOURCE_ARM=shadow SOCIAL_ACCESS_ARM=shadow node --max-old-space-size=3800 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw="observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$i.json"
python "$D/../prepare-access-trace.py" "$raw" trace.json.gz
node "$D/../replay-social-access.mjs" access.json.gz trace.json.gz
node "$D/../audit-social-access.mjs" audit.json trace.json.gz access.json.gz
node "$D/replay-hierarchical.mjs" hierarchy.json.gz access.json.gz
