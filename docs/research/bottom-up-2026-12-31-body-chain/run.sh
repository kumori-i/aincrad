#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$here" rev-parse --show-toplevel)"
base="$repo/docs/research/bottom-up-2026-12-28"
ret="$repo/docs/research/bottom-up-2026-12-28-retention"
typed="$repo/docs/research/bottom-up-2026-12-30-native-custody"
reg="$repo/docs/research/bottom-up-2026-12-30-native-regulation"
pred="$repo/docs/research/bottom-up-2026-12-31-outcome-prediction"
cur="$repo/docs/research/bottom-up-2026-12-31-predictive-curiosity"
peer="$repo/docs/research/bottom-up-2026-12-31-peer-custody"
inq="$repo/docs/research/bottom-up-2026-12-31-peer-inquiry"
life="$repo/docs/research/bottom-up-2026-12-31-native-lifetime"
sel="$repo/docs/research/bottom-up-2026-12-31-selective-feature"
for pkg in "$here" "$base" "$ret" "$typed" "$reg" "$pred" "$cur" "$peer" "$inq" "$life" "$sel";do (cd "$pkg";sha256sum -c MANIFEST.sha256);done
lab="$(mktemp -d)";trap 'rm -rf "$lab"' EXIT
mkdir "$lab"/{social,native-lifetime,native-selective-feature,native-body-chain}
cd "$lab/social";cp "$base/"* .;cp "$ret/"*.mjs .
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source;patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256;sha256sum -c package.sha256
for dest in native-lifetime native-selective-feature native-body-chain;do cp ./*.mjs "$lab/$dest/";ln -s ../social/source "$lab/$dest/source";done
for dest in native-lifetime native-selective-feature native-body-chain;do
 cd "$lab/$dest"
 cp "$typed/"{typed-outcome,paid-receipt,custody-opportunity}.mjs .
 cp "$reg/decision-regulation.mjs" .;cp "$cur/predictive-curiosity.mjs" .
 cp "$peer/"{peer-custody-memory,visible-custody-transition}.mjs .
 cp "$inq/"{peer-inquiry,peer-attention}.mjs .
 cp "$pred/native-prediction-port.mjs" .
 cp "$repo/dna/experimental/"{outcome-predictor,general-specific}.mjs .
done
for dest in native-lifetime native-selective-feature;do
 cd "$lab/$dest";cp "$life/"{lifetime-run,lifetime-learner}.mjs .
 rm source;cp -a ../social/source source
 (cd source;patch --batch -p1 < "$inq/attention-source.patch")
 sha256sum -c "$inq/attention-source.sha256";sha256sum -c "$life/dependencies.sha256"
 if [ "$dest" = native-lifetime ];then cp "$life/panel.json" long-panel.json;for i in 0 1;do for m in active shadow;do node lifetime-run.mjs "$i" "$m" long 480;done;done
 else cp "$sel/panel.json" mixed-panel.json;for i in 0 1;do node lifetime-run.mjs "$i" shadow mixed 480;done
 fi
done
cd "$lab/native-body-chain"
cp "$here/"*.mjs "$here/"*.md "$here/"*.sha256 .
cp "$repo/dna/experimental/body-chain-memory.mjs" .
sha256sum -c freeze.sha256;sha256sum -c guard-check.sha256;sha256sum -c followthrough-check.sha256
node guards-body-chain.mjs;node audit-body-chain.mjs;node audit-followthrough.mjs
sha256sum -c expected.sha256
