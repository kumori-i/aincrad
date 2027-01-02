#!/usr/bin/env bash
# Read-only research reproduction from exact archived native source.
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)";M="$(dirname "$D")";R="$(dirname "$M")";Q="$(dirname "$(dirname "$R")")";H="$(dirname "$(dirname "$Q")")";I="$D";while [[ ! -d "$I/source-capsule-2027-01-01" ]];do I="$(dirname "$I")";[[ "$I" != / ]]||exit 2;done
C="$I/source-capsule-2027-01-01";L="${2:-$(mktemp -d)}";mkdir -p "$L";L="$(cd "$L"&&pwd)";W="$L/work";mkdir -p "$L/capsule" "$W";tar -xJf "$C/native-source-capsule.tar.xz" -C "$L/capsule";(cd "$L/capsule";sha256sum -c CAPSULE.sha256 >/dev/null)
cp "$L/capsule/instrumented/"*.mjs "$W/";cp -aL "$L/capsule/instrumented/source" "$W/source";cp "$H/held-handling-presentation.mjs" "$H/live-gesture/"{native-held-gesture-port,private-held-gesture}.mjs "$W/";cp "$Q/plant-phenotype/source/src/"*.js "$W/source/src/"
cp "$R/source/src/"*.js "$W/source/src/";cp "$R/"{held-gesture-live-run.mjs,goal-access-memory.mjs,native-goal-access-port.mjs,test-goal-access-memory.mjs,observation-pause-holdout-panel.json} "$W/";(cd "$W";sha256sum -c "$R/goal-access-freeze.sha256" >/dev/null)
cp "$M/source/src/"*.js "$W/source/src/";cp "$M/"*.mjs "$W/";(cd "$W";sha256sum -c "$M/motor-shadow-freeze.sha256" >/dev/null)
cp "$M/effort-yield/"*.mjs "$M/sensory-arrival/"*.mjs "$M/plan-cues/"*.mjs "$W/"
cp "$M/live/"*.mjs "$M/live/observation-pause-holdout-panel.json" "$W/";(cd "$W";sha256sum -c "$M/live/live-freeze.sha256" >/dev/null)
cp "$M/plan-cues/source/src/"*.js "$W/source/src/";(cd "$W";sha256sum -c "$M/plan-cues/plan-cues-freeze.sha256" >/dev/null)
cp "$D/assembly/source/src/"*.js "$W/source/src/";cp "$D/assembly/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/assembly/live-freeze.sha256")
kind="${1:-assembly}";sites=(0 9);arms=(shadow);extra=();filekind=access;horizon=900
if [[ "$kind" == unit ]];then cp "$D/continuation/"{conditional-goal-continuation,test-conditional-goal-continuation,whole-goal-plan-choice,test-whole-goal-plan-choice}.mjs "$D/suffix-choice/"*.mjs "$D/discrepancy/"{physical-discrepancy-regulation,test-physical-discrepancy-regulation}.mjs "$D/route-choices/"{same-endpoint-route-choice,test-same-endpoint-route-choice}.mjs "$W/";(cd "$W";node test-conditional-goal-continuation.mjs;node test-whole-goal-plan-choice.mjs;node test-whole-goal-suffix-choice.mjs;node test-physical-discrepancy-regulation.mjs;node test-same-endpoint-route-choice.mjs);exit 0;fi
case "$kind" in
 assembly) :;;
 continuation|fresh|route-shadow|route-causal)
   cp "$D/continuation/source/src/"*.js "$W/source/src/";cp "$D/continuation/"*.mjs "$D/suffix-choice/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/continuation/continuation-freeze.sha256" >/dev/null)
   if [[ "$kind" == continuation ]];then sites=(0 1 4 7 8 9);else
    cp "$D/fresh-static/held-gesture-live-run.mjs" "$D/fresh-static/observation-pause-holdout-panel.json" "$W/";(cd "$W";sha256sum -c "$D/fresh-static/fresh-run-freeze.sha256" >/dev/null);sites=(10 11)
   fi
   if [[ "$kind" == route-* ]];then cp "$D/route-choices/source/src/"*.js "$W/source/src/";cp "$D/route-choices/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/route-choices/route-choice-freeze.sha256" >/dev/null);filekind=route;sites=(0 1 4 7 10 11);if [[ "$kind" == route-causal ]];then sites=("${3:?provide chosen site index}");arms=(active rank-withheld memory-withheld);fi;fi;;
 discrepancy|discrepancy-causal)
   cp "$D/discrepancy/source/src/"*.js "$W/source/src/";cp "$D/discrepancy/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/discrepancy/discrepancy-freeze.sha256" >/dev/null)
   if [[ "$kind" == discrepancy-causal ]];then cp "$D/discrepancy/causal/source/src/"*.js "$W/source/src/";cp "$D/discrepancy/causal/"*.mjs "$W/";(cd "$W";sha256sum -c "$D/discrepancy/causal/causal-freeze.sha256" >/dev/null);filekind=discrepancy;arms=(active rank-withheld memory-withheld);fi;;
 *)echo 'assembly, continuation, fresh, route-shadow, route-causal, discrepancy, discrepancy-causal, unit' >&2;exit 2;;
esac
for i in "${sites[@]}";do for arm in "${arms[@]}";do
 extra=(shadow);if [[ "$filekind" != access ]];then extra+=( "$arm" );fi
 (cd "$W";node --max-old-space-size=4096 held-gesture-live-run.mjs "$i" admission-active observation-pause-holdout "$horizon" shadow on active shadow physical active withheld multi active withheld physical "${extra[@]}")
 raw="observation-pause-holdout-$filekind-$arm-physical-$i.json"
 case "$kind" in
 assembly)(cd "$W";node audit-native-plan-live.mjs "$raw" "$M/plan-cues/plan-parity-$i.json" "$M/plan-cues/plan-proof-$i.json.gz" "live-plan-proof-$i.json");;
 continuation|fresh)(cd "$W";node audit-whole-goal-shadow.mjs "$raw" "continuation-proof-$i.json";node audit-whole-goal-suffix.mjs "$raw" "continuation-proof-$i.json" "suffix-proof-$i.json";node compact-whole-goal-proof.mjs "continuation-proof-$i.json" "continuation-compact-$i.json");;
 route-shadow)(cd "$W";node audit-observed-route-choice.mjs "$raw" "route-proof-$i.json" "$D/route-choices/prior-route-fields-$i.json");;
 route-causal)(cd "$W";node audit-observed-route-choice.mjs "$raw" "route-proof-$i-$arm.json");;
 discrepancy-causal)(cd "$W";node audit-discrepancy-live.mjs "$raw" "discrepancy-live-$i-$arm.json");;
 esac
done;done
echo "Native trajectories: $W"
