#!/usr/bin/env bash
set -euo pipefail
# Run from any directory. Pass calibration or holdout and optional lab path.
D="$(cd "$(dirname "$0")" && pwd)"
I="$D"; while [[ ! -d "$I/source-capsule-2027-01-01" ]]; do I="$(dirname "$I")"; [[ "$I" != / ]] || exit 2; done
C="$I/source-capsule-2027-01-01"
(cd "$C"; sha256sum -c source-capsule-freeze.sha256)
kind="${1:-calibration}"
L="${2:-$(mktemp -d)}"; mkdir -p "$L"; L="$(cd "$L" && pwd)"
mkdir -p "$L/capsule" "$L/trial" "$L/baseline"
tar -xJf "$C/native-source-capsule.tar.xz" -C "$L/capsule"
(cd "$L/capsule";sha256sum -c CAPSULE.sha256 >/dev/null)
case "$kind" in
 calibration) K="$D/live-causal";sec=600;sites=(0);trialFreeze=trial-freeze.sha256;baselineFreeze=baseline-freeze.sha256;;
 holdout) K="$D/fresh-holdout";sec=1800;sites=(0 1);trialFreeze=fresh-trial-freeze.sha256;baselineFreeze=fresh-baseline-freeze.sha256;;
 *) echo 'calibration or holdout' >&2;exit 2;;
esac
for v in trial baseline;do
 cp "$L/capsule/instrumented/"*.mjs "$L/$v/"
 cp -aL "$L/capsule/instrumented/source" "$L/$v/source"
 cp "$K/observation-pause-holdout-panel.json" "$L/$v/"
done
cp "$D/"{assess-alternative-source,tentative-body-transfer,body-relevance,peer-cue}.mjs "$L/trial/"
cp "$D/live-causal/source/src/discovery.js" "$L/trial/source/src/"
cp "$K/"{alternative-source-live-run,audit-alternative-source-live}.mjs "$L/trial/"
cp "$K/contact-phase-instrumented-run.mjs" "$L/baseline/"
(cd "$L/trial";sha256sum -c "$K/$trialFreeze")
(cd "$L/baseline";sha256sum -c "$K/$baselineFreeze")
args=(shadow on active shadow physical active withheld multi active withheld)
for i in "${sites[@]}";do
 (cd "$L/baseline";node --max-old-space-size=4096 contact-phase-instrumented-run.mjs "$i" admission-active observation-pause-holdout "$sec" "${args[@]}")
 for arm in active rank-withheld own-history-withheld;do
  (cd "$L/trial";node --max-old-space-size=4096 alternative-source-live-run.mjs "$i" admission-active observation-pause-holdout "$sec" "${args[@]}" "$arm")
 done
 (cd "$L/trial";node --max-old-space-size=8192 audit-alternative-source-live.mjs "$L/proof-$i.json" "observation-pause-holdout-alternative-source-active-$i.json" "observation-pause-holdout-alternative-source-rank-withheld-$i.json" "observation-pause-holdout-alternative-source-own-history-withheld-$i.json" "$L/baseline/observation-pause-holdout-intervention-information-live-$i.json")
done
