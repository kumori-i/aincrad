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
relevance="$repo/docs/research/bottom-up-2026-12-31-body-relevance"
intention="$repo/docs/research/bottom-up-2026-12-31-body-intention"
holdout="$repo/docs/research/bottom-up-2026-12-31-intent-holdout"
frontier="$repo/docs/research/bottom-up-2026-12-31-route-frontier"
for pkg in "$here" "$frontier" "$holdout" "$intention" "$relevance" "$live" "$base" "$ret" "$typed" "$reg" "$pred" "$cur" "$peer" "$inq" "$life" "$sel" "$body";do (cd "$pkg";sha256sum -c MANIFEST.sha256);done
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
cp "$relevance/"{PROTOCOL.md,body-relevance-opportunity.mjs,guards-relevance.mjs,freeze.sha256,CAUSAL-PROTOCOL.md,body-source.patch,relevance-run.mjs,causal-freeze.sha256} .
cp "$repo/dna/experimental/body-relevance.mjs" .
sha256sum -c freeze.sha256
sha256sum -c causal-freeze.sha256
(cd source;patch --batch -p1 < "$relevance/body-source.patch")
printf '%s  %s\n' d61ae13c9f1fc76e255c6fea50636cd8bfd77b126dbf410f0d09ee5001ec8bbb source/src/discovery.js | sha256sum -c
cp "$intention/"{PROTOCOL.md,body-intention.mjs,intent-opportunity.mjs,intent-source.patch,intent-run.mjs,guards-intent.mjs,freeze-all.sha256} .
sha256sum -c freeze-all.sha256
(cd source;patch --batch -p1 < "$intention/intent-source.patch")
printf '%s  %s\n' 99e808dca0232dee8ca8337719c06fea8f3281e9d364dd694d4f94446cb2101c source/src/discovery.js | sha256sum -c
node guards-intent.mjs
cp "$holdout/"{PROTOCOL.md,select.mjs,prior-starts.json,panel-freeze.sha256,audit-holdout.mjs,experiment-freeze.sha256} .
node select.mjs
sha256sum -c panel-freeze.sha256
sha256sum -c experiment-freeze.sha256
cp panel.json fresh-panel.json

node intent-run.mjs 0 intent-withheld fresh 960
cp "$frontier/route-memory/"{route-failure-memory.mjs,native-route-port.mjs,audit-route-failure.mjs,guards.mjs} .
node guards.mjs
node audit-route-failure.mjs
cmp route-failure-results.json "$frontier/route-memory/site0-diagnostic.json"
mkdir "$lab/native-frontier-regulation"
cd "$lab/native-frontier-regulation"
cp ../native-body-live/*.mjs ../native-body-live/fresh-panel.json .
cp -aL ../native-body-live/source source
cp "$frontier/"{PROTOCOL.md,frontier-preference.mjs,frontier-source.patch,frontier-run.mjs,freeze.sha256,guards-frontier.mjs,audit-frontier.mjs} .
sha256sum -c freeze.sha256
(cd source;patch --batch -p1 < "$frontier/frontier-source.patch")
printf '%s  %s\n' b6602d1a55318d0f26c4e941758dc06d636d239dc7193f3dc1fcb5f18083edeb source/src/cognition.js 56374a8b669189b658d2b0d26e973b3a759d89941e2ccaf63fd3671a2d55f57a source/src/discovery.js 808dc4b5229e200daa116c250400752310aaa187d38dcc444a4ed0b141f04115 source/src/controller.js | sha256sum -c

mkdir "$lab/native-route-components"
cd "$lab/native-route-components"
cp ../native-frontier-regulation/*.mjs ../native-frontier-regulation/fresh-panel.json .
cp -a ../native-frontier-regulation/source source
cp "$here/"{PROTOCOL.md,route-component-memory.mjs,native-component-port.mjs,component-preference.mjs,component-run.mjs,component-source.patch,freeze.sha256,guards-components.mjs,audit-components.mjs} .
sha256sum -c freeze.sha256
(cd source;patch --batch -p1 < "$here/component-source.patch")
printf '%s  %s\n' bc636582621dc6c281963de1c24149f6d452846299bf78c09ca397fb5d81577d source/src/cognition.js | sha256sum -c
node guards-components.mjs
for mode in component-active component-withheld;do node component-run.mjs 0 "$mode" fresh 360;done
node audit-components.mjs
sha256sum -c "$here/expected.sha256"
