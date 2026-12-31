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
boundary="$repo/docs/research/bottom-up-2026-12-31-boundary-observation"
attention="$repo/docs/research/bottom-up-2026-12-31-curiosity-attention"
unified="$repo/docs/research/bottom-up-2026-12-31-unified-genome"
enriched="$repo/docs/research/bottom-up-2026-12-31-opportunity-enriched"
factory="$repo/docs/research/bottom-up-2026-12-31-developmental-genome-runtime"
long="$repo/docs/research/bottom-up-2026-12-31-long-life"
anchor="$repo/docs/research/bottom-up-2026-12-31-anchor-study"
liveAgency="$repo/docs/research/bottom-up-2026-12-31-agency-live"
for pkg in "$here" "$anchor" "$liveAgency" "$long" "$factory" "$enriched" "$unified" "$attention" "$boundary" "$holdout" "$intention" "$relevance" "$live" "$base" "$ret" "$typed" "$reg" "$pred" "$cur" "$peer" "$inq" "$life" "$sel" "$body";do (cd "$pkg";sha256sum -c MANIFEST.sha256);done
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

cp "$holdout/panel.json" fresh-panel.json
mkdir "$lab/native-boundary-repair"
cd "$lab/native-boundary-repair"
cp ../native-body-live/*.mjs ../native-body-live/fresh-panel.json .
cp -aL ../native-body-live/source source
cp "$boundary/"{PROTOCOL.md,edge-source.patch,freeze.sha256,guards-edge.mjs} .
sha256sum -c freeze.sha256
(cd source;patch --batch -p1 < "$boundary/edge-source.patch")
printf '%s  %s\n' da883455d1f22d3186c0dcef25334ec28830efc907f0116dbdacace2aa129097 source/src/ozark-world-geometry.js | sha256sum -c

mkdir "$lab/native-unified"
cd "$lab/native-unified"
cp ../native-boundary-repair/*.mjs .
cp -a ../native-boundary-repair/source source
cp "$attention/"{predictive-change.mjs,learning-progress-opportunity.mjs,curiosity-attention.mjs} .
cp "$unified/"{unified-arbitration.mjs,lifetime-predict.patch,unified-run.mjs,guards-unified.mjs,audit-unified.mjs} .
cp "$enriched/"{PROTOCOL.md,select.mjs,prior-starts.json,freeze.sha256,WATER-AUDIT.md,enriched-run.mjs,audit-water.mjs,water-freeze.sha256} .
patch --batch -p1 < lifetime-predict.patch
printf '%s  %s\n' 8b913275a097879b3e404ec7ec278c678f536a0bc315fe7d966b738852125dfc lifetime-learner.mjs | sha256sum -c

node select.mjs
sha256sum -c freeze.sha256
cp panel.json unified-panel.json
node guards-unified.mjs
sha256sum -c water-freeze.sha256

node enriched-run.mjs 0 unified-shadow unified 960
ln -s native-unified "$lab/native-opportunity-enriched"
mkdir "$lab/native-genome-lifecycle"
cd "$lab/native-genome-lifecycle"
cp ../native-unified/*.mjs ../native-unified/unified-panel.json .
cp -a ../native-unified/source source
cp "$factory/"{PROTOCOL.md,developmental-genome.mjs,native-genome-port.mjs,lifetime-injection.patch,body-injection.patch,lifecycle-run.mjs,freeze.sha256,guards-lifecycle.mjs,audit-lifecycle.mjs} .
sha256sum -c freeze.sha256
patch --batch -p1 < lifetime-injection.patch
patch --batch -p1 < body-injection.patch
node guards-lifecycle.mjs


mkdir "$lab/native-long-life"
cd "$lab/native-long-life"
cp ../native-genome-lifecycle/*.mjs .
ln -s ../native-genome-lifecycle/source source
cp "$long/"{PROTOCOL.md,long-run.mjs,unified-panel.json,freeze.sha256,checkpoint.patch,checkpoint-freeze.sha256,CHECKPOINT-ADDENDUM.md} .
sha256sum -c freeze.sha256
cp long-run.mjs checkpoint-run.mjs
patch --batch checkpoint-run.mjs < checkpoint.patch
sha256sum -c checkpoint-freeze.sha256
node checkpoint-run.mjs 0 unified-shadow unified 1920
mkdir "$lab/native-anchor-study"
cd "$lab/native-anchor-study"
cp "$anchor/"{PROTOCOL.md,anchor-diagnostic.mjs,anchor-run.mjs,guards-anchor.mjs,discovery-anchor.patch,freeze.sha256,audit-anchor.mjs,audit-freeze.sha256} .
for m in original consistent;do
 mkdir "$m"
 cp ../native-genome-lifecycle/*.mjs ../native-genome-lifecycle/unified-panel.json "$m/"
 cp -aL ../native-genome-lifecycle/source "$m/source"
 cp anchor-run.mjs anchor-diagnostic.mjs "$m/"
done
patch --batch consistent/source/src/discovery.js < discovery-anchor.patch
sha256sum -c freeze.sha256
sha256sum -c audit-freeze.sha256
node guards-anchor.mjs
for m in original consistent;do (cd "$m";node anchor-run.mjs 0 unified-shadow unified 1080);done
node audit-anchor.mjs
cmp anchor-results.json "$anchor/anchor-results.json"

# Live observer must have a separately verified prior result before active choice.
test -f "$liveAgency/agency-live-results.json"
mkdir "$lab/native-agency-causal"
cd "$lab/native-agency-causal"
cp "$here/"{PROTOCOL.md,agency-inquiry.mjs,agency-causal-run.mjs,discovery-agency.patch,controller-agency.patch,freeze.sha256,audit-agency-causal.mjs,audit-freeze.sha256,guards-inquiry.mjs,peer-cue.mjs,guard-freeze.sha256} .
for f in freeze audit-freeze guard-freeze;do sha256sum -c "$f.sha256";done
node guards-inquiry.mjs
for m in shadow active;do
 mkdir "$m"
 cp ../native-genome-lifecycle/*.mjs ../native-genome-lifecycle/unified-panel.json "$m/"
 cp -aL ../native-anchor-study/consistent/source "$m/source"
 cp "$liveAgency/"{agency-displacement.mjs,native-agency-port.mjs,agency-port.patch} "$m/"
 (cd "$m";patch --batch native-genome-port.mjs < agency-port.patch)
 patch --batch "$m/source/src/discovery.js" < discovery-agency.patch
 patch --batch "$m/source/src/controller.js" < controller-agency.patch
 cp agency-inquiry.mjs agency-causal-run.mjs "$m/"
done
(cd shadow;node agency-causal-run.mjs 0 unified-shadow unified 1080 shadow)
node audit-agency-causal.mjs
if node --input-type=module -e 'import fs from "node:fs";process.exit(JSON.parse(fs.readFileSync("agency-causal-results.json")).shadowOffers.length?0:1)';then
 (cd active;node agency-causal-run.mjs 0 unified-shadow unified 1080 active)
 node audit-agency-causal.mjs
fi
cmp agency-causal-results.json "$here/agency-causal-results.json"
