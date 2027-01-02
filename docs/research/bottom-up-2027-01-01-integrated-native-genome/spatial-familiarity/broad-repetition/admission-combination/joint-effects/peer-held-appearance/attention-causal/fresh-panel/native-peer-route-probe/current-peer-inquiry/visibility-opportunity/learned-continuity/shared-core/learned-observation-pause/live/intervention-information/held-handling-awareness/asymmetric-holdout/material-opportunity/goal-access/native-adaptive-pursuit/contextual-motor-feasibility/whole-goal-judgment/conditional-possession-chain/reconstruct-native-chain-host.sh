#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)";N="$(dirname "$D")"; L="${1:?provide scratch directory}";mkdir -p "$L";L="$(cd "$L"&&pwd)";W="$L/work"
bash "$N/reproduce-whole-goal.sh" unit "$L"
cp "$N/continuation/source/src/"*.js "$W/source/src/";cp "$N/continuation/"*.mjs "$N/suffix-choice/"*.mjs "$W/";(cd "$W";sha256sum -c "$N/continuation/continuation-freeze.sha256" >/dev/null)
cp "$N/fresh-static/held-gesture-live-run.mjs" "$N/fresh-static/observation-pause-holdout-panel.json" "$W/";(cd "$W";sha256sum -c "$N/fresh-static/fresh-run-freeze.sha256" >/dev/null)
cp "$N/route-choices/source/src/"*.js "$W/source/src/";cp "$N/route-choices/"*.mjs "$W/";(cd "$W";sha256sum -c "$N/route-choices/route-choice-freeze.sha256" >/dev/null)
cp "$N/route-choices/serialization/"*.mjs "$W/"
cp "$N/source-detail-learning/live/v2/source/src/"*.js "$W/source/src/";cp "$N/source-detail-learning/"*.mjs "$N/source-detail-learning/live/v2/"*.mjs "$W/";(cd "$W";sha256sum -c "$N/source-detail-learning/live/v2/freeze.sha256" >/dev/null)
cp "$N/source-detail-learning/persistent-native/"*.mjs "$W/";(cd "$W";sha256sum -c "$N/source-detail-learning/persistent-native/freeze.sha256" >/dev/null)
cp "$N/richer-native-opportunities/phenotype/source/src/"*.js "$W/source/src/";cp "$N/richer-native-opportunities/phenotype/"*.mjs "$W/";(cd "$W";sha256sum -c "$N/richer-native-opportunities/phenotype/freeze.sha256" >/dev/null)
cp "$N/richer-native-opportunities/mosaic/source/src/"*.js "$W/source/src/";cp "$N/richer-native-opportunities/mosaic/"*.mjs "$N/richer-native-opportunities/mosaic/"*.json "$W/";(cd "$W";sha256sum -c "$N/richer-native-opportunities/mosaic/freeze.sha256")
if [[ "${2:-}" == fresh || "${2:-}" == live ]];then cp "$D/fresh-holdouts/"*.mjs "$D/fresh-holdouts/"*.json "$D/fresh-holdouts/static-chain-freeze.sha256" "$W/";(cd "$W";sha256sum -c static-chain-freeze.sha256);fi
if [[ "${2:-}" == live ]];then
 cp "$D/live/frozen-dna/"*.mjs "$W/";cp "$D/native-output-state-port.mjs" "$W/"
 (cd "$W";for f in held-gesture-live-run.mjs controller.js discovery.js;do gzip -dc "$D/live/$f.diff.gz"|patch -p0;done;sha256sum -c "$D/live/possession-live-freeze.sha256")
fi
echo "$W"
