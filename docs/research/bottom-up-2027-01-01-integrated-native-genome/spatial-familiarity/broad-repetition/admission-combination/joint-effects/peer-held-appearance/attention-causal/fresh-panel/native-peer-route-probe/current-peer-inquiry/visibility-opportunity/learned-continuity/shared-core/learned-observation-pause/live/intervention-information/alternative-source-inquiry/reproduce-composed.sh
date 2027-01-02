#!/usr/bin/env bash
set -euo pipefail
# Use the immutable native source capsule, not main. Run calibration
# host/portable, fresh composed holdout or natural prerequisite studies.
D="$(cd "$(dirname "$0")" && pwd)"
I="$D";while [[ ! -d "$I/source-capsule-2027-01-01" ]];do I="$(dirname "$I")";[[ "$I" != / ]]||exit 2;done
C="$I/source-capsule-2027-01-01";(cd "$C";sha256sum -c source-capsule-freeze.sha256)
kind="${1:-portable}"; L="${2:-$(mktemp -d)}";mkdir -p "$L";L="$(cd "$L"&&pwd)"
mkdir -p "$L/capsule" "$L/work";tar -xJf "$C/native-source-capsule.tar.xz" -C "$L/capsule"
(cd "$L/capsule";sha256sum -c CAPSULE.sha256 >/dev/null)
W="$L/work";cp "$L/capsule/instrumented/"*.mjs "$W/";cp -aL "$L/capsule/instrumented/source" "$W/source"
cp "$D/"{assess-alternative-source,tentative-body-transfer,body-relevance,peer-cue}.mjs "$W/"
cp "$D/portable-continuation/tentative-transfer-goal.mjs" "$W/"
case "$kind" in
 host)
  K="$D/continuation-causal";cp "$K/"{alternative-continuation-live-run,assess-alternative-continuation}.mjs "$W/";cp "$K/source/src/discovery.js" "$W/source/src/"
  run=alternative-continuation-live-run.mjs;sec=600;freeze=continuation-freeze.sha256;sites=(0);pairs=('active active' 'active rank-withheld' 'active own-history-withheld');;
 portable)
  K="$D/portable-live";cp "$K/"{portable-continuation-live-run,assess-alternative-continuation}.mjs "$W/";cp "$K/source/src/discovery.js" "$W/source/src/"
  run=portable-continuation-live-run.mjs;sec=600;freeze=portable-live-freeze.sha256;sites=(0);pairs=('active active' 'active own-history-withheld');;
 fresh)
  K="$D/portable-fresh";cp "$K/portable-continuation-live-run.mjs" "$W/";cp "$D/portable-live/assess-alternative-continuation.mjs" "$W/";cp "$D/portable-live/source/src/discovery.js" "$W/source/src/"
  run=portable-continuation-live-run.mjs;sec=1800;freeze=fresh-portable-live-freeze.sha256;sites=(0);pairs=('active active' 'active own-history-withheld' 'own-history-withheld own-history-withheld');;
 natural)
  K="$D/natural-goal";cp "$K/natural-prerequisite-goal-live-run.mjs" "$W/";cp "$D/portable-live/source/src/discovery.js" "$W/source/src/"
  run=natural-prerequisite-goal-live-run.mjs;sec=600;freeze=natural-live-freeze.sha256;sites=(0);pairs=('active' 'rank-withheld' 'own-history-withheld');;
 natural-fresh)
  K="$D/natural-goal/fresh";cp "$K/natural-prerequisite-goal-live-run.mjs" "$W/";cp "$D/portable-live/source/src/discovery.js" "$W/source/src/"
  run=natural-prerequisite-goal-live-run.mjs;sec=1800;freeze=natural-fresh-freeze.sha256;sites=(0 1);pairs=('rank-withheld');;
 *)echo 'host, portable, fresh, natural, natural-fresh' >&2;exit 2;;
esac
cp "$K/observation-pause-holdout-panel.json" "$W/"
(cd "$W";sha256sum -c "$K/$freeze")
for i in "${sites[@]}";do for pair in "${pairs[@]}";do
 read -r -a arm <<<"$pair"
 (cd "$W";node --max-old-space-size=4096 "$run" "$i" admission-active observation-pause-holdout "$sec" shadow on active shadow physical active withheld multi active withheld "${arm[@]}")
done;done
printf 'Raw outputs: %s\n' "$W"
