#!/usr/bin/env bash
set -euo pipefail
access="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$access" rev-parse --show-toplevel)"
here="$repo/docs/research/bottom-up-2026-12-31-agency-fresh"
(cd "$access";sha256sum -c MANIFEST.sha256)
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

true # only frozen source/panel needed for fresh selection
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



route="$repo/docs/research/bottom-up-2026-12-31-route-frontier"
(cd "$route";sha256sum -c MANIFEST.sha256)
causal="$repo/docs/research/bottom-up-2026-12-31-agency-causal"
(cd "$causal";sha256sum -c MANIFEST.sha256)
mkdir "$lab/native-agency-fresh"
cd "$lab/native-agency-fresh"
cp "$here/"{PROTOCOL.md,select.mjs,prior-starts.json,freeze.sha256,audit-fresh.mjs,audit-freeze.sha256,route-port-freeze.sha256,audit-fresh-opportunities.mjs,opportunity-audit-freeze.sha256} .
for m in shadow active;do
 mkdir "$m"
 cp ../native-genome-lifecycle/*.mjs "$m/"
 cp -aL ../native-genome-lifecycle/source "$m/source"
 cp "$liveAgency/"{agency-displacement.mjs,native-agency-port.mjs,agency-port.patch} "$m/"
 (cd "$m";patch --batch native-genome-port.mjs < agency-port.patch)
 patch --batch "$m/source/src/discovery.js" < "$anchor/discovery-anchor.patch"
 patch --batch "$m/source/src/discovery.js" < "$causal/discovery-agency.patch"
 patch --batch "$m/source/src/controller.js" < "$causal/controller-agency.patch"
 cp "$causal/"{agency-inquiry.mjs,agency-causal-run.mjs} "$m/"
 cp "$route/route-memory/native-route-port.mjs" "$m/"
done
ln -s shadow/source source
cp ../native-genome-lifecycle/peer-cue.mjs .
node select.mjs
for m in shadow active;do cp panel.json "$m/unified-panel.json";done
sha256sum -c freeze.sha256;sha256sum -c audit-freeze.sha256;sha256sum -c route-port-freeze.sha256;sha256sum -c opportunity-audit-freeze.sha256
cmp panel.json "$here/panel.json"
cmp geometry-summary.json "$here/geometry-summary.json"
for i in 0 1;do
 (cd shadow;node agency-causal-run.mjs "$i" unified-shadow unified 1080 shadow)
 node audit-fresh.mjs
 if node --input-type=module -e 'import fs from "node:fs";process.exit(JSON.parse(fs.readFileSync("fresh-results.json")).sites[Number(process.argv[1])].shadowOffers.length?0:1)' "$i";then
  (cd active;node agency-causal-run.mjs "$i" unified-shadow unified 1080 active)
  node audit-fresh.mjs
 fi
done

cmp fresh-results.json "$here/fresh-results.json"
node audit-fresh-opportunities.mjs
cmp fresh-opportunity-results.json "$here/fresh-opportunity-results.json"
mkdir "$lab/native-deferred-inquiry"
cd "$lab/native-deferred-inquiry"
cp "$here/deferred/"{PROTOCOL.md,audit-deferred.mjs,audit-freeze.sha256,deferred-agency-inquiry.mjs,freeze.sha256,guards-retention.mjs,inquiry-retention.mjs} .
sha256sum -c freeze.sha256;sha256sum -c audit-freeze.sha256
node guards-retention.mjs
node audit-deferred.mjs
cmp deferred-results.json "$here/deferred/deferred-results.json"

mkdir "$lab/native-social-access"
cd "$lab/native-social-access"
cp ../native-agency-fresh/shadow/peer-cue.mjs .
cp "$access/"{PROTOCOL.md,social-access.mjs,audit-access.mjs,freeze.sha256,discovery-access.patch,audit-live-access.mjs,live-freeze.sha256,guards-access.mjs,guard-freeze.sha256} .
sha256sum -c freeze.sha256;sha256sum -c guard-freeze.sha256
node audit-access.mjs
cmp access-results.json "$access/access-results.json"
node guards-access.mjs
mkdir active
cp ../native-agency-fresh/shadow/*.mjs ../native-agency-fresh/shadow/unified-panel.json active/
cp -aL ../native-agency-fresh/shadow/source active/source
cp "$access/"{social-access.mjs,access-run.mjs} active/
patch --batch active/source/src/discovery.js < discovery-access.patch
sha256sum -c live-freeze.sha256
(cd active; node access-run.mjs 0 unified-shadow unified 240 active)
node audit-live-access.mjs
cp "$access/"{MASKING-PROTOCOL.md,access-code-blind.mjs,audit-code-blind.mjs,code-blind-freeze.sha256,audit-code-blind-live.mjs,code-blind-live-freeze.sha256} .
sha256sum -c code-blind-freeze.sha256
node audit-code-blind.mjs
cmp code-blind-results.json "$access/code-blind-results.json"
mkdir code-blind
cp -a active/. code-blind/
cp "$access/"{access-code-blind.mjs,access-code-blind-run.mjs} code-blind/
sha256sum -c code-blind-live-freeze.sha256
(cd code-blind;node access-code-blind-run.mjs 0 unified-shadow unified 240 active)
node audit-code-blind-live.mjs
cp "$access/"{availability-memory.mjs,guards-availability-memory.mjs,audit-availability-memory.mjs,memory-freeze.sha256} .
sha256sum -c memory-freeze.sha256
node guards-availability-memory.mjs
node audit-availability-memory.mjs
cmp availability-memory-results.json "$access/availability-memory-results.json"
mkdir "$lab/native-contact-visibility"
cd "$lab/native-contact-visibility"
cp "$access/visibility/"{PROTOCOL.md,audit-contact-visibility.mjs,freeze.sha256} .
sha256sum -c freeze.sha256
node audit-contact-visibility.mjs
cmp contact-visibility-results.json "$access/visibility/contact-visibility-results.json"
cmp "$lab/native-social-access/access-live-results.json" "$access/access-live-results.json"
cmp "$access/availability-memory.mjs" "$repo/dna/experimental/availability-memory.mjs"
cmp "$lab/native-social-access/code-blind-live-results.json" "$access/code-blind-live-results.json"
