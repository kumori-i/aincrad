#!/usr/bin/env bash
set -euo pipefail
# Immutable research capsule only; no default changes, no prototype save.
D="$(cd "$(dirname "$0")"&&pwd)"
I="$D";while [[ ! -d "$I/source-capsule-2027-01-01" ]];do I="$(dirname "$I")";[[ "$I" != / ]]||exit 2;done
C="$I/source-capsule-2027-01-01";(cd "$C";sha256sum -c source-capsule-freeze.sha256)
kind="${1:-plant}";L="${2:-$(mktemp -d)}";mkdir -p "$L";L="$(cd "$L"&&pwd)"
mkdir -p "$L/capsule" "$L/work";tar -xJf "$C/native-source-capsule.tar.xz" -C "$L/capsule";(cd "$L/capsule";sha256sum -c CAPSULE.sha256 >/dev/null)
W="$L/work";cp "$L/capsule/instrumented/"*.mjs "$W/";cp -aL "$L/capsule/instrumented/source" "$W/source"
H="$(dirname "$(dirname "$D")")";cp "$H/held-handling-presentation.mjs" "$W/";cp "$H/live-gesture/"{native-held-gesture-port,private-held-gesture}.mjs "$W/"
P="$D/plant-phenotype";cp "$P/observation-pause-holdout-panel.json" "$W/"
seconds=1800;runner=held-gesture-live-run.mjs
case "$kind" in
 plant)
  cp "$P/held-gesture-live-run.mjs" "$W/";cp "$P/source/src/"*.js "$W/source/src/"; (cd "$W";sha256sum -c "$P/phenotype-live-freeze.sha256");sites=(0 1 2 3);arms=(ordinary physical);;
 appearance)
  cp "$P/held-gesture-live-run.mjs" "$W/";cp "$P/source/src/"*.js "$W/source/src/"; (cd "$W";sha256sum -c "$P/phenotype-live-freeze.sha256");sites=(0 1);arms=(appearance);;
 original)
  cp "$P/static-panel/held-gesture-live-run.mjs" "$W/";(cd "$W";sha256sum -c "$P/static-panel/original-live-freeze.sha256");sites=(0);arms=('');;
 cohort)
  P="$D/fruit-cohorts";cp "$P/held-gesture-live-run.mjs" "$W/";cp "$P/source/src/"*.js "$W/source/src/";(cd "$W";sha256sum -c "$P/cohort-live-freeze.sha256");sites=(0 1);arms=(cohort-appearance cohort-physical);;
 cohort-disabled)
  P="$D/fruit-cohorts";cp "$P/held-gesture-live-run.mjs" "$W/";cp "$P/source/src/"*.js "$W/source/src/";(cd "$W";sha256sum -c "$P/cohort-live-freeze.sha256");cp "$P/disabled-prefix-run.mjs" "$W/";(cd "$W";sha256sum -c "$P/cohort-disabled-run-freeze.sha256");runner=disabled-prefix-run.mjs;sites=(0);arms=(ordinary);seconds=180;;
 unit-plant|unit-cohort)
  [[ "$kind" == unit-plant ]]||P="$D/fruit-cohorts";cp "$P/source/src/"*.js "$W/source/src/";cp "$D/plant-phenotype/"test-*.mjs "$W/";[[ "$kind" == unit-plant ]]||cp "$P/test-cohort-fruit-phenotypes.mjs" "$W/";(cd "$W";node test-fruit-phenotypes.mjs;node test-natural-fruit-phenotype.mjs;[[ "$kind" == unit-plant ]]||node test-cohort-fruit-phenotypes.mjs);exit 0;;
 *)echo 'plant, appearance, original, cohort, cohort-disabled, unit-plant, unit-cohort' >&2;exit 2;;
esac
for i in "${sites[@]}";do for arm in "${arms[@]}";do extra=();if [[ -n "$arm" ]];then extra=("$arm");fi;(cd "$W";node --max-old-space-size=4096 "$runner" "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld "${extra[@]}");done;done
cp "$P/"audit-*.mjs "$W/"; cp "$P/"diagnose-*.mjs "$W/" 2>/dev/null || true
printf 'Raw results: %s\n' "$W"
