#!/usr/bin/env bash
set -euo pipefail
# Run fixed asymmetric social cohort, portable first-site prefix, or
# the frozen actual recognized-only candidate intervention (only if
# research result reports a qualifying site). Never touches main.
D="$(cd "$(dirname "$0")"&&pwd)"
I="$D";while [[ ! -d "$I/source-capsule-2027-01-01" ]];do I="$(dirname "$I")";[[ "$I" != / ]]||exit 2;done
C="$I/source-capsule-2027-01-01";(cd "$C";sha256sum -c source-capsule-freeze.sha256)
kind="${1:-cohort}"; L="${2:-$(mktemp -d)}";mkdir -p "$L";L="$(cd "$L"&&pwd)"
mkdir -p "$L/capsule" "$L/work";tar -xJf "$C/native-source-capsule.tar.xz" -C "$L/capsule"
(cd "$L/capsule";sha256sum -c CAPSULE.sha256 >/dev/null)
W="$L/work";cp "$L/capsule/instrumented/"*.mjs "$W/";cp -aL "$L/capsule/instrumented/source" "$W/source"
K="$D/asymmetric-holdout";cp "$K/observation-pause-holdout-panel.json" "$W/"
cp "$D/held-handling-presentation.mjs" "$W/";cp "$D/live-gesture/"{private-held-gesture,native-held-gesture-port}.mjs "$W/"
case "$kind" in
 cohort)cp "$K/held-gesture-live-run.mjs" "$W/";sec=1800;run=held-gesture-live-run.mjs;sites=(0 1 2 3);arms=('');(cd "$W";sha256sum -c "$K/live-freeze.sha256");;
 baseline)cp "$K/contact-phase-instrumented-run.mjs" "$W/";sec=1800;run=contact-phase-instrumented-run.mjs;sites=(0 1 2 3);arms=('');(cd "$W";sha256sum -c "$K/baseline-freeze.sha256");;
 portable)P="$D/portable-memory";cp "$P/"{held-gesture-live-run,native-held-gesture-port,private-held-gesture-memory,gesture-metric,scene-port-registry}.mjs "$W/";sec=900;run=held-gesture-live-run.mjs;sites=(0);arms=('');(cd "$W";sha256sum -c "$P/portable-live-freeze.sha256");;
 causal)P="$K/causal-ready";cp "$P/"{held-gesture-live-run,native-held-gesture-port,observed-recognized-gesture-inquiry}.mjs "$W/";cp "$P/source/src/discovery.js" "$W/source/src/";sec=1800;run=held-gesture-live-run.mjs;[[ "${3:-}" =~ ^[0-3]$ ]]||{ echo "Specify previously verified qualifying site index" >&2;exit 2;};sites=("$3");arms=('active' 'rank-withheld' 'own-history-withheld');(cd "$W";sha256sum -c "$P/social-causal-freeze.sha256");;
 *)echo 'cohort, baseline, portable, causal' >&2;exit 2;;
esac
for i in "${sites[@]}";do for arm in "${arms[@]}";do
 extra=();if [[ -n "$arm" ]];then extra=("$arm");fi
 (cd "$W";node --max-old-space-size=4096 "$run" "$i" admission-active observation-pause-holdout "$sec" shadow on active shadow physical active withheld multi active withheld "${extra[@]}")
done;done
printf 'Raw outputs: %s\n' "$W"
