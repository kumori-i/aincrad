#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)"; L="${1:?scratch directory}"; SITE="${2:?0=74265 fresh 1800; 1=74266 known 900}"
case "$SITE" in 0) seconds=1800;;1) seconds=900;;*) exit 2;;esac
bash "$D/../../reconstruct-native-chain-host.sh" "$L" fresh
W="$(cd "$L/work"&&pwd)"
cp "$D/"*.mjs "$D/frozen-dna/"*.mjs "$D/../native-local-completion-proof.mjs" "$D/../local-completion-fixture.json" "$D/../../native-output-state-port.mjs" "$W/"
cd "$W";gzip -dc "$D/live-runner.diff.gz"|patch -p0
sha256sum -c "$D/live-freeze.sha256";node test-native-live-local-output.mjs
node --max-old-space-size=3800 held-gesture-live-run.mjs "$SITE" admission-active observation-pause-holdout "$seconds" shadow on active shadow physical active withheld multi active withheld physical-rich shadow shadow shadow mosaic
raw=observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-$SITE.json
node compact-json-stream.mjs "$raw" "local-$SITE.compact.tmp";mv "local-$SITE.compact.tmp" "local-$SITE.compact.json"
node --max-old-space-size=3800 audit-live-local-output.mjs "local-$SITE-proof.json" "local-$SITE.compact.json"
