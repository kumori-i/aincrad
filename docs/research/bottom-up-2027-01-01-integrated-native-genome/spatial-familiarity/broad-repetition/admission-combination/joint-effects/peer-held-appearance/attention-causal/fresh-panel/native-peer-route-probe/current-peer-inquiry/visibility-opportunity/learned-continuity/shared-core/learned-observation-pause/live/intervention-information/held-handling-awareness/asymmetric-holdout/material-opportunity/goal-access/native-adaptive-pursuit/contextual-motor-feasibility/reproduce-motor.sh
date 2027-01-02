#!/usr/bin/env bash
# Uses pinned predecessor capsule & overlays, not current main.
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)";R="$(dirname "$D")";Q="$(dirname "$(dirname "$R")")";H="$(dirname "$(dirname "$Q")")";I="$D";while [[ ! -d "$I/source-capsule-2027-01-01" ]];do I="$(dirname "$I")";[[ "$I" != / ]]||exit 2;done
C="$I/source-capsule-2027-01-01";(cd "$C";sha256sum -c source-capsule-freeze.sha256);L="${2:-$(mktemp -d)}";mkdir -p "$L";L="$(cd "$L"&&pwd)";W="$L/work";mkdir -p "$L/capsule" "$W";tar -xJf "$C/native-source-capsule.tar.xz" -C "$L/capsule";(cd "$L/capsule";sha256sum -c CAPSULE.sha256 >/dev/null)
cp "$L/capsule/instrumented/"*.mjs "$W/";cp -aL "$L/capsule/instrumented/source" "$W/source";cp "$H/held-handling-presentation.mjs" "$H/live-gesture/"{native-held-gesture-port,private-held-gesture}.mjs "$W/";cp "$Q/plant-phenotype/source/src/"*.js "$W/source/src/"
cp "$R/source/src/"*.js "$W/source/src/";cp "$R/"{held-gesture-live-run.mjs,goal-access-memory.mjs,native-goal-access-port.mjs,test-goal-access-memory.mjs,observation-pause-holdout-panel.json} "$W/";(cd "$W";sha256sum -c "$R/goal-access-freeze.sha256")
cp "$D/source/src/"*.js "$W/source/src/";cp "$D/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/motor-shadow-freeze.sha256")
cp "$D/regional/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/regional/regional-freeze.sha256")
cp "$D/expert/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/expert/expert-freeze.sha256")
cp "$D/effort-yield/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/effort-yield/effort-yield-freeze.sha256")
cp "$D/sensory-arrival/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/sensory-arrival/sensory-arrival-freeze.sha256")
cp "$D/plan-cues/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/plan-cues/plan-composition-freeze.sha256")
cp "$D/prerequisite/"{shared-prerequisite-inquiry,native-prerequisite-choice,test-shared-prerequisite-inquiry,audit-prerequisite-opportunities,audit-motor-live}.mjs "$W/"
kind="${1:-calibration-shadow}";sites=(0);arms=(shadow);survey=0;causal=0;horizon=900
case "$kind" in
 calibration-shadow) sites=(0 1 4 7);;
 live-old|live-fresh|unit)
   cp "$D/live/"*.mjs "$D/live/observation-pause-holdout-panel.json" "$W/";(cd "$W";sha256sum -c "$D/live/live-freeze.sha256")
   if [[ "$kind" == unit ]];then (cd "$W";node test-motor-feasibility.mjs;node test-regional-motor-feasibility.mjs;node test-motor-choice.mjs;node test-motor-developmental-lifecycle.mjs;node test-shared-prerequisite-inquiry.mjs;node test-paid-effort-yield.mjs;node test-sensory-arrival.mjs;node test-observed-plan-expectation.mjs);exit 0;fi
   if [[ "$kind" == live-old ]];then sites=(0);else sites=(8 9);fi;;
 prerequisite|prerequisite-calibration|prerequisite-holdout|prerequisite-no-gate)
   cp "$D/live/"*.mjs "$D/live/observation-pause-holdout-panel.json" "$W/";(cd "$W";sha256sum -c "$D/live/live-freeze.sha256")
   cp "$D/prerequisite/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/prerequisite/prerequisite-freeze.sha256");causal=1;arms=(active rank-withheld memory-withheld);case "$kind" in prerequisite) sites=(0 1 4);; prerequisite-calibration) sites=(0 1);; prerequisite-holdout) sites=(4);; prerequisite-no-gate) sites=(9);arms=(active);; esac;;
 plan-cues)
   cp "$D/live/"*.mjs "$D/live/observation-pause-holdout-panel.json" "$W/";(cd "$W";sha256sum -c "$D/live/live-freeze.sha256")
   cp "$D/plan-cues/source/src/"*.js "$W/source/src/";(cd "$W";sha256sum -c "$D/plan-cues/plan-cues-freeze.sha256");sites=(0 9);;
 survey)
   cp "$D/survey/source/src/"*.js "$W/source/src/";cp "$D/survey/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/survey/survey-motor-freeze.sha256");survey=1;arms=(active rank-withheld);;
 *)echo 'calibration-shadow, live-old, live-fresh, prerequisite, prerequisite-calibration, prerequisite-holdout, prerequisite-no-gate, plan-cues, survey, unit' >&2;exit 2;;
esac
for i in "${sites[@]}";do for arm in "${arms[@]}";do
 extra=("$arm");kindfile=access;if [[ "$survey" == 1 ]];then extra=(shadow "$arm");kindfile=survey;elif [[ "$causal" == 1 ]];then extra=(shadow "$arm");kindfile=prerequisite;fi
 (cd "$W";node --max-old-space-size=4096 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$horizon" shadow on active shadow physical active withheld multi active withheld physical "${extra[@]}";node audit-motor-feasibility.mjs "observation-pause-holdout-$kindfile-$arm-physical-$i.json" "motor-proof-$arm-$i.json";node audit-regional-motor-feasibility.mjs "observation-pause-holdout-$kindfile-$arm-physical-$i.json" "regional-proof-$arm-$i.json";node audit-motor-expert.mjs "motor-proof-$arm-$i.json" "regional-proof-$arm-$i.json" "expert-proof-$arm-$i.json";node audit-paid-effort-yield.mjs "motor-proof-$arm-$i.json" "yield-proof-$arm-$i.json";node audit-sensory-arrival.mjs "motor-proof-$arm-$i.json" "sensory-arrival-proof-$arm-$i.json";if [[ "$survey" == 0 ]];then node audit-prerequisite-opportunities.mjs "observation-pause-holdout-$kindfile-$arm-physical-$i.json" "motor-proof-$arm-$i.json" "opportunities-$arm-$i.json";fi;if [[ "$causal" == 1 || "$kind" == live-* ]];then node audit-motor-live.mjs "observation-pause-holdout-$kindfile-$arm-physical-$i.json" "motor-live-proof-$arm-$i.json";fi;if [[ "$kind" == calibration-shadow ]];then node audit-initial-plan-projection.mjs "observation-pause-holdout-$kindfile-$arm-physical-$i.json" "initial-projection-$i.json";fi;if [[ "$kind" == plan-cues ]];then node audit-observed-plan-expectation.mjs "observation-pause-holdout-$kindfile-$arm-physical-$i.json" "observed-plan-proof-$i.json";fi)
done;done
if [[ "$causal" == 1 && "$kind" != prerequisite-no-gate ]];then for i in "${sites[@]}";do (cd "$W";node audit-prerequisite-causal.mjs "causal-proof-$i.json" observation-pause-holdout-prerequisite-{active,rank-withheld,memory-withheld}-physical-"$i".json);done;fi
if [[ "$survey" == 1 ]];then cp "$D/survey/audit-survey-motor-prefix.mjs" "$W/";(cd "$W";node audit-survey-motor-prefix.mjs survey-motor-prefix-proof.json observation-pause-holdout-survey-{active,rank-withheld}-physical-0.json);fi
printf 'Native results: %s\n' "$W"
