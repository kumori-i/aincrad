#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)"
L="${1:?scratch directory}"; ARM="${2:?baseline|endpoint|entry-shadow|entry-active|entry-memory-withheld|access-active|access-memory-withheld|access-repeat}"
bash "$D/../reconstruct-native-chain-host.sh" "$L" fresh
W="$(cd "$L/work" && pwd)"
cd "$W"
case "$ARM" in
 baseline) access=shadow;;
 endpoint|entry-*)
  access=shadow; case "$ARM" in endpoint) A="$D/endpoint-projection";export CARE_ARM=shadow;; *) A="$D/entry-projection";export CARE_ARM="${ARM#entry-}";; esac
  cp "$A/"*.mjs "$W/"
  for f in discovery.js held-gesture-live-run.mjs;do gzip -dc "$A/$f.diff.gz"|patch -p0;done
  sha256sum -c "$A/freeze.sha256";node test-own-purpose-access-judgment.mjs;;
 access-active|access-memory-withheld|access-repeat)
  A="$D/existing-access";access="${ARM#access-}"
  patchname=access-active; if [[ "$ARM" == access-repeat ]];then patchname=access-repeat;access=active;fi
  gzip -dc "$A/$patchname-runner.diff.gz"|patch -p0;sha256sum -c "$A/$patchname-runner.sha256";cp "$A/"extract-native-access*.mjs "$W/";;
 *) echo "unknown arm: $ARM" >&2;exit 2;;
esac
node --max-old-space-size=3800 held-gesture-live-run.mjs 1 admission-active observation-pause-holdout 1800 shadow on active shadow physical active withheld multi active withheld physical-rich "$access" shadow shadow mosaic
raw=observation-pause-holdout-mosaic-mosaic-shadow-physical-rich-1.json
node compact-json-stream.mjs "$raw" "$ARM.compact.tmp";mv "$ARM.compact.tmp" "$ARM.compact.json"
case "$ARM" in
 endpoint) node --max-old-space-size=3800 extract-care-proof.mjs "$ARM-proof.json" "$ARM.compact.json" endpoint;;
 entry-*) node --max-old-space-size=3800 extract-care-proof.mjs "$ARM-proof.json" "$ARM.compact.json" entry; if [[ "$ARM" == entry-shadow ]];then sha256sum -c "$A/context-audit.sha256";node --max-old-space-size=3800 audit-entry-context.mjs "$ARM-context.json" "$ARM.compact.json";fi;;
 access-repeat) node --max-old-space-size=3800 extract-native-access-repeat.mjs "$ARM-proof.json" "$ARM.compact.json";;
 *) [[ "$ARM" != baseline ]]||cp "$D/existing-access/extract-native-access-causal.mjs" .;node --max-old-space-size=3800 extract-native-access-causal.mjs "$ARM-proof.json" "$ARM.compact.json";;
esac
