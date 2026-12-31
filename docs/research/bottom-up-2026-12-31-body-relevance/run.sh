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
body="$repo/docs/research/bottom-up-2026-12-31-body-chain"
live="$repo/docs/research/bottom-up-2026-12-31-live-body-chain"
for pkg in "$here" "$live" "$base" "$ret" "$typed" "$reg" "$pred" "$cur" "$peer" "$inq" "$life" "$sel" "$body";do (cd "$pkg";sha256sum -c MANIFEST.sha256);done
lab="$(mktemp -d)";trap 'rm -rf "$lab"' EXIT
mkdir "$lab"/{social,native-lifetime,native-selective-feature,native-body-live}
cd "$lab/social";cp "$base/"* .;cp "$ret/"*.mjs .
mkdir source
git -C "$repo" archive 9826cc3cc9786440d9a3d703f1e37f31b7c4f0c4 src package.json | tar -x -C source
(cd source;patch --batch -p1 < ../source.patch)
sha256sum -c source.sha256;sha256sum -c package.sha256
(cd source;patch --batch -p1 < "$inq/attention-source.patch")
sha256sum -c "$inq/attention-source.sha256"
for dest in native-lifetime native-selective-feature native-body-live;do
 cd "$lab/$dest";cp ../social/*.mjs .;ln -s ../social/source source
 cp "$typed/"{typed-outcome,paid-receipt,custody-opportunity}.mjs .
 cp "$reg/decision-regulation.mjs" .;cp "$cur/predictive-curiosity.mjs" .
 cp "$peer/"{peer-custody-memory,visible-custody-transition}.mjs .
 cp "$inq/"{peer-inquiry,peer-attention}.mjs .
 cp "$pred/native-prediction-port.mjs" .
 cp "$repo/dna/experimental/"{outcome-predictor,general-specific,body-chain-memory}.mjs .
 cp "$life/"{lifetime-run,lifetime-learner}.mjs .
 cp "$body/native-body-chain-port.mjs" .
 sha256sum -c "$life/dependencies.sha256"
done

cd "$lab/native-body-live"
cp "$live/"*.mjs "$live/PROTOCOL.md" "$live/panel.json" "$live/live-compact.json" "$live/freeze.sha256" .
sha256sum -c freeze.sha256
cp "$here/"{PROTOCOL.md,body-relevance-opportunity.mjs,guards-relevance.mjs,audit-relevance.mjs,freeze.sha256} .
cp "$repo/dna/experimental/body-relevance.mjs" .
sha256sum -c freeze.sha256
cp panel.json extended-panel.json
node guards-relevance.mjs
for i in 0 1;do node live-run.mjs "$i" shadow extended 960;done
node audit-relevance.mjs
sha256sum -c "$here/expected.sha256"
cp "$here/"{CAUSAL-PROTOCOL.md,body-source.patch,relevance-run.mjs,causal-freeze.sha256,audit-causal.mjs} .
sha256sum -c causal-freeze.sha256
(cd source;patch --batch -p1 < "$here/body-source.patch")
printf '%s  %s\n' d61ae13c9f1fc76e255c6fea50636cd8bfd77b126dbf410f0d09ee5001ec8bbb source/src/discovery.js | sha256sum -c
for mode in body-active body-withheld continuation-only;do node relevance-run.mjs 0 "$mode" extended 960;done
node audit-causal.mjs
sha256sum -c "$here/expected-causal.sha256"
