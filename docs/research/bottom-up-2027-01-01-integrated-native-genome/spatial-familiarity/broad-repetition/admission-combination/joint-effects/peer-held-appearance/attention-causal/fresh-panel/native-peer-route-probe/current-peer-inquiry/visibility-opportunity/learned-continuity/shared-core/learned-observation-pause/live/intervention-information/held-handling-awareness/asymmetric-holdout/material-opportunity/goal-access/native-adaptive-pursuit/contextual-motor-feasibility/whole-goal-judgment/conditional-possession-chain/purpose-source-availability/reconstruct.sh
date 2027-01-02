#!/usr/bin/env bash
set -euo pipefail
D="$(cd "$(dirname "$0")"&&pwd)"
L="${1:?scratch directory}";V="${2:?learned-method|held-inquiry|direct-held|initiation|resource-availability}";P="${3:-fresh}"
bash "$D/../reconstruct-native-chain-host.sh" "$L" fresh
W="$(cd "$L/work"&&pwd)"
if [[ "$P" == prior ]];then
  N="$(cd "$D/../.."&&pwd)"
  cp "$N/richer-native-opportunities/mosaic/observation-pause-holdout-panel.json" "$W/"
fi
cd "$W"
apply_layer(){
 A="$D/$1"
 if [[ -d "$A/source" ]];then cp -a "$A/source/." "$W/source/";fi
 cp "$A/"*.mjs "$W/"
 for f in "$A/"*.diff.gz;do [[ -e "$f" ]]||continue;gzip -dc "$f"|patch -p0;done
 sha256sum -c "$A/freeze.sha256"
}
apply_layer learned-method
case "$V" in
 learned-method) node test-learned-purpose-reassessment.mjs;node test-own-purpose-stall.mjs;;
 held-inquiry) apply_layer held-inquiry;node test-blocked-purpose-inquiry.mjs;;
 direct-held) apply_layer held-inquiry;apply_layer direct-held;node test-blocked-purpose-inquiry.mjs;node test-own-held-purpose-relief.mjs;;
 initiation) apply_layer initiation;node test-purpose-initiation-judgment.mjs;;
 resource-availability) apply_layer resource-availability;node test-own-resource-availability.mjs;;
 *) echo "Unknown variant" >&2;exit 2;;
esac
echo "$W"
