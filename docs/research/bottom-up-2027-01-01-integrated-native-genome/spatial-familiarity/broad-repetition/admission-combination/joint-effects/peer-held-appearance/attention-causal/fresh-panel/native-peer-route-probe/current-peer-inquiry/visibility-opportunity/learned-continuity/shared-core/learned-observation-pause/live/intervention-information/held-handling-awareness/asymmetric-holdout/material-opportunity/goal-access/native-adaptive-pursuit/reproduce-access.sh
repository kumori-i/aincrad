#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)";Q="$(dirname "$(dirname "$D")")";H="$(dirname "$(dirname "$Q")")";I="$D";while [[ ! -d "$I/source-capsule-2027-01-01" ]];do I="$(dirname "$I")";[[ "$I" != / ]]||exit 2;done
C="$I/source-capsule-2027-01-01";(cd "$C";sha256sum -c source-capsule-freeze.sha256);L="${2:-$(mktemp -d)}";mkdir -p "$L";L="$(cd "$L"&&pwd)";W="$L/work";mkdir -p "$L/capsule" "$W";tar -xJf "$C/native-source-capsule.tar.xz" -C "$L/capsule";(cd "$L/capsule";sha256sum -c CAPSULE.sha256 >/dev/null)
cp "$L/capsule/instrumented/"*.mjs "$W/";cp -aL "$L/capsule/instrumented/source" "$W/source";cp "$H/held-handling-presentation.mjs" "$H/live-gesture/"{native-held-gesture-port,private-held-gesture}.mjs "$W/";cp "$Q/plant-phenotype/source/src/"*.js "$W/source/src/"
kind="${1:-calibration-shadow}";seconds=900;sites=(0);arms=(shadow);phenotype=physical;extra=();survey=0
if [[ "$kind" == baseline ]];then cp "$D/baseline/"{held-gesture-live-run.mjs,observation-pause-holdout-panel.json} "$W/";(cd "$W";sha256sum -c "$D/baseline/baseline-freeze.sha256");arms=('');else
 cp "$D/source/src/"*.js "$W/source/src/";cp "$D/"{held-gesture-live-run.mjs,goal-access-memory.mjs,native-goal-access-port.mjs,test-goal-access-memory.mjs,observation-pause-holdout-panel.json} "$W/";(cd "$W";sha256sum -c "$D/goal-access-freeze.sha256");
 case "$kind" in
  calibration-shadow) :;; appearance-shadow) phenotype=appearance;; fresh-shadow) sites=(4 5 6 7);; full-conditional) seconds=1800;arms=(active rank-withheld memory-withheld);; fresh-conditional) seconds=1800;sites=(7);arms=(active rank-withheld memory-withheld);; disabled) arms=(disabled);;
  source-options) cp "$D/source-option/source/src/discovery.js" "$W/source/src/";(cd "$W";sha256sum -c "$D/source-option/goal-access-freeze.sha256");sites=(0 1);;
  inquiry-options) cp "$D/inquiry-options/source/src/discovery.js" "$W/source/src/";cp "$D/inquiry-options/tentative-body-transfer.mjs" "$W/";(cd "$W";sha256sum -c "$D/inquiry-options/inquiry-freeze.sha256");;
  survey) S="$D/inquiry-options/prospective-survey";cp "$D/inquiry-options/tentative-body-transfer.mjs" "$W/";cp "$S/source/src/"*.js "$W/source/src/";cp "$S/"{held-gesture-live-run.mjs,test-survey-guard.mjs,audit-survey-causal.mjs} "$W/";(cd "$W";sha256sum -c "$S/survey-freeze.sha256";node test-survey-guard.mjs);arms=(active rank-withheld memory-withheld);survey=1;;
  assembly) cp "$D/assembly/"{held-gesture-live-run.mjs,native-genome-port.mjs,scene-port-registry.mjs,test-goal-access-development.mjs} "$W/";(cd "$W";sha256sum -c "$D/assembly/assembly-freeze.sha256");;
  unit) cp "$D/assembly/"{scene-port-registry.mjs,test-goal-access-development.mjs} "$W/";(cd "$W";node test-goal-access-memory.mjs;node test-goal-access-development.mjs);exit 0;;
  *)echo 'calibration-shadow, appearance-shadow, fresh-shadow, full-conditional, fresh-conditional, disabled, baseline, source-options, inquiry-options, survey, assembly, unit' >&2;exit 2;;
 esac
fi
for i in "${sites[@]}";do for arm in "${arms[@]}";do extra=();if [[ -n "$arm" ]];then extra=("$arm");fi;if [[ "$survey" == 1 ]];then extra=(shadow "$arm");fi;(cd "$W";node --max-old-space-size=4096 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld "$phenotype" "${extra[@]}");done;done
cp "$D/"audit-*.mjs "$W/";cp "$D/source-option/"audit-*.mjs "$W/";cp "$D/inquiry-options/"audit-*.mjs "$W/";cp "$D/assembly/audit-access-assembly-parity.mjs" "$W/";printf 'Native results: %s\n' "$W"
