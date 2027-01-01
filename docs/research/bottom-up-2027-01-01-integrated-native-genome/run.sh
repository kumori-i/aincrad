#!/usr/bin/env bash
set -euo pipefail
integrated="$(cd "$(dirname "$0")" && pwd)"
repo="$(git -C "$integrated" rev-parse --show-toplevel)"
assembly="$repo/docs/research/bottom-up-2026-12-31-modular-genome"
(cd "$integrated";sha256sum -c MANIFEST.sha256)
social="$repo/docs/research/bottom-up-2026-12-31-peer-anticipation"
(cd "$assembly";sha256sum -c MANIFEST.sha256)
local="$repo/docs/research/bottom-up-2026-12-31-local-contact-senses"
(cd "$social";sha256sum -c MANIFEST.sha256)
here="$repo/docs/research/bottom-up-2026-12-31-agency-fresh"
(cd "$local";sha256sum -c MANIFEST.sha256)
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
prepare_only=${AINCRAD_PREPARE_ONLY:-0}
replay() { if [ "$prepare_only" = 1 ];then return 0;fi; "$@"; }
if [ "$prepare_only" = 1 ];then
 lab="${AINCRAD_LAB_DIR:?Provide an unused directory for source-only preparation}"
 mkdir "$lab"
 lab="$(cd "$lab" && pwd)"
else
 lab="$(mktemp -d)";trap 'rm -rf "$lab"' EXIT
fi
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

(cd shadow;replay node agency-causal-run.mjs 0 unified-shadow unified 1080 shadow)
mkdir "$lab/native-local-contact"
cd "$lab/native-local-contact"
cp "$local/"{PROTOCOL.md,local-contact-pose.mjs,guards-local-contact.mjs,freeze.sha256,NATIVE-PROTOCOL.md,native-motor.patch,native-freeze.sha256,audit-local-native.mjs} .
sha256sum -c freeze.sha256
node guards-local-contact.mjs
mkdir native
cp ../native-agency-fresh/shadow/*.mjs ../native-agency-fresh/shadow/unified-panel.json native/
cp -aL ../native-agency-fresh/shadow/source native/source
cp "$local/"{local-contact-pose.mjs,local-contact-run.mjs} native/
patch --batch native/motor-presentation.mjs < native-motor.patch
sha256sum -c native-freeze.sha256
(cd native;replay node local-contact-run.mjs 0 unified-shadow unified 240 shadow)
replay node audit-local-native.mjs
mkdir radial
cp "$local/radial/"{PROTOCOL.md,radial-memory.mjs,guards-radial.mjs,audit-radial.mjs,own-motion-calibration.mjs,own-motion-proof.mjs,freeze.sha256,audit-freeze.sha256} radial/
cd radial
sha256sum -c freeze.sha256;sha256sum -c audit-freeze.sha256
cmp own-motion-calibration.mjs "$repo/dna/experimental/own-motion-calibration.mjs"
node guards-radial.mjs
replay node audit-radial.mjs
replay cmp ../native-local-contact-results.json "$local/native-local-contact-results.json"
replay cmp radial-results.json "$local/radial/radial-results.json"
cd "$lab/native-agency-fresh/shadow"
replay node agency-causal-run.mjs 1 unified-shadow unified 1080 shadow
cd "$lab/native-local-contact"
mkdir holdout
cp native/*.mjs native/unified-panel.json holdout/
cp -aL native/source holdout/source
cp "$local/local-contact-holdout-run.mjs" holdout/
cp "$local/"{HOLDOUT-PROTOCOL.md,holdout-freeze.sha256,audit-local-holdout.mjs} .
sha256sum -c holdout-freeze.sha256
(cd holdout;replay node local-contact-holdout-run.mjs 1 unified-shadow unified 1080 shadow)
replay node audit-local-holdout.mjs
cd radial
replay node audit-radial.mjs ../holdout/unified-unified-shadow-1.json radial-holdout-results.json
cd "$lab/native-local-contact"
mkdir access-forecast
cp "$local/access-forecast/"{PROTOCOL.md,access-context-memory.mjs,guards-access-context.mjs,access-code-blind.mjs,peer-cue.mjs,freeze.sha256,audit-access-context.mjs,audit-freeze.sha256} access-forecast/
cd access-forecast
sha256sum -c freeze.sha256;sha256sum -c audit-freeze.sha256
node guards-access-context.mjs
replay node audit-access-context.mjs
replay cmp access-context-results.json "$local/access-forecast/access-context-results.json"
replay node audit-access-context.mjs ../holdout/unified-unified-shadow-1.json access-context-holdout-results.json
cd "$lab/native-local-contact"
mkdir prefix
cp "$local/prefix/"{PROTOCOL.md,prefix-memory.mjs,guards-prefix.mjs,audit-prefix.mjs,radial-memory.mjs,own-motion-calibration.mjs,own-motion-proof.mjs,freeze.sha256,audit-freeze.sha256} prefix/
cd prefix
sha256sum -c freeze.sha256;sha256sum -c audit-freeze.sha256
node guards-prefix.mjs
replay node audit-prefix.mjs
replay sha256sum -c "$local/prefix/expected.sha256"
replay node audit-prefix.mjs ../holdout/unified-unified-shadow-1.json prefix-holdout-results.json
cd "$lab/native-local-contact"
mkdir live-radial
cp native/*.mjs native/unified-panel.json live-radial/
cp -aL native/source live-radial/source
cp radial/{radial-memory.mjs,own-motion-calibration.mjs,own-motion-proof.mjs} live-radial/
cp prefix/prefix-memory.mjs live-radial/
cp "$local/live-radial/"{native-radial-port.mjs,live-radial-run.mjs} live-radial/
cp "$local/live-radial/"{LIVE-RADIAL-PROTOCOL.md,native-radial-port.patch,audit-live-radial.mjs,live-radial-freeze.sha256,audit-radial-port-replay.mjs,radial-port-replay-freeze.sha256} .
patch --batch live-radial/native-genome-port.mjs < native-radial-port.patch
sha256sum -c live-radial-freeze.sha256;sha256sum -c radial-port-replay-freeze.sha256
replay node audit-radial-port-replay.mjs
replay cmp radial-port-replay-results.json "$local/live-radial/radial-port-replay-results.json"
(cd live-radial;replay node live-radial-run.mjs 0 unified-shadow unified 240 shadow)
replay node audit-live-radial.mjs
cd "$lab/native-local-contact"
mkdir prefix-general
cp "$local/prefix-general/"{PROTOCOL.md,CONTEXT-PROTOCOL.md,FEATURE-PROTOCOL.md,prefix-general.mjs,prefix-memory.mjs,radial-memory.mjs,own-motion-calibration.mjs,own-motion-proof.mjs,guards-prefix-general.mjs,audit-prefix-general.mjs,freeze.sha256,native-general-prefix-port.mjs,replay-general-port.mjs,audit-access-motion-context.mjs,context-freeze.sha256,audit-access-feature.mjs,feature-freeze.sha256,outcome-predictor.mjs,general-specific.mjs,feature-predictor.mjs,selective-feature.mjs} prefix-general/
cd prefix-general
sha256sum -c freeze.sha256;sha256sum -c context-freeze.sha256;sha256sum -c feature-freeze.sha256
node guards-prefix-general.mjs
replay node audit-prefix-general.mjs
replay node replay-general-port.mjs
replay node audit-access-motion-context.mjs
replay node audit-access-feature.mjs
replay sha256sum -c "$local/prefix-general/expected.sha256"
replay node audit-prefix-general.mjs ../holdout/unified-unified-shadow-1.json prefix-general-holdout-results.json
replay node replay-general-port.mjs ../holdout/unified-unified-shadow-1.json prefix-general-holdout-results.json general-port-holdout-results.json
replay node audit-access-motion-context.mjs ../holdout/unified-unified-shadow-1.json access-motion-context-holdout-results.json general-port-holdout-results.json
replay node audit-access-feature.mjs ../holdout/unified-unified-shadow-1.json access-feature-holdout-results.json general-port-holdout-results.json
cd "$lab/native-local-contact"
replay cmp native-local-holdout-results.json "$local/native-local-holdout-results.json"
(cd radial;replay sha256sum -c "$local/radial/holdout-expected.sha256")
(cd prefix;replay sha256sum -c "$local/prefix/holdout-expected.sha256")
(cd access-forecast;replay sha256sum -c "$local/access-forecast/holdout-expected.sha256")
(cd prefix-general;replay sha256sum -c "$local/prefix-general/holdout-expected.sha256")
cmp "$local/radial/radial-memory.mjs" "$repo/dna/experimental/radial-memory.mjs"
cmp "$local/prefix/prefix-memory.mjs" "$repo/dna/experimental/prefix-memory.mjs"
replay cmp "$lab/native-local-contact/live-radial-results.json" "$local/live-radial/live-radial-results.json"

mkdir "$lab/native-peer-anticipation"
cd "$lab/native-peer-anticipation"
cp "$social/"{PROTOCOL.md,peer-anticipation.mjs,guards-peer-anticipation.mjs,peer-cue.mjs,freeze.sha256,audit-peer-anticipation.mjs,general-specific.mjs,outcome-predictor.mjs,audit-freeze.sha256} .
sha256sum -c freeze.sha256;sha256sum -c audit-freeze.sha256
cmp general-specific.mjs "$repo/dna/experimental/general-specific.mjs"
cmp outcome-predictor.mjs "$repo/dna/experimental/outcome-predictor.mjs"
node guards-peer-anticipation.mjs
replay node audit-peer-anticipation.mjs 0
replay node audit-peer-anticipation.mjs 1
replay sha256sum -c "$social/expected.sha256"
mkdir delayed
cp "$social/delayed/"{PROTOCOL.md,delayed-social-memory.mjs,guards-delayed-social.mjs,peer-cue.mjs,freeze.sha256,audit-delayed-social.mjs,audit-freeze.sha256,REFUSAL-PROTOCOL.md,refusal-proof.mjs,delayed-refusal-memory.mjs,audit-delayed-refusal.mjs,guards-refusal.mjs,refusal-freeze.sha256} delayed/
cd delayed
sha256sum -c freeze.sha256;sha256sum -c audit-freeze.sha256;sha256sum -c refusal-freeze.sha256
node guards-delayed-social.mjs;node guards-refusal.mjs
for i in 0 1;do
 replay node audit-delayed-social.mjs "$i"
 replay node audit-delayed-refusal.mjs "$i"
 replay cmp "delayed-social-$i-results.json" "$social/delayed/delayed-social-$i-results.json"
 replay cmp "delayed-refusal-$i-results.json" "$social/delayed/delayed-refusal-$i-results.json"
done
cp "$social/delayed/"{INQUIRY-PROTOCOL.md,audit-delayed-inquiry.mjs,peer-inquiry.mjs,outcome-predictor.mjs,general-specific.mjs,inquiry-freeze.sha256} .
sha256sum -c inquiry-freeze.sha256
replay node audit-delayed-inquiry.mjs
replay cmp delayed-inquiry-results.json "$social/delayed/delayed-inquiry-results.json"
cd "$lab/native-peer-anticipation"
mkdir live-social
cp ../native-local-contact/live-radial/*.mjs ../native-local-contact/live-radial/unified-panel.json live-social/
cp -aL ../native-local-contact/live-radial/source live-social/source
cp "$social/peer-anticipation.mjs" "$social/delayed/delayed-refusal-memory.mjs" "$social/delayed/refusal-proof.mjs" live-social/
cp "$social/live-social/"{live-social-run.mjs,native-social-anticipation-port.mjs} live-social/
cp "$social/live-social/"{LIVE-SOCIAL-PROTOCOL.md,live-social-port.patch,audit-social-port-replay.mjs,audit-live-social.mjs,live-social-freeze.sha256} .
patch --batch live-social/native-genome-port.mjs < live-social-port.patch
sha256sum -c live-social-freeze.sha256
replay node audit-social-port-replay.mjs
replay cmp social-port-replay-results.json "$social/live-social/social-port-replay-results.json"
(cd live-social;replay node live-social-run.mjs 0 unified-shadow unified 240 shadow)
replay node audit-live-social.mjs

mkdir "$lab/native-modular-genome"
cd "$lab/native-modular-genome"
cp "$assembly/"{PROTOCOL.md,modular-developmental-genome.mjs,guards-modular-genome.mjs,developmental-genome.mjs,general-specific.mjs,outcome-predictor.mjs,body-chain-memory.mjs,unified-arbitration.mjs,freeze.sha256,NATIVE-PROTOCOL.md,native-modular-port.patch,audit-native-modular.mjs,native-freeze.sha256} .
sha256sum -c freeze.sha256
node guards-modular-genome.mjs
mkdir native
cp ../native-peer-anticipation/live-social/*.mjs ../native-peer-anticipation/live-social/unified-panel.json native/
cp -aL ../native-peer-anticipation/live-social/source native/source
cp modular-developmental-genome.mjs native/
patch --batch native/native-genome-port.mjs < native-modular-port.patch
sha256sum -c native-freeze.sha256
(cd native;replay node live-social-run.mjs 0 unified-shadow unified 240 shadow)
replay node audit-native-modular.mjs
replay cmp native-modular-results.json "$assembly/native-modular-results.json"
cmp "$assembly/modular-developmental-genome.mjs" "$repo/dna/experimental/modular-developmental-genome.mjs"

mkdir "$lab/native-integrated-genome"
cd "$lab/native-integrated-genome"
mkdir native
cp ../native-modular-genome/native/*.mjs ../native-modular-genome/native/unified-panel.json native/
cp -aL ../native-modular-genome/native/source native/source
appraisalLive="$repo/docs/research/bottom-up-2026-12-31-functional-appraisal-live"
expressionLive="$repo/docs/research/bottom-up-2026-12-31-expression-live"
compact="$repo/docs/research/bottom-up-2026-12-31-native-consolidation"
cp "$appraisalLive/functional-appraisal.mjs" native/
cp "$expressionLive/"{expression-pose.mjs,expression-association.mjs,expression-temporal.mjs,native-expression-port.mjs} native/
cp "$appraisalLive/native-appraisal-port.mjs" native/
patch --batch native/native-appraisal-port.mjs < "$expressionLive/expression-projection.patch"
cp "$compact/"{native-consolidation-port.mjs,consolidating-predictor.mjs} native/
cp "$integrated/integrated-genome-run.mjs" native/
cp "$integrated/"{PROTOCOL.md,audit-integrated.mjs,guards-integrated-appraisal.mjs,integrated-genome.patch,integrated-appraisal.patch,freeze.sha256} .
patch --batch native/native-genome-port.mjs < integrated-genome.patch
patch --batch native/native-appraisal-port.mjs < integrated-appraisal.patch
sha256sum -c freeze.sha256
replay node guards-integrated-appraisal.mjs
(cd native;replay node integrated-genome-run.mjs 0 unified-shadow unified 240 shadow)
replay node audit-integrated.mjs
replay cmp integrated-results.json "$integrated/integrated-results.json"
mkdir fresh
cp native/*.mjs native/unified-panel.json fresh/
cp -aL native/source fresh/source
cp "$integrated/"{integrated-fresh-run.mjs,fresh-panel.json} fresh/
cp "$integrated/"{FRESH-PROTOCOL.md,audit-integrated-fresh.mjs,fresh-freeze.sha256} .
sha256sum -c fresh-freeze.sha256
cp "$integrated/"{APPRAISAL-CHOICE-PROTOCOL.md,audit-appraisal-choice.mjs,appraisal-choice-freeze.sha256,FRESH-SOCIAL-VALIDATION.md,audit-fresh-social.mjs,social-validation-freeze.sha256} .
sha256sum -c appraisal-choice-freeze.sha256;sha256sum -c social-validation-freeze.sha256
for i in 0 1 2 3;do
 seconds=480; if [ "$i" -lt 2 ];then seconds=900;fi
 (cd fresh;replay node integrated-fresh-run.mjs "$i" unified-shadow fresh "$seconds" shadow)
 replay node audit-integrated-fresh.mjs
 replay node audit-appraisal-choice.mjs
 replay node audit-fresh-social.mjs
 if [ "$i" -eq 0 ];then
   replay cmp integrated-fresh-results.json "$integrated/partial/site0-integrated-results.json"
   replay cmp appraisal-choice-results.json "$integrated/partial/site0-appraisal-choice-results.json"
   replay cmp fresh-social-validation-results.json "$integrated/partial/site0-social-validation-results.json"
 fi
 if [ "$i" -eq 1 ];then
   replay cmp integrated-fresh-results.json "$integrated/partial/site1-integrated-results.json"
   replay cmp appraisal-choice-results.json "$integrated/partial/site1-appraisal-choice-results.json"
   replay cmp fresh-social-validation-results.json "$integrated/partial/site1-social-validation-results.json"
 fi
done
cp "$integrated/"{select-fresh-causal.mjs,audit-selected-causal.mjs,selected-freeze.sha256} .
cp "$integrated/integrated-selected-run.mjs" fresh/
sha256sum -c selected-freeze.sha256
replay node select-fresh-causal.mjs
replay cmp integrated-fresh-results.json "$integrated/integrated-fresh-results.json"
replay cmp appraisal-choice-results.json "$integrated/appraisal-choice-results.json"
replay cmp fresh-social-validation-results.json "$integrated/fresh-social-validation-results.json"
replay cmp fresh-causal-selection.json "$integrated/fresh-causal-selection.json"
cp "$repo/dna/experimental/context-appraisal.mjs" fresh/
cp "$integrated/audit-context-appraisal.mjs" .
replay node audit-context-appraisal.mjs
replay cmp context-appraisal-results.json "$integrated/context-appraisal-results.json"
(cd fresh;replay node integrated-selected-run.mjs 0 selected-active fresh 300 active)
replay node audit-selected-causal.mjs
replay cmp fresh-selected-causal-results.json "$integrated/fresh-selected-causal-results.json"

contextLive="$integrated/context-live"
packageFirst="$repo/docs/research/bottom-up-2027-01-01-package-first-genome"
(cd "$packageFirst";sha256sum -c MANIFEST.sha256)
mkdir "$lab/native-context-binding"
cd "$lab/native-context-binding"
mkdir fresh
cp ../native-integrated-genome/native/*.mjs fresh/
cp -aL ../native-integrated-genome/native/source fresh/source
for f in developmental-genome modular-developmental-genome general-specific outcome-predictor body-chain-memory unified-arbitration agency-displacement functional-appraisal expression-association expression-pose expression-temporal radial-memory prefix-memory own-motion-calibration consolidating-predictor visual-context peer-anticipation delayed-social-memory context-appraisal;do cp "$repo/dna/experimental/$f.mjs" fresh/;done
patch --batch fresh/native-social-anticipation-port.mjs < "$packageFirst/portable-social-adapter.patch"
cp "$contextLive/"{PROTOCOL.md,native-context-appraisal-port.mjs,context-attention-gate.mjs,context-genome-port.patch,audit-live-context.mjs,guards-context-attention.mjs,freeze.sha256} .
cp "$contextLive/"{native-context-appraisal-port.mjs,context-attention-gate.mjs,context-live-run.mjs} fresh/
cp "$integrated/fresh-panel.json" fresh/
patch --batch fresh/native-genome-port.mjs < context-genome-port.patch
sha256sum -c freeze.sha256
node guards-context-attention.mjs
(cd fresh;replay node context-live-run.mjs 3 unified-shadow fresh 240 shadow)
replay node audit-live-context.mjs
replay cmp live-context-results.json "$contextLive/live-context-results.json"
cp "$contextLive/"{CAUSAL-PROTOCOL.md,audit-context-causal.mjs,causal-freeze.sha256} .
cp "$contextLive/context-causal-run.mjs" fresh/
sha256sum -c causal-freeze.sha256
(cd fresh;replay node context-causal-run.mjs 3 context-active fresh 240 shadow)
(cd fresh;replay node context-causal-run.mjs 3 attention-active fresh 240 shadow)
replay node audit-context-causal.mjs
replay cmp context-causal-results.json "$contextLive/context-causal-results.json"
cp "$contextLive/audit-context-retention.mjs" .
replay node audit-context-retention.mjs
replay cmp context-retention-results.json "$contextLive/context-retention-results.json"

delayed="$integrated/delayed-opportunities"
mkdir "$lab/native-delayed-opportunity"
cd "$lab/native-delayed-opportunity"
cp "$delayed/"{PROTOCOL.md,audit-delayed-opportunities.mjs,freeze.sha256} .
sha256sum -c freeze.sha256
replay node audit-delayed-opportunities.mjs
replay cmp delayed-opportunities-results.json "$delayed/delayed-opportunities-results.json"

lifetimeBoundary="$integrated/lifetime-boundary"
mkdir "$lab/native-lifetime-boundary"
cd "$lab/native-lifetime-boundary"
mkdir fresh
cp ../native-context-binding/fresh/*.mjs ../native-context-binding/fresh/fresh-panel.json fresh/
cp -aL ../native-context-binding/fresh/source fresh/source
cp "$repo/dna/experimental/lifetime-history.mjs" fresh/
cp "$lifetimeBoundary/"{PROTOCOL.md,lifetime-boundary-port.mjs,freeze.sha256,audit-boundary.mjs} .
cp "$lifetimeBoundary/"{lifetime-boundary-port.mjs,lifetime-boundary-run.mjs} fresh/
sha256sum -c freeze.sha256
(cd fresh;replay node lifetime-boundary-run.mjs 3 unified-shadow fresh 240 shadow)
replay node audit-boundary.mjs
replay cmp boundary-audit-results.json "$lifetimeBoundary/boundary-audit-results.json"

lifetimeContinuation="$integrated/lifetime-continuation"
mkdir "$lab/native-lifetime-continuation"
cd "$lab/native-lifetime-continuation"
mkdir fresh
cp ../native-lifetime-boundary/fresh/*.mjs ../native-lifetime-boundary/fresh/fresh-panel.json fresh/
cp -aL ../native-lifetime-boundary/fresh/source fresh/source
cp "$lifetimeContinuation/"{PROTOCOL.md,freeze.sha256,audit-continuation.mjs} .
cp "$lifetimeContinuation/lifetime-continuation-run.mjs" fresh/
sha256sum -c freeze.sha256
(cd fresh;replay node lifetime-continuation-run.mjs 3 unified-shadow fresh 480 shadow)
replay node audit-continuation.mjs
replay cmp continuation-audit-results.json "$lifetimeContinuation/continuation-audit-results.json"
cp "$lifetimeContinuation/"{OPTIONS-PROTOCOL.md,audit-history-options.mjs,options-freeze.sha256} .
sha256sum -c options-freeze.sha256
replay node audit-history-options.mjs
replay cmp history-options-results.json "$lifetimeContinuation/history-options-results.json"
cp "$lifetimeContinuation/"{CAUSAL-PROTOCOL.md,historical-option.mjs,audit-history-causal.mjs,audit-history-option-parity.mjs,audit-history-physical-observation.mjs,history-causal-freeze.sha256} .
cp "$lifetimeContinuation/"{historical-option.mjs,history-causal-run.mjs} fresh/
sha256sum -c history-causal-freeze.sha256
replay node audit-history-option-parity.mjs
replay cmp history-option-parity-results.json "$lifetimeContinuation/history-option-parity-results.json"
(cd fresh;replay node history-causal-run.mjs 3 history-active fresh 480 shadow)
(cd fresh;replay node history-causal-run.mjs 3 history-withheld fresh 480 shadow)
replay node audit-history-causal.mjs
replay cmp history-causal-results.json "$lifetimeContinuation/history-causal-results.json"
cp "$lifetimeContinuation/audit-history-physical-observation.mjs" .
replay node audit-history-physical-observation.mjs
replay cmp history-physical-observation-results.json "$lifetimeContinuation/history-physical-observation-results.json"

admission="$integrated/admission-learning"
mkdir "$lab/native-admission-learning"
cd "$lab/native-admission-learning"
cp "$admission/"{PROTOCOL.md,native-admission-port.mjs,admission-opportunity.mjs,audit-admission.mjs,guards-admission-port.mjs,freeze.sha256} .
cp "$repo/dna/experimental/admission-memory.mjs" .
cp ../native-integrated-genome/fresh/peer-cue.mjs .
sha256sum -c freeze.sha256
node guards-admission-port.mjs
replay node audit-admission.mjs
replay cmp admission-audit-results.json "$admission/admission-audit-results.json"
mkdir fresh
cp ../native-integrated-genome/fresh/*.mjs ../native-integrated-genome/fresh/fresh-panel.json fresh/
cp -aL ../native-integrated-genome/fresh/source fresh/source
cp "$admission/"{CAUSAL-PROTOCOL.md,admission-discovery.patch,admission-controller.patch,audit-admission-causal.mjs,causal-freeze.sha256} .
cp "$admission/admission-live-run.mjs" fresh/
cp admission-memory.mjs native-admission-port.mjs admission-opportunity.mjs fresh/
patch --batch fresh/source/src/discovery.js <admission-discovery.patch
patch --batch fresh/source/src/controller.js <admission-controller.patch
sha256sum -c causal-freeze.sha256
(cd fresh;replay node admission-live-run.mjs 1 admission-withheld fresh 420 shadow)
(cd fresh;replay node admission-live-run.mjs 1 admission-active fresh 420 shadow)
replay node audit-admission-causal.mjs
replay cmp admission-causal-results.json "$admission/admission-causal-results.json"

motionCustody="$integrated/motion-custody"
mkdir "$lab/native-motion-custody"
cd "$lab/native-motion-custody"
mkdir fresh
cp ../native-lifetime-continuation/fresh/*.mjs ../native-lifetime-continuation/fresh/fresh-panel.json fresh/
cp -aL ../native-lifetime-continuation/fresh/source fresh/source
cp "$repo/dna/experimental/reach-envelope.mjs" fresh/
cp "$motionCustody/"{native-motion-custody.mjs,motion-custody-run.mjs} fresh/
cp "$motionCustody/"{PROTOCOL.md,MATCHED-ADDENDUM.md,PREDICTION-PROTOCOL.md,freeze.sha256,prediction-freeze.sha256,guards-motion-custody.mjs,audit-motion-custody.mjs,audit-motion-predictor.mjs} .
sha256sum -c freeze.sha256;sha256sum -c prediction-freeze.sha256
node guards-motion-custody.mjs
(cd fresh;replay node motion-custody-run.mjs 3 history-active fresh 480 shadow)
(cd fresh;replay node motion-custody-run.mjs 3 history-withheld fresh 480 shadow)
replay node audit-motion-custody.mjs
replay cmp motion-custody-results.json "$motionCustody/motion-custody-results.json"
replay node audit-motion-predictor.mjs
replay cmp motion-prediction-results.json "$motionCustody/motion-prediction-results.json"

mixed="$integrated/mixed-ecology"
mkdir "$lab/native-mixed-opportunity"
cd "$lab/native-mixed-opportunity"
ln -s ../native-integrated-genome/fresh/source source
cp ../native-integrated-genome/fresh/peer-cue.mjs .
cp "$mixed/"{PROTOCOL.md,HABITAT-PROTOCOL.md,freeze.sha256,habitat-freeze.sha256,runner-freeze.sha256,habitat-output-freeze.sha256,prior-starts.json,select.mjs,select-habitat.mjs,audit-selection-funnel.mjs,audit-mixed.mjs,audit-habitat.mjs} .
sha256sum -c freeze.sha256;sha256sum -c habitat-freeze.sha256
node select.mjs
cmp geometry-summary.json "$mixed/geometry-summary.json"
cmp panel.json "$mixed/panel.json"
cmp animal-identities.json "$mixed/animal-identities.json"
node audit-selection-funnel.mjs
cmp selection-funnel.json "$mixed/selection-funnel.json"
node select-habitat.mjs
sha256sum -c habitat-output-freeze.sha256
cmp habitat-panel.json "$mixed/habitat-panel.json"
cmp habitat-summary.json "$mixed/habitat-summary.json"
mkdir fresh
cp ../native-admission-learning/fresh/*.mjs fresh/
cp -aL ../native-admission-learning/fresh/source fresh/source
cp ../native-motion-custody/fresh/{reach-envelope,native-motion-custody}.mjs fresh/
cp habitat-panel.json fresh/
cp "$mixed/mixed-run.mjs" fresh/
sha256sum -c runner-freeze.sha256
# The two actual independent habitat simulations follow this frozen selection.
cp "$mixed/"{MOTION-PROTOCOL.md,motion-continuity.mjs,audit-motion-continuity.mjs,motion-freeze.sha256,LOCAL-SENSE-PROTOCOL.md,local-sense-freeze.sha256,audit-local-sense.mjs,MOTION-EFFECTS-PROTOCOL.md,audit-motion-effects.mjs,effects-freeze.sha256,audit-habitat-social.mjs,audit-habitat-delayed.mjs,social-freeze.sha256} .
cp "$mixed/local-sense-run.mjs" fresh/
sha256sum -c motion-freeze.sha256;sha256sum -c local-sense-freeze.sha256;sha256sum -c effects-freeze.sha256;sha256sum -c social-freeze.sha256
(cd fresh;replay node mixed-run.mjs 0 admission-withheld habitat 480 shadow)
replay node audit-habitat.mjs;replay cmp habitat-results.json "$mixed/partial/habitat-site0-partial.json"
replay node audit-habitat-social.mjs;replay cmp habitat-social-validation-results.json "$mixed/partial/site0-social-results.json"
(cd fresh;replay node mixed-run.mjs 1 admission-withheld habitat 480 shadow)
replay node audit-habitat.mjs;replay cmp habitat-results.json "$mixed/habitat-results.json"
replay node audit-habitat-social.mjs;replay cmp habitat-social-validation-results.json "$mixed/habitat-social-validation-results.json"
replay node audit-habitat-delayed.mjs;replay cmp habitat-delayed-opportunities-results.json "$mixed/habitat-delayed-opportunities-results.json"
replay node audit-motion-continuity.mjs;replay cmp habitat-motion-results.json "$mixed/habitat-motion-results.json"
replay node audit-motion-effects.mjs;replay cmp motion-effects-results.json "$mixed/motion-effects-ordinary.json"
cp "$mixed/"{ADMISSION-HOLDOUT-PROTOCOL.md,admission-holdout-freeze.sha256,audit-habitat-admission-active.mjs} .
cp "$mixed/habitat-admission-active-run.mjs" fresh/
sha256sum -c admission-holdout-freeze.sha256
(cd fresh;replay node habitat-admission-active-run.mjs 0 admission-active habitat 480 shadow)
replay node audit-habitat-admission-active.mjs
replay cmp habitat-admission-active-results.json "$mixed/habitat-admission-active-results.json"
(cd fresh;replay node local-sense-run.mjs 0 admission-withheld habitat 480 shadow)
replay node audit-local-sense.mjs
replay cmp local-sense-results.json "$mixed/local-sense-results.json"
replay node audit-motion-effects.mjs
replay cmp motion-effects-results.json "$mixed/motion-effects-results.json"
cp "$mixed/"{ADAPTIVE-SENSE-PROTOCOL.md,adaptive-cadence.mjs,audit-adaptive-sense.mjs,adaptive-freeze.sha256,guards-adaptive-cadence.mjs} .
cp "$mixed/local-sense-site1-run.mjs" fresh/
sha256sum -c adaptive-freeze.sha256
replay node audit-adaptive-sense.mjs
replay cmp adaptive-sense-results.json "$mixed/adaptive-site0-partial.json"
node guards-adaptive-cadence.mjs
(cd fresh;replay node local-sense-site1-run.mjs 1 admission-withheld habitat 480 shadow)
replay node audit-adaptive-sense.mjs
replay cmp adaptive-sense-results.json "$mixed/adaptive-sense-results.json"
cp "$mixed/"{ADAPTIVE-LIVE-PROTOCOL.md,adaptive-live-freeze.sha256,audit-adaptive-live.mjs} .
cp "$mixed/adaptive-live-run.mjs" fresh/
cp "$repo/dna/experimental/adaptive-cadence.mjs" fresh/
cmp adaptive-cadence.mjs fresh/adaptive-cadence.mjs
sha256sum -c adaptive-live-freeze.sha256
(cd fresh;replay node adaptive-live-run.mjs 1 admission-withheld habitat 480 shadow)
replay node audit-adaptive-live.mjs
replay cmp adaptive-live-results.json "$mixed/adaptive-live-results.json"

adaptiveUse="$integrated/adaptive-memory-use"
mkdir "$lab/native-adaptive-use"
cd "$lab/native-adaptive-use"
mkdir fresh
cp ../native-mixed-opportunity/fresh/*.mjs ../native-mixed-opportunity/fresh/habitat-panel.json fresh/
cp -aL ../native-mixed-opportunity/fresh/source fresh/source
cp "$repo/dna/experimental/adaptive-cadence.mjs" fresh/
cp "$adaptiveUse/"{PROTOCOL.md,extra-sense-controller.patch,freeze.sha256,audit-adaptive-memory-use.mjs} .
cp "$adaptiveUse/adaptive-memory-use-run.mjs" fresh/
patch --batch fresh/source/src/controller.js <extra-sense-controller.patch
sha256sum -c freeze.sha256
(cd fresh;replay node adaptive-memory-use-run.mjs 1 attention-memory-withheld habitat 480 shadow)
(cd fresh;replay node adaptive-memory-use-run.mjs 1 attention-memory-active habitat 480 shadow)
replay node audit-adaptive-memory-use.mjs
replay cmp adaptive-memory-use-results.json "$adaptiveUse/adaptive-memory-use-results.json"

natural="$integrated/natural-life"
mkdir "$lab/native-natural-life"
cd "$lab/native-natural-life"
mkdir fresh
cp ../native-mixed-opportunity/fresh/*.mjs ../native-mixed-opportunity/fresh/habitat-panel.json fresh/
cp -aL ../native-mixed-opportunity/fresh/source fresh/source
cp ../native-lifetime-boundary/fresh/{lifetime-boundary-port,lifetime-history}.mjs fresh/
cp "$natural/"{PROTOCOL.md,audit-natural-life.mjs,freeze.sha256} .
cp "$natural/natural-life-run.mjs" fresh/
sha256sum -c freeze.sha256
cp "$natural/"{DEVELOPMENT-PROTOCOL.md,audit-life-development.mjs,development-freeze.sha256} .
sha256sum -c development-freeze.sha256
(cd fresh;replay node natural-life-run.mjs 1 admission-withheld habitat 1920 shadow)
replay node audit-natural-life.mjs
replay cmp natural-life-results.json "$natural/natural-life-results.json"
replay node audit-life-development.mjs
replay cmp life-development-results.json "$natural/life-development-results.json"

reachJudgment="$integrated/reach-judgment"
mkdir "$lab/native-reach-judgment"
cd "$lab/native-reach-judgment"
cp "$reachJudgment/"{PROTOCOL.md,PASSIVE-PROTOCOL.md,endpoint-reach-memory.mjs,native-endpoint-reach.mjs,audit-endpoint-reach.mjs,audit-passive-reach.mjs,freeze.sha256,passive-freeze.sha256} .
ln -s ../native-adaptive-use/fresh/paid-receipt.mjs .
ln -s ../native-adaptive-use/fresh/peer-cue.mjs .
ln -s ../native-adaptive-use/fresh/source .
sha256sum -c freeze.sha256
sha256sum -c passive-freeze.sha256
replay node audit-endpoint-reach.mjs active withheld
replay cmp endpoint-reach-active-withheld.json "$reachJudgment/endpoint-reach-active-withheld.json"
replay node audit-passive-reach.mjs active withheld
replay cmp passive-reach-active-withheld.json "$reachJudgment/passive-reach-active-withheld.json"
replay node audit-endpoint-reach.mjs natural
replay cmp endpoint-reach-natural.json "$reachJudgment/endpoint-reach-natural.json"
replay node audit-passive-reach.mjs natural
replay cmp passive-reach-natural.json "$reachJudgment/passive-reach-natural.json"

retentionDiversity="$integrated/retention-diversity"
mkdir "$lab/native-retention-diversity"
cd "$lab/native-retention-diversity"
cp "$retentionDiversity/"{PROTOCOL.md,retention-diversity.mjs,audit-retention-diversity.mjs,guards-retention-diversity.mjs,freeze.sha256} .
for f in general-specific.mjs outcome-predictor.mjs consolidating-predictor.mjs native-prediction-port.mjs; do ln -s "../native-adaptive-use/fresh/$f" .;done
sha256sum -c freeze.sha256
node guards-retention-diversity.mjs
replay node audit-retention-diversity.mjs active withheld
replay cmp retention-diversity-active-withheld.json "$retentionDiversity/retention-diversity-active-withheld.json"
replay node audit-retention-diversity.mjs natural
replay cmp retention-diversity-natural.json "$retentionDiversity/retention-diversity-natural.json"

broad="$integrated/broad-habitat"
mkdir "$lab/native-broad-habitat"
cd "$lab/native-broad-habitat"
cp "$broad/"{PROTOCOL.md,select-broad-habitat.mjs,audit-broad.mjs,prior-starts.json,old-habitat-panel.json,freeze.sha256} .
ln -s ../native-adaptive-use/fresh/source .
ln -s ../native-adaptive-use/fresh/peer-cue.mjs .
mkdir fresh
cp ../native-mixed-opportunity/fresh/*.mjs fresh/
ln -s ../../native-mixed-opportunity/fresh/source fresh/source
sha256sum -c freeze.sha256
node select-broad-habitat.mjs >broad-selection.log
cmp broad-panel.json "$broad/broad-panel.json"
cmp broad-summary.json "$broad/broad-summary.json"
cmp broad-animal-identities.json "$broad/broad-animal-identities.json"

seeded="$integrated/seeded-habitat"
mkdir "$lab/native-seeded-habitat"
cd "$lab/native-seeded-habitat"
cp "$seeded/"{PROTOCOL.md,select-seeded-habitat.mjs,audit-seeded.mjs,prior-starts.json,old-habitat-panel.json,freeze.sha256,selection-freeze.sha256} .
ln -s ../native-mixed-opportunity/fresh/source .
ln -s ../native-adaptive-use/fresh/peer-cue.mjs .
mkdir fresh
cp ../native-mixed-opportunity/fresh/*.mjs fresh/
ln -s ../../native-mixed-opportunity/fresh/source fresh/source
cp "$seeded/seeded-run.mjs" fresh/
sha256sum -c freeze.sha256
node select-seeded-habitat.mjs >seeded-selection.log
sha256sum -c selection-freeze.sha256
cmp seeded-panel.json "$seeded/seeded-panel.json"
cmp seeded-summary.json "$seeded/seeded-summary.json"
cmp seeded-animal-identities.json "$seeded/seeded-animal-identities.json"
cp seeded-panel.json fresh/
(cd fresh;replay node seeded-run.mjs 0 admission-withheld seeded 480 shadow)
(cd fresh;replay node seeded-run.mjs 1 admission-withheld seeded 480 shadow)
replay node audit-seeded.mjs
replay cmp seeded-results.json "$seeded/seeded-results.json"
cp "$seeded/"{FOOD-DISCOVERY-PROTOCOL.md,audit-food-discovery.mjs,food-freeze.sha256} .
sha256sum -c food-freeze.sha256
replay node audit-food-discovery.mjs
replay cmp food-discovery-results.json "$seeded/food-discovery-results.json"

needCuriosity="$integrated/need-curiosity"
mkdir "$lab/native-need-curiosity"
cd "$lab/native-need-curiosity"
cp "$needCuriosity/"{PROTOCOL.md,need-inquiry.mjs,audit-need-inquiry.mjs,freeze.sha256} .
ln -s ../native-mixed-opportunity/fresh/peer-cue.mjs .
ln -s ../native-mixed-opportunity/fresh/body-relevance.mjs .
sha256sum -c freeze.sha256
replay node audit-need-inquiry.mjs natural
replay cmp need-inquiry-natural.json "$needCuriosity/need-inquiry-natural.json"
replay node audit-need-inquiry.mjs seed0 seed1
replay cmp need-inquiry-seed0-seed1.json "$needCuriosity/need-inquiry-seed0-seed1.json"

foodMemory="$integrated/food-memory-choice"
mkdir "$lab/native-food-memory-choice"
cd "$lab/native-food-memory-choice"
mkdir fresh
cp ../native-seeded-habitat/fresh/*.mjs ../native-seeded-habitat/fresh/seeded-panel.json fresh/
cp -aL ../native-seeded-habitat/fresh/source fresh/source
cp "$foodMemory/"{PROTOCOL.md,discovery-filter.patch,controller-filter.patch,freeze.sha256,select-food-memory.mjs,audit-food-memory.mjs} .
cp "$foodMemory/food-memory-run.mjs" fresh/
patch --batch fresh/source/src/discovery.js <discovery-filter.patch
patch --batch fresh/source/src/controller.js <controller-filter.patch
sha256sum -c freeze.sha256
(cd fresh;replay node food-memory-run.mjs 0 food-memory-shadow seeded 480 shadow)
replay node select-food-memory.mjs
replay cmp food-selection.json "$foodMemory/food-selection.json"
replay cmp food-shadow-results.json "$foodMemory/food-shadow-results.json"
cp "$foodMemory/selection-freeze.sha256" .
if [ "$prepare_only" = 1 ];then cp "$foodMemory/"{food-selection.json,food-shadow-results.json} .;fi
sha256sum -c selection-freeze.sha256
(cd fresh;replay node food-memory-run.mjs 0 food-memory-withheld seeded 480 shadow)
replay node audit-food-memory.mjs
replay cmp food-memory-results.json "$foodMemory/food-memory-results.json"

seededLong="$integrated/seeded-long"
mkdir "$lab/native-seeded-long"
cd "$lab/native-seeded-long"
mkdir fresh
cp ../native-seeded-habitat/fresh/*.mjs ../native-seeded-habitat/fresh/seeded-panel.json fresh/
ln -s ../../native-mixed-opportunity/fresh/source fresh/source
cp "$seededLong/"{PROTOCOL.md,audit-seeded-long.mjs,freeze.sha256} .
cp "$seededLong/seeded-long-run.mjs" fresh/
sha256sum -c freeze.sha256
(cd fresh;replay node seeded-long-run.mjs 0 admission-withheld seeded 960 shadow)
replay node audit-seeded-long.mjs
replay cmp seeded-long-results.json "$seededLong/seeded-long-results.json"

tentative="$integrated/tentative-transfer"
mkdir "$lab/native-tentative-transfer"
cd "$lab/native-tentative-transfer"
cp "$tentative/"{PROTOCOL.md,tentative-transfer.mjs,audit-tentative-transfer.mjs,freeze.sha256} .
ln -s ../native-mixed-opportunity/fresh/peer-cue.mjs .
ln -s ../native-mixed-opportunity/fresh/body-relevance.mjs .
sha256sum -c freeze.sha256
replay node audit-tentative-transfer.mjs seed0 seed1
replay cmp tentative-transfer-seed0-seed1.json "$tentative/tentative-transfer-seed0-seed1.json"
replay node audit-tentative-transfer.mjs long
replay cmp tentative-transfer-long.json "$tentative/tentative-transfer-long.json"

ambient="$integrated/ambient-change"
mkdir "$lab/native-ambient-change"
cd "$lab/native-ambient-change"
cp "$ambient/"{PROTOCOL.md,LIVE-PROTOCOL.md,ambient-change.mjs,audit-ambient-change.mjs,freeze.sha256,live-freeze.sha256,discovery-ambient.patch,controller-ambient.patch,select-ambient.mjs,audit-ambient-live.mjs} .
ln -s ../native-mixed-opportunity/fresh/peer-cue.mjs .
sha256sum -c freeze.sha256
replay node audit-ambient-change.mjs seed0 seed1
replay cmp ambient-change-seed0-seed1.json "$ambient/ambient-change-seed0-seed1.json"
replay node audit-ambient-change.mjs long
replay cmp ambient-change-long.json "$ambient/ambient-change-long.json"
mkdir fresh
cp ../native-seeded-habitat/fresh/*.mjs ../native-seeded-habitat/fresh/seeded-panel.json fresh/
cp -aL ../native-seeded-habitat/fresh/source fresh/source
cp "$ambient/"{ambient-run.mjs,ambient-change.mjs} fresh/
patch --batch fresh/source/src/discovery.js <discovery-ambient.patch
patch --batch fresh/source/src/controller.js <controller-ambient.patch
sha256sum -c live-freeze.sha256
(cd fresh;replay node ambient-run.mjs 0 ambient-shadow seeded 480 shadow)
replay node select-ambient.mjs
replay cmp ambient-selection.json "$ambient/ambient-selection.json"
replay cmp ambient-shadow-results.json "$ambient/ambient-shadow-results.json"
cp "$ambient/selection-freeze.sha256" .
if [ "$prepare_only" = 1 ];then cp "$ambient/"{ambient-selection.json,ambient-shadow-results.json} .;fi
sha256sum -c selection-freeze.sha256
(cd fresh;replay node ambient-run.mjs 0 ambient-active seeded 480 shadow)
replay node audit-ambient-live.mjs
replay cmp ambient-live-results.json "$ambient/ambient-live-results.json"

ambientContact="$integrated/ambient-contact"
mkdir "$lab/native-ambient-contact"
cd "$lab/native-ambient-contact"
mkdir fresh
cp ../native-ambient-change/fresh/*.mjs ../native-ambient-change/fresh/seeded-panel.json fresh/
ln -s ../../native-ambient-change/fresh/source fresh/source
cp "$ambientContact/"{PROTOCOL.md,select-contact.mjs,audit-contact.mjs,freeze.sha256,selection-freeze.sha256} .
cp "$ambientContact/ambient-run.mjs" fresh/
ln -s ../native-ambient-change/ambient-change-seed0-seed1.json .
sha256sum -c freeze.sha256
(cd fresh;replay node ambient-run.mjs 1 ambient-shadow seeded 480 shadow)
replay node select-contact.mjs
replay cmp ambient-selection.json "$ambientContact/ambient-selection.json"
replay cmp ambient-shadow-results.json "$ambientContact/ambient-shadow-results.json"
if [ "$prepare_only" = 1 ];then cp "$ambientContact/"{ambient-selection.json,ambient-shadow-results.json} .;fi
sha256sum -c selection-freeze.sha256
(cd fresh;replay node ambient-run.mjs 1 ambient-active seeded 480 shadow)
replay node audit-contact.mjs
replay cmp ambient-live-results.json "$ambientContact/ambient-live-results.json"
cd "$lab/native-ambient-change"
cp "$ambient/"{audit-ambient-portable.mjs,portable-freeze.sha256} .
cp "$repo/dna/experimental/"{ambient-change-memory.mjs,visual-context.mjs} .
sha256sum -c portable-freeze.sha256
replay node audit-ambient-portable.mjs seed0 seed1
replay cmp ambient-portable-seed0-seed1.json "$ambient/ambient-change-seed0-seed1.json"
replay node audit-ambient-portable.mjs long
replay cmp ambient-portable-long.json "$ambient/ambient-change-long.json"
node "$repo/dna/tests/ambient-change-memory.mjs"

directedSocial="$integrated/directed-social"
mkdir "$lab/native-directed-social"
cd "$lab/native-directed-social"
cp "$directedSocial/"{PROTOCOL.md,INQUIRY-PROTOCOL.md,directed-prefix.mjs,directed-inquiry.mjs,audit-directed-social.mjs,audit-directed-inquiry.mjs,freeze.sha256,inquiry-freeze.sha256,RAW-REPLAY.sha256} .
for f in radial-memory.mjs prefix-memory.mjs own-motion-proof.mjs peer-cue.mjs; do ln -s "../native-seeded-habitat/fresh/$f" .;done
sha256sum -c freeze.sha256
sha256sum -c inquiry-freeze.sha256
replay node audit-directed-social.mjs seed0 seed1
replay cmp directed-social-seed0-seed1.json "$directedSocial/directed-social-seed0-seed1.json"
replay node audit-directed-social.mjs long
replay cmp directed-social-long.json "$directedSocial/directed-social-long.json"
replay node audit-directed-inquiry.mjs seed0 seed1 long
replay cmp directed-inquiry-seed0-seed1-long.json "$directedSocial/directed-inquiry-seed0-seed1-long.json"

directedLive="$integrated/directed-live"
mkdir "$lab/native-directed-live"
cd "$lab/native-directed-live"
mkdir fresh
cp ../native-seeded-habitat/fresh/*.mjs ../native-seeded-habitat/fresh/seeded-panel.json fresh/
cp -aL ../native-ambient-change/fresh/source fresh/source
cp "$directedSocial/"{directed-prefix.mjs,directed-inquiry.mjs} fresh/
cp "$directedLive/"{PROTOCOL.md,directed-radial.patch,freeze.sha256,select-directed.mjs,audit-directed-live.mjs} .
cp "$directedLive/directed-run.mjs" fresh/
patch --batch fresh/native-radial-port.mjs <directed-radial.patch
sha256sum -c freeze.sha256
(cd fresh;replay node directed-run.mjs 1 directed-shadow seeded 480 shadow)
replay node select-directed.mjs
replay cmp directed-selection.json "$directedLive/directed-selection.json"
replay cmp directed-shadow-results.json "$directedLive/directed-shadow-results.json"
cp "$directedLive/selection-freeze.sha256" .
if [ "$prepare_only" = 1 ];then cp "$directedLive/"{directed-selection.json,directed-shadow-results.json} .;fi
sha256sum -c selection-freeze.sha256
(cd fresh;replay node directed-run.mjs 1 directed-active seeded 480 shadow)
replay node audit-directed-live.mjs
replay cmp directed-live-results.json "$directedLive/directed-live-results.json"
cd "$lab/native-directed-social"
cp "$directedSocial/"{audit-directed-portable.mjs,portable-freeze.sha256,audit-directed-memory-portable.mjs,memory-portable-freeze.sha256} .
cp "$repo/dna/experimental/directed-prefix.mjs" directed-prefix-portable.mjs
cp "$repo/dna/experimental/observed-motor-source-memory.mjs" .
sha256sum -c portable-freeze.sha256
sha256sum -c memory-portable-freeze.sha256
replay node audit-directed-portable.mjs seed0 seed1
replay cmp directed-portable-seed0-seed1.json "$directedSocial/directed-social-seed0-seed1.json"
replay node audit-directed-portable.mjs long
replay cmp directed-portable-long.json "$directedSocial/directed-social-long.json"
replay node audit-directed-memory-portable.mjs seed0 seed1 long
replay cmp directed-memory-portable-seed0-seed1-long.json "$directedSocial/directed-inquiry-seed0-seed1-long.json"
node "$repo/dna/tests/directed-prefix.mjs"
node "$repo/dna/tests/observed-motor-source-memory.mjs"

repeated="$integrated/repeated-source"
mkdir "$lab/native-repeated-source"
cd "$lab/native-repeated-source"
mkdir fresh
cp ../native-seeded-habitat/fresh/*.mjs fresh/
ln -s ../../native-mixed-opportunity/fresh/source fresh/source
cp "$repeated/"{PROTOCOL.md,select-repeated.mjs,prior-starts.json,old-habitat-panel.json,seeded-panel.json,freeze.sha256} .
cp "$repeated/repeated-run.mjs" fresh/
ln -s ../native-seeded-habitat/fresh/source .
ln -s ../native-adaptive-use/fresh/peer-cue.mjs .
sha256sum -c freeze.sha256
node select-repeated.mjs >repeated-selection.log
cp "$repeated/selection-freeze.sha256" .
sha256sum -c selection-freeze.sha256
cmp repeated-panel.json "$repeated/repeated-panel.json"
cmp repeated-summary.json "$repeated/repeated-summary.json"
cmp repeated-animal-identities.json "$repeated/repeated-animal-identities.json"
cp repeated-panel.json fresh/
cp "$repeated/"{AUDIT-PROTOCOL.md,audit-repeated.mjs,audit-freeze.sha256} .
sha256sum -c audit-freeze.sha256
(cd fresh;replay node repeated-run.mjs 0 admission-withheld repeated 960 shadow)
(cd fresh;replay node repeated-run.mjs 1 admission-withheld repeated 960 shadow)
replay node audit-repeated.mjs
replay cmp repeated-results.json "$repeated/repeated-results.json"

partial="$integrated/partial-source"
mkdir "$lab/native-source-inquiry"
cd "$lab/native-source-inquiry"
cp "$partial/"{PROTOCOL.md,partial-source-inquiry.mjs,audit-partial-source.mjs,freeze.sha256} .
ln -s ../native-mixed-opportunity/fresh/peer-cue.mjs .
ln -s ../native-mixed-opportunity/fresh/body-relevance.mjs .
sha256sum -c freeze.sha256
replay node audit-partial-source.mjs repeated0 seed0 seed1
replay cmp partial-source-repeated0-seed0-seed1.json "$partial/partial-source-repeated0-seed0-seed1.json"
replay node audit-partial-source.mjs repeated1
replay cmp partial-source-repeated1.json "$partial/partial-source-repeated1.json"

partialLive="$integrated/partial-live"
mkdir "$lab/native-partial-live"
cd "$lab/native-partial-live"
mkdir fresh
cp ../native-seeded-habitat/fresh/*.mjs ../native-seeded-habitat/fresh/seeded-panel.json ../native-repeated-source/fresh/repeated-panel.json fresh/
ln -s ../../native-ambient-change/fresh/source fresh/source
cp "$partial/partial-source-inquiry.mjs" fresh/
cp "$partialLive/"{PROTOCOL.md,select-partial.mjs,audit-partial-live.mjs,freeze.sha256} .
cp "$partialLive/partial-run.mjs" fresh/
sha256sum -c freeze.sha256
(cd fresh;replay node partial-run.mjs 1 partial-shadow repeated 960 shadow)
replay node select-partial.mjs repeated 1
replay cmp partial-selection.json "$partialLive/partial-selection.json"
replay cmp partial-shadow-results.json "$partialLive/partial-shadow-results.json"
cp "$partialLive/selection-freeze.sha256" .
if [ "$prepare_only" = 1 ];then cp "$partialLive/"{partial-selection.json,partial-shadow-results.json} .;fi
sha256sum -c selection-freeze.sha256
(cd fresh;replay node partial-run.mjs 1 partial-active repeated 960 shadow)
replay node audit-partial-live.mjs
replay cmp partial-live-results.json "$partialLive/partial-live-results.json"
cd "$lab/native-source-inquiry"
cp "$partial/"{partial-source-portable.mjs,audit-partial-portable.mjs,portable-freeze.sha256} .
cp "$repo/dna/experimental/tentative-body-transfer.mjs" .
sha256sum -c portable-freeze.sha256
replay node audit-partial-portable.mjs repeated0 seed0 seed1
replay cmp partial-portable-repeated0-seed0-seed1.json "$partial/partial-source-repeated0-seed0-seed1.json"
replay node audit-partial-portable.mjs repeated1
replay cmp partial-portable-repeated1.json "$partial/partial-source-repeated1.json"
node "$repo/dna/tests/tentative-body-transfer.mjs"

repeatedExtension="$integrated/repeated-extension"
mkdir "$lab/native-repeated-extension"
cd "$lab/native-repeated-extension"
mkdir fresh
cp ../native-repeated-source/fresh/*.mjs ../native-repeated-source/fresh/repeated-panel.json fresh/
ln -s ../../native-mixed-opportunity/fresh/source fresh/source
cp "$repeatedExtension/"{PROTOCOL.md,audit-extension-body.mjs,audit-extension-prefix.mjs,freeze.sha256} .
cp "$repeatedExtension/repeated-extension-run.mjs" fresh/
sha256sum -c freeze.sha256
(cd fresh;replay node repeated-extension-run.mjs 0 admission-withheld repeated 1440 shadow)
replay node audit-extension-prefix.mjs
replay cmp extension-prefix-results.json "$repeatedExtension/extension-prefix-results.json"
replay node audit-extension-body.mjs
replay cmp repeated-extension-results.json "$repeatedExtension/repeated-extension-results.json"
cp "$repeatedExtension/"{audit-extension-body-original.mjs,audit-temporal-bridge.mjs,bridge-freeze.sha256} .
sha256sum -c bridge-freeze.sha256
replay node audit-temporal-bridge.mjs
replay cmp temporal-bridge-results.json "$repeatedExtension/temporal-bridge-results.json"

lineage="$integrated/material-lineage"
mkdir "$lab/native-material-lineage"
cd "$lab/native-material-lineage"
mkdir fresh
cp ../native-directed-live/fresh/*.mjs ../native-directed-live/fresh/seeded-panel.json fresh/
ln -s ../../native-directed-live/fresh/source fresh/source
cp "$lineage/"{PROTOCOL.md,directed-selection.json,audit-lineage.mjs,freeze.sha256} .
cp "$lineage/lineage-run.mjs" fresh/
sha256sum -c freeze.sha256
(cd fresh;replay node lineage-run.mjs 1 directed-active seeded 480 shadow)
replay node audit-lineage.mjs
replay cmp lineage-results.json "$lineage/lineage-results.json"
cp "$lineage/"{audit-lineage-portable.mjs,portable-freeze.sha256} .
cp "$repo/dna/experimental/interrupted-lineage-memory.mjs" .
sha256sum -c portable-freeze.sha256
replay node audit-lineage-portable.mjs
replay cmp lineage-portable-results.json "$lineage/lineage-portable-results.json"
node "$repo/dna/tests/interrupted-lineage-memory.mjs"

capsule="$integrated/pending-capsule"
mkdir "$lab/native-pending-capsule"
cd "$lab/native-pending-capsule"
mkdir fresh
cp ../native-seeded-long/fresh/*.mjs ../native-seeded-long/fresh/seeded-panel.json fresh/
ln -s ../../native-seeded-long/fresh/source fresh/source
cp "$capsule/"{PROTOCOL.md,audit-capsule.mjs,freeze.sha256} .
cp "$capsule/"{capsule-run.mjs,pending-capsule.mjs} fresh/
sha256sum -c freeze.sha256
(cd fresh;replay node capsule-run.mjs 0 admission-withheld seeded 960 shadow)
replay node audit-capsule.mjs
replay cmp capsule-results.json "$capsule/capsule-results.json"
cp "$capsule/"{audit-portable.mjs,portable-freeze.sha256} .
cp "$repo/dna/experimental/pending-body-episode.mjs" .
sha256sum -c portable-freeze.sha256
replay node audit-portable.mjs
replay cmp portable-results.json "$capsule/portable-results.json"
node "$repo/dna/tests/pending-body-episode.mjs"

composition="$integrated/material-composition"
mkdir "$lab/native-material-composition"
cd "$lab/native-material-composition"
for f in typed-outcome.mjs paid-receipt.mjs peer-cue.mjs body-relevance.mjs native-counterevidence.mjs native-evidence.mjs;do ln -s "../native-repeated-source/fresh/$f" "$f";done
ln -s ../native-repeated-source/fresh/source source
cp "$composition/"{PROTOCOL.md,composition.mjs,composition-opportunity.mjs,freeze.sha256,audit-composition.mjs,audit-initial-schema.mjs,audit-final-retention-schema.mjs,test-composition.mjs} .
sha256sum -c freeze.sha256
node test-composition.mjs
replay node audit-composition.mjs
replay cmp results.json "$composition/results.json"
cp "$composition/"{audit-extension-holdout.mjs,extension-holdout-freeze.sha256} .
sha256sum -c extension-holdout-freeze.sha256
replay node audit-extension-holdout.mjs
replay cmp extension-holdout-results.json "$composition/extension-holdout-results.json"

compositionLive="$integrated/composition-live"
mkdir "$lab/native-composition-live"
cd "$lab/native-composition-live"
mkdir fresh
cp ../native-partial-live/fresh/*.mjs ../native-partial-live/fresh/{repeated-panel.json,seeded-panel.json} fresh/
cp -aL ../native-partial-live/fresh/source fresh/source
cp "$composition/"{composition.mjs,composition-opportunity.mjs} fresh/
cp "$compositionLive/"{PROTOCOL.md,composition-selection.json,composition-held-hook.patch,audit-shadow.mjs,audit-active.mjs,freeze.sha256} .
cp "$compositionLive/composition-run.mjs" fresh/
patch --batch fresh/source/src/discovery.js <composition-held-hook.patch
sha256sum -c freeze.sha256
(cd fresh;replay node composition-run.mjs 1 composition-shadow repeated 960 shadow)
replay node audit-shadow.mjs
replay cmp shadow-results.json "$compositionLive/shadow-results.json"
(cd fresh;replay node composition-run.mjs 1 composition-active repeated 960 shadow)
replay node audit-active.mjs
replay cmp active-results.json "$compositionLive/active-results.json"
cmp fresh/composition.mjs "$repo/dna/experimental/material-composition.mjs"
node "$repo/dna/tests/material-composition.mjs"

localContext="$integrated/local-material-context"
mkdir "$lab/native-local-material-context"
cd "$lab/native-local-material-context"
ln -s ../native-repeated-source/fresh/peer-cue.mjs peer-cue.mjs
cp "$localContext/"{PROTOCOL.md,audit-context.mjs,freeze.sha256} .
sha256sum -c freeze.sha256
replay node audit-context.mjs
replay cmp ordinary-context-results.json "$localContext/ordinary-context-results.json"

mature="$integrated/mature-ecology"
mkdir "$lab/native-mature-ecology"
cd "$lab/native-mature-ecology"
ln -s ../native-repeated-source/fresh/source source
cp "$mature/"{PROTOCOL.md,mature-world.mjs,freeze.sha256} .
sha256sum -c freeze.sha256
cp "$mature/"{SITE-PROTOCOL.md,select-mature.mjs,selection-freeze.sha256,fresh-birth-clock.mjs,test-birth-clock.mjs,birth-freeze.sha256} .
cp ../native-repeated-source/{prior-starts.json,old-habitat-panel.json,seeded-panel.json,repeated-panel.json} .
sha256sum -c selection-freeze.sha256
sha256sum -c birth-freeze.sha256
node test-birth-clock.mjs
cp "$mature/"{mature-resume.mjs,mature-run.mjs,audit-mature-context.mjs,RESUME-PROTOCOL.md,resume-parity.txt,resume-freeze.sha256} .
sha256sum -c resume-freeze.sha256
replay node mature-resume.mjs parity
cp "$mature/"{mature-checkpoint-1200.json.gz,checkpoint-1200-results.json,checkpoint-1200.sha256} .
sha256sum -c checkpoint-1200.sha256
cp "$mature/"{mature-checkpoint-3600.json.gz,checkpoint-3600-results.json,checkpoint-3600.sha256} .
sha256sum -c checkpoint-3600.sha256
cp "$mature/"{mature-checkpoint-7200.json.gz,checkpoint-7200-results.json,checkpoint-7200.sha256} .
sha256sum -c checkpoint-7200.sha256
cp "$mature/"{mature-checkpoint-10800.json.gz,checkpoint-10800-results.json,checkpoint-10800.sha256} .
sha256sum -c checkpoint-10800.sha256
cp "$mature/"{mature-checkpoint-14400.json.gz,audit-mature-invalid.mjs,mature-invalid-results.json,invalid-freeze.sha256} .
sha256sum -c invalid-freeze.sha256
replay node audit-mature-invalid.mjs
# Original fixed maturation reached 14400s but failed native validation.
# Verify the immutable failed snapshot above; repair the future transition only.
repair="$integrated/mature-boundary"
mkdir "$lab/native-mature-boundary"
cd "$lab/native-mature-boundary"
cp -aL ../native-mature-ecology/source source
cp ../native-mature-ecology/{mature-resume.mjs,select-mature.mjs,SITE-PROTOCOL.md,selection-freeze.sha256,prior-starts.json,old-habitat-panel.json,seeded-panel.json,repeated-panel.json,mature-checkpoint-10800.json.gz} .
(cd "$repair";sha256sum -c freeze.sha256)
cp "$repair/"{death-boundary.patch,audit-repair.mjs} .
patch --batch source/src/aquatic-ecology.js <death-boundary.patch
printf '%s  %s\n' 53ceaf3eb1d21f3e687b3be9b3b5de3689cef1e3a3801239134f31ad8e20de39 source/src/aquatic-ecology.js | sha256sum -c
replay node mature-resume.mjs 14400 mature-checkpoint-10800.json.gz
replay cmp mature-results.json "$repair/mature-results.json"
replay cmp mature-checkpoint-14400.json.gz "$repair/mature-checkpoint-14400.json.gz"
replay node audit-repair.mjs
replay cmp repair-audit-results.json "$repair/repair-audit-results.json"
sha256sum -c selection-freeze.sha256
replay node select-mature.mjs
replay cmp mature-selection-results.json "$repair/mature-selection-results.json"
replay cmp mature-panel.json "$repair/mature-panel.json"
# Frozen panel is empty. No live actor test is implied or executed.
episode="$integrated/interoceptive-episode"
mkdir "$lab/native-interoceptive-episode"
cd "$lab/native-interoceptive-episode"
mkdir fresh
cp ../native-repeated-source/fresh/*.mjs ../native-repeated-source/fresh/repeated-panel.json fresh/
ln -s ../../native-repeated-source/fresh/source fresh/source
cp ../native-repeated-source/{audit-repeated.mjs,repeated-panel.json} .
(cd "$episode";sha256sum -c freeze.sha256)
cp "$episode/"{episode-run.mjs,audit-episode.mjs,verify-parity.mjs} fresh/
(cd fresh;replay node episode-run.mjs 0 admission-withheld repeated 960 shadow)
(cd fresh;replay node audit-episode.mjs)
replay cmp fresh/episode-results.json "$episode/episode-results.json"
if [ "$prepare_only" != 1 ];then
 ln -s repeated-interoceptive-0.json fresh/repeated-admission-withheld-0.json
 node audit-repeated.mjs
 (cd fresh;node verify-parity.mjs ../repeated-results.json "$integrated/repeated-source/repeated-results.json" episode-results.json)
 cmp fresh/episode-parity-results.json "$episode/episode-parity-results.json"
fi
(cd fresh;replay node episode-run.mjs 1 admission-withheld repeated 960 shadow)
if [ "$prepare_only" != 1 ];then
 ln -s repeated-interoceptive-1.json fresh/repeated-admission-withheld-1.json
 node audit-repeated.mjs
 cmp repeated-results.json "$integrated/repeated-source/repeated-results.json"
fi
predBody="$integrated/interoceptive-prediction"
horizon="$integrated/interoceptive-horizon"
arbitration="$integrated/interoceptive-arbitration"
for pkg in "$predBody" "$horizon" "$arbitration";do (cd "$pkg";sha256sum -c freeze.sha256;sha256sum -c guards.sha256;sha256sum -c results.sha256);done
cp "$predBody/"{extract.mjs,evaluate.mjs,body-transition.mjs,test-body-transition.mjs} fresh/
cp "$horizon/"{horizon.mjs,test-horizon.mjs} fresh/
cp "$horizon/evaluate.mjs" fresh/evaluate-horizon.mjs
cp "$arbitration/"{mixture.mjs,evaluate-mixture.mjs,test-mixture.mjs} fresh/
cd fresh
node test-body-transition.mjs
node test-horizon.mjs
node test-mixture.mjs
for i in 0 1;do
 replay node extract.mjs repeated-interoceptive-$i.json transition$i.json
 replay node evaluate.mjs transition$i.json prediction$i.json
 replay cmp prediction$i.json "$predBody/prediction$i.json"
 replay node evaluate-horizon.mjs repeated-interoceptive-$i.json horizon$i.json
 replay cmp horizon$i.json "$horizon/horizon$i.json"
 replay node evaluate-mixture.mjs action transition$i.json mixture-action$i.json
 replay cmp mixture-action$i.json "$arbitration/mixture-action$i.json"
 replay node evaluate-mixture.mjs horizon repeated-interoceptive-$i.json mixture-horizon$i.json
 replay cmp mixture-horizon$i.json "$arbitration/mixture-horizon$i.json"
done
liveHorizon="$integrated/interoceptive-horizon-live"
(cd "$liveHorizon";sha256sum -c freeze.sha256)
(cd "$liveHorizon";sha256sum -c results.sha256)
distribution="$integrated/interoceptive-state-distribution"
portable="$integrated/interoceptive-portable"
(cd "$distribution";sha256sum -c freeze.sha256;sha256sum -c results.sha256)
(cd "$portable";sha256sum -c freeze.sha256;sha256sum -c guards.sha256;sha256sum -c results.sha256)
cp "$distribution/"{distribution.mjs,evaluate-distribution.mjs} .
cp "$portable/"{own-body-forecast.mjs,verify-portable.mjs,test-own-body-forecast.mjs} .
cmp own-body-forecast.mjs "$repo/dna/experimental/own-body-forecast.mjs"
node test-own-body-forecast.mjs
for i in 0 1;do
 replay node evaluate-distribution.mjs repeated-interoceptive-$i.json distribution$i.json
 replay cmp distribution$i.json "$distribution/distribution$i.json"
 replay node verify-portable.mjs repeated-interoceptive-$i.json portable$i.json
 replay cmp portable$i.json "$portable/portable$i.json"
done
mkdir "$lab/native-interoceptive-horizon-live"
cd "$lab/native-interoceptive-horizon-live"
mkdir fresh
cp ../native-seeded-long/fresh/*.mjs ../native-seeded-long/fresh/seeded-panel.json fresh/
ln -s ../../native-seeded-long/fresh/source fresh/source
cp ../native-seeded-long/audit-seeded-long.mjs .
cp "$liveHorizon/"{live-run.mjs,audit-live.mjs} fresh/
cp "$horizon/horizon.mjs" fresh/
cp "$horizon/evaluate.mjs" fresh/evaluate-horizon.mjs
cp "$arbitration/"{mixture.mjs,evaluate-mixture.mjs} fresh/
cp "$predBody/body-transition.mjs" fresh/
cp "$distribution/"{distribution.mjs,evaluate-distribution.mjs} fresh/
cp "$portable/"{own-body-forecast.mjs,verify-portable.mjs} fresh/
(cd fresh;replay node live-run.mjs 0 admission-withheld seeded 960 shadow)
if [ "$prepare_only" != 1 ];then
 ln -s seeded-horizon-live-0.json fresh/seeded-long-0.json
 node audit-seeded-long.mjs
 cmp seeded-long-results.json "$integrated/seeded-long/seeded-long-results.json"
fi
cd fresh
replay node audit-live.mjs seeded-horizon-live-0.json horizon-live-audit.json
replay cmp horizon-live-audit.json "$liveHorizon/horizon-live-audit.json"
replay node evaluate-horizon.mjs seeded-horizon-live-0.json horizon2.json
replay cmp horizon2.json "$horizon/horizon2.json"
replay node evaluate-mixture.mjs horizon seeded-horizon-live-0.json mixture-horizon2.json
replay cmp mixture-horizon2.json "$arbitration/mixture-horizon2.json"
replay node evaluate-distribution.mjs seeded-horizon-live-0.json distribution2.json
replay cmp distribution2.json "$distribution/distribution2.json"
replay node verify-portable.mjs seeded-horizon-live-0.json portable2.json
replay cmp portable2.json "$portable/portable2.json"
node "$repo/dna/tests/own-body-forecast.mjs"
longBody="$integrated/interoceptive-long"
(cd "$longBody";sha256sum -c freeze.sha256;sha256sum -c prefix-freeze.sha256;sha256sum -c results.sha256)
cp "$longBody/"{long-run.mjs,audit-long.mjs,audit-prefix.mjs} .
replay node long-run.mjs 1 admission-withheld seeded 1440 shadow
replay node audit-long.mjs seeded-portable-long-1.json portable-long-results.json
replay cmp portable-long-results.json "$longBody/portable-long-results.json"
replay node audit-prefix.mjs seeded-portable-long-1.json ../../native-seeded-habitat/fresh/seeded-admission-withheld-1.json portable-prefix-results.json
replay cmp portable-prefix-results.json "$longBody/portable-prefix-results.json"

bodyContext="$integrated/body-context"
bodySurprise="$integrated/body-surprise"
bodyCadence="$integrated/body-surprise-cadence"
(cd "$bodyContext";sha256sum -c selection-freeze.sha256;sha256sum -c model-freeze.sha256;sha256sum -c audit-freeze.sha256;sha256sum -c guards.sha256;sha256sum -c calibration.sha256)
(cd "$bodySurprise";sha256sum -c freeze.sha256;sha256sum -c guards.sha256;sha256sum -c prior-results.sha256;sha256sum -c calibration.sha256)
(cd "$bodyCadence";sha256sum -c freeze.sha256;sha256sum -c audit-freeze.sha256;sha256sum -c live-freeze.sha256)
mkdir "$lab/native-body-context"
cd "$lab/native-body-context"
cp ../native-repeated-source/{prior-starts.json,old-habitat-panel.json,seeded-panel.json,repeated-panel.json} .
ln -s ../native-repeated-source/fresh/source source
ln -s ../native-repeated-source/fresh/peer-cue.mjs peer-cue.mjs
cp "$bodyContext/select.mjs" .
replay node select.mjs
for f in body-context-panel.json body-context-identities.json body-context-selection.json;do replay cmp "$f" "$bodyContext/$f";done
if [ "$prepare_only" = 1 ];then cp "$bodyContext/"{body-context-panel.json,body-context-identities.json,body-context-selection.json} .;fi
mkdir fresh
cp ../native-repeated-source/fresh/*.mjs ../native-repeated-source/fresh/repeated-panel.json fresh/
ln -s ../../native-repeated-source/fresh/source fresh/source
cp body-context-panel.json fresh/
cp "$bodyContext/"{context-run.mjs,context-forecast.mjs,audit-context.mjs,audit-parity.mjs,test-context.mjs} fresh/
cp "$bodySurprise/"{own-body-surprise.mjs,audit-surprise.mjs,test-surprise.mjs} fresh/
cp "$bodyCadence/"{dense-run.mjs,dense-live-run.mjs,audit-cadence.mjs} fresh/
cp "$distribution/distribution.mjs" fresh/
cp "$portable/own-body-forecast.mjs" fresh/
cd fresh
node test-context.mjs
node test-surprise.mjs
for i in 0 1;do
 replay node audit-surprise.mjs ../../native-interoceptive-episode/fresh/repeated-interoceptive-$i.json surprise-$i.json
 replay cmp surprise-$i.json "$bodySurprise/surprise-$i.json"
done
replay node audit-surprise.mjs ../../native-interoceptive-horizon-live/fresh/seeded-horizon-live-0.json surprise-2.json
replay cmp surprise-2.json "$bodySurprise/surprise-2.json"
replay node audit-surprise.mjs ../../native-interoceptive-horizon-live/fresh/seeded-portable-long-1.json surprise-long.json
replay cmp surprise-long.json "$bodySurprise/surprise-long.json"
replay node context-run.mjs 0 admission-withheld repeated 960 shadow
replay node audit-parity.mjs repeated-body-context-0.json ../../native-interoceptive-episode/fresh/repeated-interoceptive-0.json context-parity.json
replay cmp context-parity.json "$bodyContext/context-parity.json"
replay node audit-context.mjs repeated-body-context-0.json context-calibration.json
replay cmp context-calibration.json "$bodyContext/context-calibration.json"
replay node audit-surprise.mjs repeated-body-context-0.json surprise-context-calibration.json
replay cmp surprise-context-calibration.json "$bodySurprise/surprise-context-calibration.json"
(cd "$bodyContext";sha256sum -c holdout.sha256)
(cd "$bodySurprise";sha256sum -c holdout.sha256)
(cd "$bodyCadence";sha256sum -c results.sha256)
replay node dense-live-run.mjs 0 admission-withheld body-context 960 shadow
replay node audit-context.mjs body-context-body-cadence-0.json context-holdout.json
replay cmp context-holdout.json "$bodyContext/context-holdout.json"
replay node audit-surprise.mjs body-context-body-cadence-0.json surprise-holdout.json
replay cmp surprise-holdout.json "$bodySurprise/surprise-holdout.json"
cmp own-body-surprise.mjs "$repo/dna/experimental/own-body-surprise.mjs"
node "$repo/dna/tests/own-body-surprise.mjs"
replay node audit-cadence.mjs body-context-body-cadence-0.json cadence-holdout.json
replay cmp cadence-holdout.json "$bodyCadence/cadence-holdout.json"
bodyRevision="$integrated/body-revision"
(cd "$bodyRevision";sha256sum -c freeze.sha256;sha256sum -c results.sha256)
cp "$bodyRevision/evaluate-revision.mjs" .
for i in 0 1;do
 replay node evaluate-revision.mjs ../../native-interoceptive-episode/fresh/repeated-interoceptive-$i.json revision$i.json
 replay cmp revision$i.json "$bodyRevision/revision$i.json"
done
replay node evaluate-revision.mjs ../../native-interoceptive-horizon-live/fresh/seeded-horizon-live-0.json revision2.json
replay cmp revision2.json "$bodyRevision/revision2.json"
replay node evaluate-revision.mjs ../../native-interoceptive-horizon-live/fresh/seeded-portable-long-1.json revision3.json
replay cmp revision3.json "$bodyRevision/revision3.json"
replay node evaluate-revision.mjs body-context-body-cadence-0.json revision-holdout.json
replay cmp revision-holdout.json "$bodyRevision/revision-holdout.json"
embodiedRoute="$integrated/embodied-route"
(cd "$embodiedRoute";sha256sum -c freeze.sha256;sha256sum -c audit-freeze.sha256;sha256sum -c distinct-freeze.sha256;sha256sum -c menu-freeze.sha256;sha256sum -c results.sha256)
routeCuriosity="$integrated/route-curiosity"
(cd "$routeCuriosity";sha256sum -c freeze.sha256;sha256sum -c results.sha256)
mkdir "$lab/native-embodied-route"
cd "$lab/native-embodied-route"
mkdir fresh
cp ../native-seeded-long/fresh/*.mjs ../native-seeded-long/fresh/seeded-panel.json fresh/
ln -s ../../native-seeded-long/fresh/source fresh/source
cp "$embodiedRoute/"{route-run.mjs,visual-route.mjs,audit-route.mjs,audit-prefix.mjs,audit-route-distinct.mjs,audit-route-menu.mjs} fresh/
cp "$routeCuriosity/"{extract-routes.mjs,audit-gate.mjs} fresh/
cd fresh
replay node route-run.mjs 1 admission-withheld seeded 960 shadow
replay node audit-route.mjs seeded-embodied-route-1.json embodied-route-results.json
replay cmp embodied-route-results.json "$embodiedRoute/embodied-route-results.json"
replay node audit-prefix.mjs seeded-embodied-route-1.json ../../native-interoceptive-horizon-live/fresh/seeded-portable-long-1.json embodied-route-prefix.json
replay cmp embodied-route-prefix.json "$embodiedRoute/embodied-route-prefix.json"
replay node audit-route-distinct.mjs seeded-embodied-route-1.json embodied-route-distinct.json
replay cmp embodied-route-distinct.json "$embodiedRoute/embodied-route-distinct.json"
replay node audit-route-menu.mjs seeded-embodied-route-1.json embodied-route-menu.json
replay cmp embodied-route-menu.json "$embodiedRoute/embodied-route-menu.json"
replay node extract-routes.mjs seeded-embodied-route-1.json route-records.json
replay node audit-gate.mjs seeded-embodied-route-1.json route-records.json route-curiosity-results.json
replay cmp route-curiosity-results.json "$routeCuriosity/route-curiosity-results.json"
(cd "$integrated/embodied-route-holdout";sha256sum -c freeze.sha256)
routeHoldout="$integrated/embodied-route-holdout"
(cd "$routeHoldout";sha256sum -c results.sha256)
mkdir "$lab/native-embodied-route-holdout"
cd "$lab/native-embodied-route-holdout"
mkdir fresh
cp ../native-body-context/fresh/*.mjs ../native-body-context/fresh/body-context-panel.json fresh/
ln -s ../../native-repeated-source/fresh/source fresh/source
cp "$embodiedRoute/visual-route.mjs" fresh/
cp "$routeHoldout/"*.mjs fresh/
cp "$routeCuriosity/audit-gate.mjs" fresh/
cd fresh
replay node holdout-run.mjs 0 admission-withheld body-context 960 shadow
replay node audit-route.mjs body-context-embodied-route-0.json route-holdout-results.json
replay cmp route-holdout-results.json "$routeHoldout/route-holdout-results.json"
replay node audit-route-distinct.mjs body-context-embodied-route-0.json route-holdout-distinct.json
replay cmp route-holdout-distinct.json "$routeHoldout/route-holdout-distinct.json"
replay node audit-route-menu.mjs body-context-embodied-route-0.json route-holdout-menu.json
replay cmp route-holdout-menu.json "$routeHoldout/route-holdout-menu.json"
replay node extract-routes.mjs body-context-embodied-route-0.json route-records.json
replay node audit-gate.mjs body-context-embodied-route-0.json route-records.json route-holdout-curiosity.json
replay cmp route-holdout-curiosity.json "$routeHoldout/route-holdout-curiosity.json"
replay node audit-parity.mjs body-context-embodied-route-0.json ../../native-body-context/fresh/body-context-body-cadence-0.json route-holdout-parity.json
replay cmp route-holdout-parity.json "$routeHoldout/route-holdout-parity.json"
chainAudit="$integrated/approach-acquire-sample"
(cd "$chainAudit";sha256sum -c freeze.sha256;sha256sum -c results.sha256)
cd "$lab/native-body-context/fresh"
cp "$chainAudit/audit-chain.mjs" .
for i in 0 1;do
 replay node audit-chain.mjs ../../native-interoceptive-episode/fresh/repeated-interoceptive-$i.json chain$i.json
 replay cmp chain$i.json "$chainAudit/chain$i.json"
done
replay node audit-chain.mjs ../../native-interoceptive-horizon-live/fresh/seeded-horizon-live-0.json chain2.json
replay cmp chain2.json "$chainAudit/chain2.json"
replay node audit-chain.mjs ../../native-interoceptive-horizon-live/fresh/seeded-portable-long-1.json chain3.json
replay cmp chain3.json "$chainAudit/chain3.json"
replay node audit-chain.mjs body-context-body-cadence-0.json chain4.json
replay cmp chain4.json "$chainAudit/chain4.json"

distanceControl="$integrated/route-distance-control"
(cd "$distanceControl";sha256sum -c freeze.sha256;sha256sum -c gate-freeze.sha256;sha256sum -c results.sha256)
cd "$lab/native-embodied-route/fresh"
cp "$distanceControl/"{audit-distance.mjs,audit-comparable-gate.mjs} .
replay node audit-distance.mjs seeded-embodied-route-1.json route-records.json route-distance0.json
replay cmp route-distance0.json "$distanceControl/route-distance0.json"
replay node audit-comparable-gate.mjs seeded-embodied-route-1.json route-records.json route-gate0.json
replay cmp route-gate0.json "$distanceControl/route-gate0.json"
cd "$lab/native-embodied-route-holdout/fresh"
cp "$distanceControl/"{audit-distance.mjs,audit-comparable-gate.mjs} .
replay node audit-distance.mjs body-context-embodied-route-0.json route-records.json route-distance1.json
replay cmp route-distance1.json "$distanceControl/route-distance1.json"
replay node audit-comparable-gate.mjs body-context-embodied-route-0.json route-records.json route-gate1.json
replay cmp route-gate1.json "$distanceControl/route-gate1.json"

loosePhysics="$integrated/loose-produce-physics"
(cd "$loosePhysics";sha256sum -c freeze.sha256;sha256sum -c audit-freeze.sha256;sha256sum -c final-freeze.sha256;sha256sum -c receipt-freeze.sha256;sha256sum -c physical-result.sha256)
mkdir "$lab/native-loose-produce"
cd "$lab/native-loose-produce"
mkdir fresh
cp ../native-repeated-source/fresh/*.mjs ../native-repeated-source/fresh/repeated-panel.json fresh/
cp ../native-body-context/fresh/body-context-panel.json fresh/
cp -aL ../native-repeated-source/fresh/source fresh/source
cp "$loosePhysics/"{loose-run.mjs,loose-validated-run.mjs,test-physics.mjs,test-receipt.mjs,audit-loose.mjs,audit-prefix.mjs} fresh/
patch --batch fresh/source/src/ecology.js < "$loosePhysics/loose-release.patch"
printf '%s  %s\n' 4950d03329df9f5748b38ba8a15aa72ba8290b6e77b7cde4bb33b18ac0d1f153 fresh/source/src/ecology.js | sha256sum -c
cd fresh
node test-physics.mjs >physics-results.json
cmp physics-results.json "$loosePhysics/physics-results.json"
replay node loose-run.mjs 0 admission-withheld repeated 960 shadow
replay node audit-loose.mjs repeated-loose-0.json first-physical-only-results.json
replay cmp first-physical-only-results.json "$loosePhysics/first-physical-only-results.json"
replay node audit-prefix.mjs repeated-loose-0.json ../../native-interoceptive-episode/fresh/repeated-interoceptive-0.json first-physical-only-prefix.json
replay cmp first-physical-only-prefix.json "$loosePhysics/first-physical-only-prefix.json"
if [ "$prepare_only" != 1 ];then mv repeated-loose-0.json repeated-loose-physical-only-0.json;fi
patch --batch source/src/discovery-result-object.js < "$loosePhysics/loose-type.patch"
patch --batch source/src/action-provenance-observer.js < "$loosePhysics/loose-capture.patch"
printf '%s  %s\n' 487aed368b55097921b5af100b2bb50acd294942b02ede97dbc719a9cbd51dde source/src/discovery-result-object.js | sha256sum -c
printf '%s  %s\n' ce551743cfbda2da3a0db26b42cea50c0ca9431baffd5877f05fac01fabbfb5d source/src/action-provenance-observer.js | sha256sum -c
node test-receipt.mjs
(cd "$loosePhysics";sha256sum -c corrected0.sha256)
replay node loose-validated-run.mjs 0 admission-withheld repeated 960 shadow
replay node audit-loose.mjs repeated-loose-0.json loose-corrected-results0.json
replay cmp loose-corrected-results0.json "$loosePhysics/loose-corrected-results0.json"
replay node audit-prefix.mjs repeated-loose-0.json ../../native-interoceptive-episode/fresh/repeated-interoceptive-0.json corrected-prefix0.json
replay cmp corrected-prefix0.json "$loosePhysics/corrected-prefix0.json"
looseProcedure="$integrated/loose-procedure"
looseChoice="$integrated/loose-procedure-choice"
(cd "$looseProcedure";sha256sum -c freeze.sha256;sha256sum -c adapter-freeze.sha256;sha256sum -c live-freeze.sha256;sha256sum -c live-audit-freeze.sha256;sha256sum -c first-results.sha256)
(cd "$looseChoice";sha256sum -c freeze.sha256;sha256sum -c causal-freeze.sha256;sha256sum -c control-audit-freeze.sha256;sha256sum -c first-results.sha256)
cp "$looseProcedure/"{own-loose-procedure.mjs,native-loose-port.mjs,audit-portable.mjs,test-procedure.mjs,loose-live-run.mjs,audit-live.mjs} .
cp "$looseChoice/"{opportunity.mjs,audit-choice.mjs,choice-run.mjs,audit-controls.mjs} .
node test-procedure.mjs
replay node audit-portable.mjs repeated-loose-0.json loose-corrected-results0.json portable-loose0.json
replay cmp portable-loose0.json "$looseProcedure/portable-loose0.json"
replay node audit-choice.mjs repeated-loose-0.json loose-choice0.json
replay cmp loose-choice0.json "$looseChoice/loose-choice0.json"
(cd "$loosePhysics";sha256sum -c corrected1.sha256;sha256sum -c receipt-parity-freeze.sha256)
cp "$loosePhysics/audit-receipt-parity.mjs" .
replay node audit-receipt-parity.mjs repeated-loose-physical-only-0.json repeated-loose-0.json receipt-parity.json
replay cmp receipt-parity.json "$loosePhysics/receipt-parity.json"
(cd "$looseProcedure";sha256sum -c second-results.sha256)
(cd "$looseChoice";sha256sum -c second-results.sha256)
replay node loose-live-run.mjs 0 admission-withheld body-context 960 shadow
replay node audit-loose.mjs body-context-loose-0.json loose-corrected-results1.json
replay cmp loose-corrected-results1.json "$loosePhysics/loose-corrected-results1.json"
replay node audit-prefix.mjs body-context-loose-0.json ../../native-body-context/fresh/body-context-body-cadence-0.json corrected-prefix1.json
replay cmp corrected-prefix1.json "$loosePhysics/corrected-prefix1.json"
replay node audit-portable.mjs body-context-loose-0.json loose-corrected-results1.json portable-loose1.json
replay cmp portable-loose1.json "$looseProcedure/portable-loose1.json"
replay node audit-live.mjs body-context-loose-0.json loose-live-audit1.json
replay cmp loose-live-audit1.json "$looseProcedure/loose-live-audit1.json"
replay node audit-choice.mjs body-context-loose-0.json loose-choice1.json
replay cmp loose-choice1.json "$looseChoice/loose-choice1.json"
(cd "$looseChoice";sha256sum -c shadow-freeze.sha256;sha256sum -c shadow-results.sha256)
(cd "$looseProcedure";sha256sum -c shadow-results.sha256)
cp "$looseChoice/"{choice-run-fixed-shadow.mjs,audit-shadow.mjs} .
replay node choice-run-fixed-shadow.mjs 0 admission-withheld repeated 960 shadow shadow
replay node audit-shadow.mjs repeated-procedure-shadow-0.json repeated-loose-0.json loose-choice0.json procedure-shadow-results.json
replay cmp procedure-shadow-results.json "$looseChoice/procedure-shadow-results.json"
replay node audit-live.mjs repeated-procedure-shadow-0.json loose-shadow-live-audit.json
replay cmp loose-shadow-live-audit.json "$looseProcedure/loose-shadow-live-audit.json"
(cd "$looseChoice";sha256sum -c capacity-freeze.sha256;sha256sum -c causal-results.sha256)
cp "$looseChoice/audit-capacity.mjs" .
replay node choice-run.mjs 0 admission-withheld repeated 960 shadow withheld
replay node choice-run.mjs 0 admission-withheld repeated 960 shadow active
replay node audit-controls.mjs repeated-procedure-shadow-0.json repeated-procedure-withheld-0.json repeated-procedure-active-0.json repeated-loose-0.json procedure-causal-results.json
replay cmp procedure-causal-results.json "$looseChoice/procedure-causal-results.json"
replay node audit-loose.mjs repeated-procedure-active-0.json active-loose-results.json
replay cmp active-loose-results.json "$looseChoice/active-loose-results.json"
replay node audit-capacity.mjs repeated-procedure-active-0.json repeated-procedure-shadow-0.json procedure-causal-results.json procedure-capacity.json
replay cmp procedure-capacity.json "$looseChoice/procedure-capacity.json"
cmp own-loose-procedure.mjs "$repo/dna/experimental/own-loose-procedure.mjs"
node "$repo/dna/tests/own-loose-procedure.mjs"

readiness="$integrated/readiness-prerequisites"
(cd "$readiness";sha256sum -c freeze.sha256;sha256sum -c results.sha256)
cp "$readiness/"*.mjs .
cmp own-readiness.mjs "$repo/dna/experimental/own-readiness.mjs"
cmp own-state-transition.mjs "$repo/dna/experimental/own-state-transition.mjs"
cmp compose-prerequisite.mjs "$repo/dna/experimental/compose-prerequisite.mjs"
node test-readiness.mjs
node test-readiness-native.mjs
node test-state-transition.mjs
node test-compose-prerequisite.mjs
replay node readiness-holdout-run.mjs 1 admission-withheld repeated 960 shadow
replay node readiness-live-run.mjs 1 admission-withheld repeated 960 shadow
replay node audit-readiness-port.mjs readiness-port-first.json repeated-loose-0.json body-context-loose-0.json
replay cmp readiness-port-first.json "$readiness/readiness-port-first.json"
replay node audit-readiness-port.mjs readiness-port-holdout.json repeated-loose-1.json
replay cmp readiness-port-holdout.json "$readiness/readiness-port-holdout.json"
replay node audit-readiness-holdout-loose.mjs repeated-loose-1.json readiness-holdout-loose.json
replay cmp readiness-holdout-loose.json "$readiness/readiness-holdout-loose.json"
replay node audit-readiness-live.mjs repeated-readiness-live-1.json repeated-loose-1.json readiness-live-parity.json
replay cmp readiness-live-parity.json "$readiness/readiness-live-parity.json"
replay node audit-live.mjs repeated-readiness-live-1.json readiness-live-loose.json
replay cmp readiness-live-loose.json "$readiness/readiness-live-loose.json"
replay node audit-state-transitions.mjs state-transitions-first.json repeated-loose-0.json body-context-loose-0.json
replay node audit-state-transitions.mjs state-transitions-holdout.json repeated-loose-1.json
replay node audit-transition-forecast.mjs transition-forecasts-first.json state-transitions-first.json
replay node audit-transition-forecast.mjs transition-forecasts-holdout.json state-transitions-holdout.json
replay node audit-prerequisite-plan.mjs prerequisite-first.json repeated-procedure-shadow-0.json state-transitions-first.json body-context-loose-0.json state-transitions-first.json
replay node audit-prerequisite-plan.mjs prerequisite-holdout.json repeated-readiness-live-1.json state-transitions-holdout.json
replay node audit-retention-opportunities.mjs prerequisite-first.json retention-opportunities-first.json repeated-procedure-shadow-0.json body-context-loose-0.json
replay node audit-retention-opportunities.mjs prerequisite-holdout.json retention-opportunities-holdout.json repeated-readiness-live-1.json
replay node compact-prerequisite-results.mjs prerequisite-compact.json
replay cmp prerequisite-compact.json "$readiness/prerequisite-compact.json"

retainedOutput="$integrated/retained-output-choice"
(cd "$retainedOutput";sha256sum -c freeze.sha256;sha256sum -c results.sha256)
cp "$retainedOutput/"*.mjs .
node test-output-continuation.mjs
node test-derive-output-relevance.mjs
replay node audit-output-continuation-gates.mjs output-continuation-gates-initial.json repeated-loose-0.json body-context-loose-0.json repeated-loose-1.json repeated-procedure-active-0.json
replay node compact-output-gates.mjs output-continuation-gates-initial.json output-gates-compact.json
replay cmp output-gates-compact.json "$retainedOutput/output-gates-compact.json"
replay node output-continuation-run.mjs 0 admission-withheld repeated 960 shadow shadow
replay node output-continuation-run.mjs 0 admission-withheld repeated 960 shadow active
replay node output-continuation-run.mjs 0 admission-withheld body-context 960 shadow shadow
replay node output-continuation-run.mjs 0 admission-withheld body-context 960 shadow active
replay node audit-output-causal.mjs repeated-output-continuation-shadow-0.json repeated-output-continuation-active-0.json repeated-loose-0.json output-causal-results0.json
replay cmp output-causal-results0.json "$retainedOutput/output-causal-results0.json"
replay node audit-output-causal.mjs body-context-output-continuation-shadow-0.json body-context-output-continuation-active-0.json body-context-loose-0.json output-causal-results1.json
replay cmp output-causal-results1.json "$retainedOutput/output-causal-results1.json"
replay node audit-derived-relevance.mjs output-relevance-results0.json repeated-output-continuation-shadow-0.json repeated-output-continuation-active-0.json
replay cmp output-relevance-results0.json "$retainedOutput/output-relevance-results0.json"
replay node audit-derived-relevance.mjs output-relevance-results1.json body-context-output-continuation-shadow-0.json body-context-output-continuation-active-0.json
replay cmp output-relevance-results1.json "$retainedOutput/output-relevance-results1.json"

continuity="$integrated/own-output-continuity"
(cd "$continuity";sha256sum -c freeze.sha256;sha256sum -c results.sha256)
cp "$continuity/"*.mjs .
cmp own-output-continuity.mjs "$repo/dna/experimental/own-output-continuity.mjs"
cmp derive-output-relevance.mjs "$repo/dna/experimental/derive-output-relevance.mjs"
node test-output-continuity.mjs
replay node continuity-long-run.mjs 1 admission-withheld repeated 1920 shadow
replay node audit-continuity-long.mjs repeated-continuity-long-1.json repeated-readiness-live-1.json continuity-long-results.json
replay cmp continuity-long-results.json "$continuity/continuity-long-results.json"
replay node audit-held-body-readiness.mjs held-body-readiness.json repeated-loose-0.json body-context-loose-0.json repeated-loose-1.json
replay cmp held-body-readiness.json "$continuity/held-body-readiness.json"

outputGoal="$integrated/learned-output-goal"
(cd "$outputGoal";sha256sum -c freeze.sha256;sha256sum -c results.sha256)
cp "$outputGoal/"*.mjs .
cmp learned-output-goal.mjs "$repo/dna/experimental/learned-output-goal.mjs"
node test-output-goal.mjs
node test-learned-output-goal.mjs
replay node output-goal-run.mjs 0 admission-withheld body-context 960 shadow active shadow
replay node output-goal-run.mjs 0 admission-withheld body-context 960 shadow active active
replay node audit-output-goal-causal.mjs body-context-output-goal-shadow-0.json body-context-output-goal-active-0.json body-context-output-continuation-active-0.json body-context-output-continuation-shadow-0.json output-goal-results.json
replay cmp output-goal-results.json "$outputGoal/output-goal-results.json"
replay node audit-learned-output-goal.mjs learned-output-goal-replay.json body-context-output-goal-shadow-0.json body-context-output-goal-active-0.json
replay cmp learned-output-goal-replay.json "$outputGoal/learned-output-goal-replay.json"
replay node audit-digestive-bottleneck.mjs output-goal-results.json body-context-output-goal-active-0.json digestive-bottleneck.json repeated-loose-0.json body-context-loose-0.json repeated-loose-1.json
replay cmp digestive-bottleneck.json "$outputGoal/digestive-bottleneck.json"
node test-digestive-closure.mjs
replay node audit-digestive-closure.mjs digestive-bottleneck.json body-context-output-goal-active-0.json digestive-closure.json repeated-loose-0.json body-context-loose-0.json repeated-loose-1.json
replay cmp digestive-closure.json "$outputGoal/digestive-closure.json"
node test-digestive-partition.mjs
replay node audit-digestive-partition.mjs digestive-bottleneck.json body-context-output-goal-active-0.json digestive-partition.json
replay cmp digestive-partition.json "$outputGoal/digestive-partition.json"

nativeResidue="$integrated/native-digestive-residue"
(cd "$nativeResidue";sha256sum -c freeze.sha256;sha256sum -c unit-results.sha256)
mkdir -p "$lab/native-residue-v1/fresh"
cd "$lab/native-residue-v1/fresh"
cp "$lab/native-loose-produce/fresh/"*.mjs "$lab/native-loose-produce/fresh/"*panel.json .
cp -aL "$lab/native-loose-produce/fresh/source" source
(cd source;sha256sum -c "$nativeResidue/source-before.sha256"
 cp "$nativeResidue/"research-digestive-{residues,closure,transfer}.js src/
 patch --batch --fuzz=0 -p0 < "$nativeResidue/native-residue.patch"
 sha256sum -c "$nativeResidue/source-after.sha256")
cp "$nativeResidue/"*.mjs .
node test-native-residue.mjs "$lab/native-loose-produce/fresh/source/src" > native-residue-unit-results.json
cmp native-residue-unit-results.json "$nativeResidue/native-residue-unit-results.json"
node test-residue-save-boundary.mjs > native-residue-save-results.json
cmp native-residue-save-results.json "$nativeResidue/native-residue-save-results.json"

(cd "$nativeResidue";sha256sum -c results.sha256)
replay node residue-native-run.mjs 0 admission-withheld repeated 960 shadow off
replay node residue-native-run.mjs 0 admission-withheld repeated 960 shadow on
replay node residue-native-run.mjs 1 admission-withheld repeated 960 shadow off
replay node residue-native-run.mjs 1 admission-withheld repeated 960 shadow on
replay node residue-goal-run.mjs 0 admission-withheld body-context 960 shadow active shadow on
replay node residue-goal-run.mjs 0 admission-withheld body-context 960 shadow active active on
replay node audit-native-residue.mjs repeated-residue-off-0.json repeated-residue-on-0.json native-residue-results0.json
replay cmp native-residue-results0.json "$nativeResidue/native-residue-results0.json"
replay node audit-native-residue.mjs repeated-residue-off-1.json repeated-residue-on-1.json native-residue-results1.json
replay cmp native-residue-results1.json "$nativeResidue/native-residue-results1.json"
replay node audit-loose.mjs repeated-residue-off-0.json residue-default-loose0.json
replay cmp residue-default-loose0.json "$nativeResidue/residue-default-loose0.json"
replay cmp residue-default-loose0.json "$loosePhysics/loose-corrected-results0.json"
replay node audit-readiness-holdout-loose.mjs repeated-residue-off-1.json residue-default-loose1.json
replay cmp residue-default-loose1.json "$nativeResidue/residue-default-loose1.json"
replay cmp residue-default-loose1.json "$readiness/readiness-holdout-loose.json"
replay node audit-residue-goal.mjs body-context-residue-goal-shadow-on-0.json body-context-residue-goal-active-on-0.json residue-goal-results.json
replay cmp residue-goal-results.json "$nativeResidue/residue-goal-results.json"
replay node audit-derived-relevance.mjs residue-output-relevance.json body-context-residue-goal-shadow-on-0.json body-context-residue-goal-active-on-0.json
replay cmp residue-output-relevance.json "$nativeResidue/residue-output-relevance.json"
replay node audit-learned-output-goal.mjs residue-learned-goal-replay.json body-context-residue-goal-shadow-on-0.json body-context-residue-goal-active-on-0.json
replay cmp residue-learned-goal-replay.json "$nativeResidue/residue-learned-goal-replay.json"
replay node audit-paid-sample-readiness.mjs paid-sample-readiness-initial.json repeated-residue-off-0.json repeated-residue-on-0.json repeated-residue-off-1.json repeated-residue-on-1.json body-context-residue-goal-shadow-on-0.json body-context-residue-goal-active-on-0.json
replay cmp paid-sample-readiness-initial.json "$nativeResidue/paid-sample-readiness-initial.json"

gradient="$integrated/resource-gradient-social"
(cd "$gradient";sha256sum -c freeze.sha256;sha256sum -c results.sha256)
cp "$gradient/"*.mjs "$gradient/gradient-prior-starts.json" .
cmp own-pose-contrast.mjs "$repo/dna/experimental/own-pose-contrast.mjs"
node test-own-pose-contrast.mjs
node test-own-delay-source-hypothesis.mjs
node select-resource-gradients.mjs
cmp resource-gradient-panel.json "$gradient/resource-gradient-panel.json"
cmp resource-gradient-selection.json "$gradient/resource-gradient-selection.json"
replay node resource-gradient-run.mjs 0 admission-withheld resource-gradient 1920 shadow on
replay node resource-gradient-run.mjs 1 admission-withheld resource-gradient 1920 shadow on
replay node resource-gradient-pose-live-run.mjs 1 admission-withheld resource-gradient 960 shadow on
replay node audit-gradient-life.mjs resource-gradient-results.json resource-gradient-residue-on-0.json resource-gradient-residue-on-1.json
replay cmp resource-gradient-results.json "$gradient/resource-gradient-results.json"
replay node audit-paid-sample-readiness.mjs paid-sample-readiness-gradient.json resource-gradient-residue-on-0.json resource-gradient-residue-on-1.json
replay cmp paid-sample-readiness-gradient.json "$gradient/paid-sample-readiness-gradient.json"
replay node audit-interrupted-personal-goals.mjs interrupted-goals-initial.json repeated-residue-on-0.json repeated-residue-on-1.json
replay cmp interrupted-goals-initial.json "$gradient/interrupted-goals-initial.json"
replay node audit-interrupted-personal-goals.mjs interrupted-goals-gradient.json resource-gradient-residue-on-0.json resource-gradient-residue-on-1.json
replay cmp interrupted-goals-gradient.json "$gradient/interrupted-goals-gradient.json"
replay node audit-own-delay-source.mjs own-delay-source-initial.json repeated-residue-on-0.json repeated-residue-on-1.json body-context-residue-goal-shadow-on-0.json body-context-residue-goal-active-on-0.json
replay cmp own-delay-source-initial.json "$gradient/own-delay-source-initial.json"
replay node audit-pose-contrast.mjs pose-contrast-initial.json repeated-residue-on-0.json repeated-residue-on-1.json body-context-residue-goal-shadow-on-0.json body-context-residue-goal-active-on-0.json
replay node compact-pose-audit.mjs pose-contrast-initial.json pose-contrast-initial-compact.json
replay cmp pose-contrast-initial-compact.json "$gradient/pose-contrast-initial-compact.json"
replay node audit-pose-contrast.mjs pose-contrast-gradient.json resource-gradient-residue-on-0.json resource-gradient-residue-on-1.json
replay cmp pose-contrast-gradient.json "$gradient/pose-contrast-gradient.json"
replay node audit-pose-live-prefix.mjs resource-gradient-pose-live-1.json resource-gradient-residue-on-1.json pose-live-prefix.json
replay cmp pose-live-prefix.json "$gradient/pose-live-prefix.json"
replay node audit-pose-contrast.mjs pose-contrast-live.json resource-gradient-pose-live-1.json
replay cmp pose-contrast-live.json "$gradient/pose-contrast-live.json"
replay node audit-need-capacity.mjs need-capacity-gradient.json resource-gradient-residue-on-0.json resource-gradient-residue-on-1.json
replay cmp need-capacity-gradient.json "$gradient/need-capacity-gradient.json"

capacity="$integrated/need-capacity-preparation"
(cd "$capacity";sha256sum -c capacity-freeze.sha256;sha256sum -c results.sha256)
mkdir -p "$lab/capacity-v1/fresh"
cd "$lab/capacity-v1/fresh"
cp "$lab/native-residue-v1/fresh/"*.mjs "$lab/native-residue-v1/fresh/"*panel.json .
cp -aL "$lab/native-residue-v1/fresh/source" source
sha256sum -c "$capacity/capacity-host-before.sha256"
patch --batch --fuzz=0 source/src/discovery.js < "$capacity/capacity-host.patch"
sha256sum -c "$capacity/capacity-host-after.sha256"
cp "$capacity/"*.mjs .
node test-capacity-preparation.mjs
replay node audit-capacity-prospective.mjs "$lab/native-residue-v1/fresh/resource-gradient-residue-on-0.json" "$lab/native-residue-v1/fresh/need-capacity-gradient.json" "$lab/native-residue-v1/fresh/resource-gradient-residue-on-1.json" capacity-prospective.json
replay cmp capacity-prospective.json "$capacity/capacity-prospective.json"
replay node audit-temporal-cause-limits.mjs "$lab/native-residue-v1/fresh/resource-gradient-residue-on-1.json" "$lab/native-residue-v1/fresh/pose-contrast-gradient.json" temporal-cause-limits.json
replay cmp temporal-cause-limits.json "$capacity/temporal-cause-limits.json"
replay node capacity-run.mjs 0 admission-withheld resource-gradient 1440 shadow on shadow
replay node capacity-run.mjs 0 admission-withheld resource-gradient 1440 shadow on active
replay node audit-capacity-causal.mjs resource-gradient-capacity-shadow-0.json resource-gradient-capacity-active-0.json "$lab/native-residue-v1/fresh/resource-gradient-residue-on-0.json" capacity-causal-results.json
replay cmp capacity-causal-results.json "$capacity/capacity-causal-results.json"

prepared="$integrated/prepared-inquiry-goal"
(cd "$prepared";sha256sum -c prepared-freeze.sha256;sha256sum -c results.sha256)
mkdir -p "$lab/prepared-inquiry-v1/fresh"
cd "$lab/prepared-inquiry-v1/fresh"
cp "$lab/capacity-v1/fresh/"*.mjs "$lab/capacity-v1/fresh/"*panel.json .
cp -aL "$lab/capacity-v1/fresh/source" source
sha256sum -c "$prepared/prepared-host-before.sha256"
patch --batch --fuzz=0 -p0 < "$prepared/prepared-host.patch"
sha256sum -c "$prepared/prepared-host-after.sha256"
cp "$prepared/"*.mjs .
cmp prepared-inquiry-goal.mjs "$repo/dna/experimental/prepared-inquiry-goal.mjs"
node test-prepared-inquiry-goal.mjs
replay node prepared-inquiry-run.mjs 0 admission-withheld resource-gradient 1140 shadow on active shadow
replay node prepared-inquiry-run.mjs 0 admission-withheld resource-gradient 1140 shadow on active active
replay node audit-prepared-inquiry.mjs resource-gradient-prepared-shadow-0.json resource-gradient-prepared-active-0.json "$lab/capacity-v1/fresh/resource-gradient-capacity-active-0.json" "$lab/capacity-v1/fresh/resource-gradient-capacity-shadow-0.json" prepared-inquiry-results.json
replay cmp prepared-inquiry-results.json "$prepared/prepared-inquiry-results.json"

holdoutSocial="$integrated/prepared-holdout-social"
(cd "$holdoutSocial";sha256sum -c prepared-holdout-freeze.sha256;sha256sum -c peer-no-change-freeze.sha256;sha256sum -c results.sha256)
cp "$holdoutSocial/"*.mjs "$holdoutSocial/gradient-prior-starts.json" .
cmp peer-visible-no-change.mjs "$repo/dna/experimental/peer-visible-no-change.mjs"
cmp native-peer-no-change-port.mjs "$repo/dna/experimental/native-peer-no-change-port.mjs"
node test-peer-visible-no-change.mjs
node select-prepared-holdouts.mjs
cmp prepared-holdout-panel.json "$holdoutSocial/prepared-holdout-panel.json"
cmp prepared-holdout-selection.json "$holdoutSocial/prepared-holdout-selection.json"
replay node prepared-holdout-run.mjs 0 admission-withheld prepared-holdout 1440 shadow on active shadow
replay node prepared-holdout-run.mjs 1 admission-withheld prepared-holdout 1440 shadow on active shadow
replay node audit-prepared-holdout-life.mjs prepared-holdout-life.json prepared-holdout-prepared-shadow-0.json prepared-holdout-prepared-shadow-1.json
replay cmp prepared-holdout-life.json "$holdoutSocial/prepared-holdout-life.json"
replay node audit-need-capacity.mjs prepared-holdout-capacity.json prepared-holdout-prepared-shadow-0.json prepared-holdout-prepared-shadow-1.json
replay cmp prepared-holdout-capacity.json "$holdoutSocial/prepared-holdout-capacity.json"
replay node audit-capacity-prospective.mjs prepared-holdout-prepared-shadow-0.json prepared-holdout-capacity.json prepared-holdout-prepared-shadow-1.json prepared-holdout-prospective.json
replay cmp prepared-holdout-prospective.json "$holdoutSocial/prepared-holdout-prospective.json"
replay node audit-peer-visible-no-change.mjs peer-no-change-initial.json "$lab/native-residue-v1/fresh/resource-gradient-residue-on-0.json" "$lab/native-residue-v1/fresh/resource-gradient-residue-on-1.json"
replay cmp peer-no-change-initial.json "$holdoutSocial/peer-no-change-initial.json"
replay node peer-no-change-live-run.mjs 1 admission-withheld resource-gradient 960 shadow on
replay node audit-no-change-live-prefix.mjs resource-gradient-no-change-live-1.json "$lab/native-residue-v1/fresh/resource-gradient-residue-on-1.json" peer-no-change-live-prefix.json
replay cmp peer-no-change-live-prefix.json "$holdoutSocial/peer-no-change-live-prefix.json"
replay node audit-peer-visible-no-change.mjs peer-no-change-live-results.json resource-gradient-no-change-live-1.json
replay cmp peer-no-change-live-results.json "$holdoutSocial/peer-no-change-live-results.json"
replay node audit-peer-visible-no-change.mjs peer-no-change-holdouts.json prepared-holdout-prepared-shadow-0.json prepared-holdout-prepared-shadow-1.json
replay cmp peer-no-change-holdouts.json "$holdoutSocial/peer-no-change-holdouts.json"

dormant="$integrated/dormant-prepared-inquiry"
(cd "$dormant";sha256sum -c freeze.sha256;sha256sum -c results.sha256)
mkdir -p "$lab/dormant-prepared-v1/fresh"
cd "$lab/dormant-prepared-v1/fresh"
cp "$lab/prepared-inquiry-v1/fresh/"*.mjs "$lab/prepared-inquiry-v1/fresh/"*panel.json .
cp -aL "$lab/prepared-inquiry-v1/fresh/source" source
cp "$dormant/"*.mjs .
node test-dormant-prepared-inquiry.mjs
replay node dormant-inquiry-run.mjs 0 admission-withheld resource-gradient 1140 shadow on active active
replay node audit-dormant-inquiry.mjs resource-gradient-dormant-active-0.json "$lab/prepared-inquiry-v1/fresh/resource-gradient-prepared-active-0.json" dormant-inquiry-results.json
replay cmp dormant-inquiry-results.json "$dormant/dormant-inquiry-results.json"

day="$integrated/full-day-lifetime-memory"
arch="$integrated/body-association-archive"
diag="$integrated/body-judgment-diagnostics"
(cd "$day";sha256sum -c prepared-long-freeze.sha256;sha256sum -c results.sha256)
cd "$lab/prepared-inquiry-v1/fresh"
cp "$day/"*.mjs .
replay node prepared-holdout-long-run.mjs 0 admission-withheld prepared-holdout 3600 shadow on active shadow
replay node prepared-holdout-long-run.mjs 1 admission-withheld prepared-holdout 3600 shadow on active shadow
replay node audit-exact-life-prefix.mjs prepared-holdout-prepared-shadow-0.json prepared-holdout-long-shadow-0.json full-day-prefix0.json
replay cmp full-day-prefix0.json "$day/full-day-prefix0.json"
replay node audit-exact-life-prefix.mjs prepared-holdout-prepared-shadow-1.json prepared-holdout-long-shadow-1.json full-day-prefix1.json
replay cmp full-day-prefix1.json "$day/full-day-prefix1.json"
replay node audit-full-day-life.mjs full-day-life.json prepared-holdout-long-shadow-0.json prepared-holdout-long-shadow-1.json
replay cmp full-day-life.json "$day/full-day-life.json"
replay node audit-day-physical-archive.mjs full-day-physical-archive.json prepared-holdout-long-shadow-0.json prepared-holdout-long-shadow-1.json
replay cmp full-day-physical-archive.json "$day/full-day-physical-archive.json"
replay node audit-peer-visible-no-change.mjs full-day-peer-no-change.json prepared-holdout-long-shadow-0.json prepared-holdout-long-shadow-1.json
replay cmp full-day-peer-no-change.json "$day/full-day-peer-no-change.json"
replay node audit-natural-nourishment-reuse.mjs full-day-nourishment.json prepared-holdout-long-shadow-0.json prepared-holdout-long-shadow-1.json
replay cmp full-day-nourishment.json "$day/full-day-nourishment.json"
replay node audit-full-day-route-stalls.mjs full-day-route-stalls.json prepared-holdout-long-shadow-0.json prepared-holdout-long-shadow-1.json
replay cmp full-day-route-stalls.json "$day/full-day-route-stalls.json"

(cd "$arch";sha256sum -c body-chain-archive-freeze.sha256;sha256sum -c body-archive-live-freeze.sha256;sha256sum -c results.sha256)
cp "$arch/"*.mjs .
cmp consolidating-body-chain.mjs "$repo/dna/experimental/consolidating-body-chain.mjs"
node test-consolidating-body-chain.mjs
replay node audit-body-chain-archive.mjs body-chain-archive-initial.json "$lab/native-residue-v1/fresh/resource-gradient-residue-on-0.json" "$lab/native-residue-v1/fresh/resource-gradient-residue-on-1.json" prepared-holdout-prepared-shadow-0.json prepared-holdout-prepared-shadow-1.json
replay cmp body-chain-archive-initial.json "$arch/body-chain-archive-initial.json"
replay node audit-body-chain-archive.mjs body-chain-archive-long.json prepared-holdout-long-shadow-0.json prepared-holdout-long-shadow-1.json
replay cmp body-chain-archive-long.json "$arch/body-chain-archive-long.json"
replay node body-archive-live-run.mjs 1 admission-withheld resource-gradient 1920 shadow on
replay node audit-exact-life-prefix.mjs "$lab/native-residue-v1/fresh/resource-gradient-residue-on-1.json" resource-gradient-body-archive-live-1.json body-archive-live-parity.json
replay cmp body-archive-live-parity.json "$arch/body-archive-live-parity.json"
replay node audit-body-chain-archive.mjs body-chain-archive-live.json resource-gradient-body-archive-live-1.json
replay cmp body-chain-archive-live.json "$arch/body-chain-archive-live.json"
replay node audit-body-archive-choice.mjs body-archive-choice-initial.json "$lab/native-residue-v1/fresh/resource-gradient-residue-on-0.json" "$lab/native-residue-v1/fresh/resource-gradient-residue-on-1.json" prepared-holdout-prepared-shadow-0.json prepared-holdout-prepared-shadow-1.json
replay cmp body-archive-choice-initial.json "$arch/body-archive-choice-initial.json"
replay node audit-body-archive-choice.mjs body-archive-choice-long.json prepared-holdout-long-shadow-0.json prepared-holdout-long-shadow-1.json
replay cmp body-archive-choice-long.json "$arch/body-archive-choice-long.json"
replay node audit-body-archive-choice.mjs body-archive-choice-live.json resource-gradient-body-archive-live-1.json
replay cmp body-archive-choice-live.json "$arch/body-archive-choice-live.json"

(cd "$diag";sha256sum -c energy-capacity-freeze.sha256;sha256sum -c activity-forecast-freeze.sha256;sha256sum -c own-action-body-freeze.sha256;sha256sum -c results.sha256)
cp "$diag/"*.mjs "$repo/dna/experimental/own-body-forecast.mjs" .
node test-own-need-mismatch.mjs
node test-own-activity-conditioned-forecast.mjs
node test-own-action-body-memory.mjs
replay node audit-energy-capacity.mjs energy-capacity-initial.json "$lab/native-residue-v1/fresh/resource-gradient-residue-on-0.json" "$lab/native-residue-v1/fresh/resource-gradient-residue-on-1.json" prepared-holdout-prepared-shadow-0.json prepared-holdout-prepared-shadow-1.json
replay cmp energy-capacity-initial.json "$diag/energy-capacity-initial.json"
replay node audit-energy-capacity.mjs energy-capacity-long.json prepared-holdout-long-shadow-0.json prepared-holdout-long-shadow-1.json
replay cmp energy-capacity-long.json "$diag/energy-capacity-long.json"
replay node audit-activity-conditioned-forecast.mjs activity-forecast-initial.json "$lab/native-residue-v1/fresh/resource-gradient-residue-on-0.json" "$lab/native-residue-v1/fresh/resource-gradient-residue-on-1.json" prepared-holdout-prepared-shadow-0.json prepared-holdout-prepared-shadow-1.json
replay node compact-diagnostic.mjs activity activity-forecast-initial.json activity-initial-compact.json
replay cmp activity-initial-compact.json "$diag/activity-initial-compact.json"
replay node audit-activity-conditioned-forecast.mjs activity-forecast-long.json prepared-holdout-long-shadow-0.json prepared-holdout-long-shadow-1.json
replay node compact-diagnostic.mjs activity activity-forecast-long.json activity-long-compact.json
replay cmp activity-long-compact.json "$diag/activity-long-compact.json"
replay node audit-own-action-body.mjs own-action-body-initial.json "$lab/native-residue-v1/fresh/resource-gradient-residue-on-0.json" "$lab/native-residue-v1/fresh/resource-gradient-residue-on-1.json" prepared-holdout-prepared-shadow-0.json prepared-holdout-prepared-shadow-1.json
replay node compact-diagnostic.mjs action own-action-body-initial.json action-initial-compact.json
replay cmp action-initial-compact.json "$diag/action-initial-compact.json"
replay node audit-own-action-body.mjs own-action-body-long.json prepared-holdout-long-shadow-0.json prepared-holdout-long-shadow-1.json
replay node compact-diagnostic.mjs action own-action-body-long.json action-long-compact.json
replay cmp action-long-compact.json "$diag/action-long-compact.json"

routeStudy="$integrated/route-witness"
(cd "$routeStudy";sha256sum -c route-witness-freeze.sha256;sha256sum -c results.sha256)
mkdir -p "$lab/route-witness-v1/fresh"
cd "$lab/route-witness-v1/fresh"
cp "$lab/prepared-inquiry-v1/fresh/"*.mjs "$lab/prepared-inquiry-v1/fresh/"*panel.json .
cp -aL "$lab/prepared-inquiry-v1/fresh/source" source
sha256sum -c "$routeStudy/route-witness-before.sha256"
patch --batch --fuzz=0 -p0 < "$routeStudy/route-witness-host.patch"
sha256sum -c "$routeStudy/route-witness-after.sha256"
cp "$routeStudy/"*.mjs .
node test-own-route-reconsideration.mjs
replay node audit-own-route-reconsideration.mjs route-reconsideration-day.json "$lab/prepared-inquiry-v1/fresh/prepared-holdout-long-shadow-0.json" "$lab/prepared-inquiry-v1/fresh/prepared-holdout-long-shadow-1.json"
replay node compact-route-reconsideration.mjs route-reconsideration-day.json route-reconsideration-summary.json
replay cmp route-reconsideration-summary.json "$routeStudy/route-reconsideration-summary.json"
replay node route-witness-run.mjs 0 admission-withheld prepared-holdout 1200 shadow on active shadow
replay node audit-route-witness.mjs prepared-holdout-route-witness-0.json "$lab/prepared-inquiry-v1/fresh/prepared-holdout-long-shadow-0.json" route-reconsideration-day.json route-witness-results.json
replay cmp route-witness-results.json "$routeStudy/route-witness-results.json"

routeChoiceStudy="$integrated/route-choice"
mkdir -p "$lab/route-choice-v1/fresh"
cd "$lab/route-choice-v1/fresh"
cp "$lab/route-witness-v1/fresh/"*.mjs "$lab/route-witness-v1/fresh/"*panel.json .
cp -aL "$lab/route-witness-v1/fresh/source" source
cp "$routeChoiceStudy/"*.mjs "$routeChoiceStudy/"*.patch "$routeChoiceStudy/"*.sha256 .
sha256sum -c route-choice-freeze.sha256
sha256sum -c route-choice-audit-freeze.sha256
sha256sum -c route-choice-before.sha256
patch --batch --fuzz=0 -p0 < route-choice-host.patch
sha256sum -c route-choice-after.sha256
node test-choose-reconsidered-route.mjs
replay node route-choice-run.mjs 0 admission-withheld prepared-holdout 1440 shadow on active shadow active
replay node route-choice-run.mjs 0 admission-withheld prepared-holdout 1440 shadow on active shadow shadow
replay node audit-route-choice.mjs prepared-holdout-route-choice-active-0.json prepared-holdout-route-choice-shadow-0.json "$lab/prepared-inquiry-v1/fresh/prepared-holdout-prepared-shadow-0.json" route-choice-results.json
replay cmp route-choice-results.json "$routeChoiceStudy/route-choice-results.json"
(cd "$routeChoiceStudy";sha256sum -c results.sha256)
replay node audit-route-abstention.mjs prepared-holdout-route-choice-active-0.json prepared-holdout-route-choice-shadow-0.json route-abstention-diagnostic.json
replay cmp route-abstention-diagnostic.json "$routeChoiceStudy/route-abstention-diagnostic.json"

thermal="$integrated/thermal-recess"
(cd "$thermal";sha256sum -c host-results.sha256)
mkdir -p "$lab/thermal-recess-v1"
cd "$lab/thermal-recess-v1"
cp "$thermal/"*.mjs "$thermal/"*freeze.sha256 .
sha256sum -c recess-opportunity-freeze.sha256
sha256sum -c recess-crossing-freeze.sha256
sha256sum -c recess-physics-freeze.sha256
node test-research-rock-recess.mjs > recess-physics.log
cmp recess-physics.log "$thermal/recess-physics.log"
replay node audit-recess-opportunities.mjs recess-opportunities.json "$lab/prepared-inquiry-v1/fresh/prepared-holdout-long-shadow-0.json" "$lab/prepared-inquiry-v1/fresh/prepared-holdout-long-shadow-1.json"
replay cmp recess-opportunities.json "$thermal/recess-opportunities.json"
replay node audit-recess-crossings.mjs recess-crossings.json "$lab/prepared-inquiry-v1/fresh/prepared-holdout-long-shadow-0.json" "$lab/prepared-inquiry-v1/fresh/prepared-holdout-long-shadow-1.json"
replay cmp recess-crossings.json "$thermal/recess-crossings.json"
cd "$lab/route-choice-v1/fresh"
cp "$thermal/audit-thermal-host-envelope.mjs" "$thermal/thermal-host-freeze.sha256" .
sha256sum -c thermal-host-freeze.sha256
replay node audit-thermal-host-envelope.mjs thermal-host-envelope.json "$lab/prepared-inquiry-v1/fresh/prepared-holdout-long-shadow-0.json" "$lab/prepared-inquiry-v1/fresh/prepared-holdout-long-shadow-1.json"
replay cmp thermal-host-envelope.json "$thermal/thermal-host-envelope.json"

thermalLive="$thermal/live"
mkdir -p "$lab/thermal-recess-v1/live"
cd "$lab/thermal-recess-v1/live"
cp "$lab/prepared-inquiry-v1/fresh/"*.mjs "$lab/prepared-inquiry-v1/fresh/"*panel.json .
cp -aL "$lab/prepared-inquiry-v1/fresh/source" source
cp "$thermalLive/"*.mjs "$thermalLive/"*.patch "$thermalLive/"*.sha256 .
cp "$thermalLive/source/src/"* source/src/
sha256sum -c thermal-recess-live-freeze.sha256
sha256sum -c thermal-recess-audit-freeze.sha256
sha256sum -c thermal-recess-before.sha256
patch --batch --fuzz=0 -p0 < thermal-recess-host.patch
sha256sum -c thermal-recess-after.sha256
cmp own-local-transition.mjs "$repo/dna/experimental/own-local-transition.mjs"
node test-own-local-transition.mjs
(cd "$thermalLive";sha256sum -c results.sha256)
replay node thermal-recess-run.mjs 1 admission-withheld prepared-holdout 3300 shadow on active shadow physical
replay node thermal-recess-run.mjs 1 admission-withheld prepared-holdout 3300 shadow on active shadow shadow
replay node audit-thermal-recess-live.mjs prepared-holdout-recess-physical-1.json prepared-holdout-recess-shadow-1.json "$lab/prepared-inquiry-v1/fresh/prepared-holdout-long-shadow-1.json" thermal-recess-live-results.json
replay cmp thermal-recess-live-results.json "$thermalLive/thermal-recess-live-results.json"

purposeProgress="$integrated/purpose-progress"
mkdir -p "$lab/purpose-progress-v1"
cd "$lab/purpose-progress-v1"
cp "$purposeProgress/"*.mjs "$purposeProgress/"*.sha256 .
sha256sum -c purpose-progress-freeze.sha256
node test-own-purpose-progress.mjs
(cd "$purposeProgress";sha256sum -c results.sha256)
replay node audit-own-purpose-progress.mjs "$lab/route-choice-v1/fresh/prepared-holdout-route-choice-shadow-0.json" purpose-progress-audit.json
replay cmp purpose-progress-audit.json "$purposeProgress/purpose-progress-audit.json"

purposeOpportunity="$integrated/purpose-opportunity"
mkdir -p "$lab/purpose-opportunity-v1/fresh"
cd "$lab/purpose-opportunity-v1/fresh"
cp "$lab/route-choice-v1/fresh/"*.mjs "$lab/route-choice-v1/fresh/"*panel.json .
cp -aL "$lab/route-choice-v1/fresh/source" source
cp "$purposeOpportunity/"*.mjs "$purposeOpportunity/"*.patch "$purposeOpportunity/"*.sha256 .
sha256sum -c purpose-opportunity-freeze.sha256
sha256sum -c purpose-opportunity-audit-freeze.sha256
sha256sum -c purpose-opportunity-before.sha256
patch --batch --fuzz=0 -p0 < purpose-opportunity-host.patch
sha256sum -c purpose-opportunity-after.sha256
(cd "$purposeOpportunity";sha256sum -c results.sha256)
replay node purpose-opportunity-run.mjs 0 admission-withheld prepared-holdout 1440 shadow on active shadow shadow
replay node audit-purpose-opportunity.mjs prepared-holdout-purpose-opportunity-0.json "$lab/route-choice-v1/fresh/prepared-holdout-route-choice-shadow-0.json" "$lab/purpose-progress-v1/purpose-progress-audit.json" purpose-opportunity-results.json
replay cmp purpose-opportunity-results.json "$purposeOpportunity/purpose-opportunity-results.json"

thermalChoice="$integrated/thermal-choice"
mkdir -p "$lab/thermal-choice-v1/fresh"
cd "$lab/thermal-choice-v1/fresh"
cp "$lab/thermal-recess-v1/live/"*.mjs "$lab/thermal-recess-v1/live/"*panel.json .
cp -aL "$lab/thermal-recess-v1/live/source" source
cp "$thermalChoice/"*.mjs "$thermalChoice/"*.patch "$thermalChoice/"*.sha256 .
sha256sum -c thermal-choice-freeze.sha256
sha256sum -c thermal-choice-audit-freeze.sha256
sha256sum -c thermal-choice-before.sha256
patch --batch --fuzz=0 -p0 < thermal-choice-host.patch
sha256sum -c thermal-choice-after.sha256
node test-learned-ambient-intention.mjs
(cd "$thermalChoice";sha256sum -c results.sha256)
replay node thermal-choice-run.mjs 1 admission-withheld prepared-holdout 3300 shadow on active shadow physical active
replay node thermal-choice-run.mjs 1 admission-withheld prepared-holdout 3300 shadow on active shadow physical withheld
replay node audit-thermal-choice.mjs prepared-holdout-thermal-choice-active-1.json prepared-holdout-thermal-choice-withheld-1.json "$lab/thermal-recess-v1/live/prepared-holdout-recess-physical-1.json" thermal-choice-results.json
replay cmp thermal-choice-results.json "$thermalChoice/thermal-choice-results.json"

thermalHoldout="$integrated/thermal-holdout"
mkdir -p "$lab/thermal-holdout-v1/fresh"
cd "$lab/thermal-holdout-v1/fresh"
cp "$lab/thermal-choice-v1/fresh/"*.mjs "$lab/thermal-choice-v1/fresh/"*panel.json .
cp -aL "$lab/thermal-choice-v1/fresh/source" source
cp "$thermalHoldout/"*.mjs "$thermalHoldout/"*.sha256 .
sha256sum -c thermal-holdout-freeze.sha256
sha256sum -c thermal-holdout-audit-freeze.sha256
cmp learned-ambient-intention.mjs "$repo/dna/experimental/learned-ambient-intention.mjs"
(cd "$thermalHoldout";sha256sum -c results.sha256)
for site in 0 1;do for arm in active withheld;do
replay node thermal-holdout-run.mjs "$site" admission-withheld resource-gradient 3600 shadow on active shadow physical "$arm"
done;done
replay node audit-thermal-holdout.mjs resource-gradient-thermal-holdout-active-0.json resource-gradient-thermal-holdout-withheld-0.json resource-gradient-thermal-holdout-active-1.json resource-gradient-thermal-holdout-withheld-1.json thermal-holdout-results.json
replay cmp thermal-holdout-results.json "$thermalHoldout/thermal-holdout-results.json"

ambientEffect="$integrated/ambient-effect"
mkdir -p "$lab/ambient-effect-v1"
cd "$lab/ambient-effect-v1"
cp "$ambientEffect/"*.mjs "$ambientEffect/"*.sha256 .
sha256sum -c ambient-effect-freeze.sha256
sha256sum -c ambient-effect-audit-freeze.sha256
node test-own-ambient-effect.mjs
(cd "$ambientEffect";sha256sum -c results.sha256)
replay node audit-own-ambient-effect.mjs "$lab/thermal-choice-v1/fresh/prepared-holdout-thermal-choice-active-1.json" "$lab/thermal-choice-v1/fresh/prepared-holdout-thermal-choice-withheld-1.json" ambient-effect-results.json
replay cmp ambient-effect-results.json "$ambientEffect/ambient-effect-results.json"

purposeInquiry="$integrated/purpose-inquiry"
mkdir -p "$lab/purpose-inquiry-v1/fresh"
cd "$lab/purpose-inquiry-v1/fresh"
cp "$lab/purpose-opportunity-v1/fresh/"*.mjs "$lab/purpose-opportunity-v1/fresh/"*panel.json .
cp -aL "$lab/purpose-opportunity-v1/fresh/source" source
cp "$purposeInquiry/"*.mjs "$purposeInquiry/"*.patch "$purposeInquiry/"*.sha256 .
sha256sum -c purpose-inquiry-freeze.sha256
sha256sum -c purpose-inquiry-audit-freeze.sha256
sha256sum -c purpose-inquiry-before.sha256
patch --batch --fuzz=0 -p0 < purpose-inquiry-host.patch
sha256sum -c purpose-inquiry-after.sha256
node test-bounded-purpose-inquiry.mjs
(cd "$purposeInquiry";sha256sum -c results.sha256)
replay node purpose-inquiry-run.mjs 0 admission-withheld prepared-holdout 1440 shadow on active shadow shadow active
replay node purpose-inquiry-run.mjs 0 admission-withheld prepared-holdout 1440 shadow on active shadow shadow withheld
replay node audit-purpose-inquiry.mjs prepared-holdout-purpose-inquiry-active-0.json prepared-holdout-purpose-inquiry-withheld-0.json "$lab/purpose-opportunity-v1/fresh/prepared-holdout-purpose-opportunity-0.json" purpose-inquiry-results.json
replay cmp purpose-inquiry-results.json "$purposeInquiry/purpose-inquiry-results.json"

socialThermal="$integrated/thermal-social-opportunities"
mkdir -p "$lab/thermal-social-audit-v1"
cd "$lab/thermal-social-audit-v1"
cp "$socialThermal/"*.mjs "$socialThermal/"*.sha256 .
sha256sum -c thermal-social-freeze.sha256
(cd "$socialThermal";sha256sum -c results.sha256)
replay node audit-thermal-social-opportunities.mjs "$lab/thermal-holdout-v1/fresh/resource-gradient-thermal-holdout-active-0.json" "$lab/thermal-holdout-v1/fresh/resource-gradient-thermal-holdout-withheld-0.json" "$lab/thermal-holdout-v1/fresh/resource-gradient-thermal-holdout-active-1.json" "$lab/thermal-holdout-v1/fresh/resource-gradient-thermal-holdout-withheld-1.json" thermal-social-opportunities.json
replay cmp thermal-social-opportunities.json "$socialThermal/thermal-social-opportunities.json"

richSocial="$integrated/rich-social-panel"
mkdir -p "$lab/rich-social-panel-v1"
cd "$lab/rich-social-panel-v1"
cp "$lab/prepared-inquiry-v1/fresh/"{peer-cue.mjs,gradient-prior-starts.json,repeated-panel.json,body-context-panel.json,resource-gradient-panel.json,prepared-holdout-panel.json} .
cp -aL "$lab/prepared-inquiry-v1/fresh/source" source
cp "$richSocial/"*.mjs "$richSocial/"*.sha256 .
sha256sum -c rich-social-freeze.sha256
(cd "$richSocial";sha256sum -c results.sha256)
node select-rich-social.mjs
cmp rich-social-panel.json "$richSocial/rich-social-panel.json"
cmp rich-social-selection.json "$richSocial/rich-social-selection.json"

# Prepared only: next scheduled native rich-social behavioral runs are
# not part of a claimed result until their actual evidence is verified.
mkdir -p "$lab/rich-social-live-v1/fresh"
cd "$lab/rich-social-live-v1/fresh"
cp "$lab/thermal-holdout-v1/fresh/"*.mjs "$lab/thermal-holdout-v1/fresh/"*panel.json .
cp -aL "$lab/thermal-holdout-v1/fresh/source" source
cp "$richSocial/"{rich-social-run.mjs,rich-social-panel.json,rich-social-run-freeze.sha256} .
sha256sum -c rich-social-run-freeze.sha256
node --check rich-social-run.mjs

richLive="$integrated/rich-social-live"
cp "$richLive/"{audit-rich-social.mjs,audit-rich-social-freeze.sha256,audit-retained-social-rich.mjs,retained-social-rich-freeze.sha256} .
sha256sum -c audit-rich-social-freeze.sha256
sha256sum -c retained-social-rich-freeze.sha256
mkdir temporal
cp "$richLive/temporal/"{own-appraisal-temporal.mjs,test-own-appraisal-temporal.mjs,audit-own-appraisal-temporal.mjs,freeze.sha256} temporal/
(cd temporal;sha256sum -c freeze.sha256;node test-own-appraisal-temporal.mjs)

cp "$richLive/"{compact-rich-results.mjs,audit-nochange-coeligibility.mjs,bind-visible-custody-motor.mjs,audit-custody-binding.mjs,rich-social-custody-live-run.mjs,rich-social-custody-live-freeze.sha256,audit-rich-live-prefix.mjs,run-rich-social.sh,completed-audits-freeze.sha256,results.sha256} .
cp "$richLive/temporal/"{own-appraisal-temporal.mjs,audit-own-appraisal-temporal.mjs} .
cp "$integrated/full-day-lifetime-memory/audit-natural-nourishment-reuse.mjs" "$integrated/prepared-holdout-social/audit-peer-visible-no-change.mjs" "$integrated/thermal-holdout/audit-thermal-holdout.mjs" .
cp "$integrated/resource-gradient-social/"{audit-pose-contrast.mjs,own-delay-source-hypothesis.mjs,own-pose-contrast.mjs,native-own-pose-contrast-port.mjs} .
sha256sum -c completed-audits-freeze.sha256
sha256sum -c rich-social-custody-live-freeze.sha256
node --check rich-social-custody-live-run.mjs
replay bash run-rich-social.sh
cp "$richLive/"{rich-social-pose-live-run.mjs,rich-social-pose-live-freeze.sha256} .
sha256sum -c rich-social-pose-live-freeze.sha256
node --check rich-social-pose-live-run.mjs
replay node rich-social-pose-live-run.mjs 1 admission-withheld rich-social 1680 shadow on active shadow physical active
replay node audit-rich-live-prefix.mjs rich-social-pose-live-active-1.json rich-social-rich-life-active-1.json rich-pose-live-prefix-1.json
replay node audit-pose-contrast.mjs rich-pose-live-results.json rich-social-pose-live-active-1.json
replay sha256sum -c results.sha256

mkdir hardened
cp "$richLive/hardened/"{bind-visible-custody-motor.mjs,test-custody-motor-binding.mjs,freeze.sha256} hardened/
(cd hardened;sha256sum -c freeze.sha256;node test-custody-motor-binding.mjs)
richHold="$integrated/rich-social-holdout"
mkdir -p "$lab/rich-social-holdout-selection"
cd "$lab/rich-social-holdout-selection"
cp "$lab/rich-social-panel-v1/"{peer-cue.mjs,gradient-prior-starts.json,repeated-panel.json,body-context-panel.json,resource-gradient-panel.json,prepared-holdout-panel.json} .
cp "$lab/rich-social-panel-v1/rich-social-panel.json" prior-rich-social-panel.json
cp -aL "$lab/rich-social-panel-v1/source" source
cp "$richHold/"{select-rich-social-holdout.mjs,rich-holdout-freeze.sha256} .
node select-rich-social-holdout.mjs
sha256sum -c rich-holdout-freeze.sha256
cmp rich-social-holdout-panel.json "$richHold/rich-social-holdout-panel.json"
cmp rich-social-holdout-selection.json "$richHold/rich-social-holdout-selection.json"
mkdir -p "$lab/rich-social-holdout-v1/fresh"
cd "$lab/rich-social-holdout-v1/fresh"
cp "$lab/rich-social-live-v1/fresh/"*.mjs .
cp -aL "$lab/rich-social-live-v1/fresh/source" source
cp "$richHold/"{rich-social-holdout-run.mjs,rich-social-holdout-run-freeze.sha256,rich-social-holdout-panel.json,audit-holdout-custody-live.mjs,run-rich-holdout.sh,holdout-audit-freeze.sha256} .
sha256sum -c rich-social-holdout-run-freeze.sha256
sha256sum -c holdout-audit-freeze.sha256
node --check rich-social-holdout-run.mjs

cp "$richHold/results.sha256" .
replay bash run-rich-holdout.sh
replay sha256sum -c results.sha256
cmp "$richLive/hardened/bind-visible-custody-motor.mjs" "$repo/dna/experimental/bind-visible-custody-motor.mjs"
mkdir hardened-replay
cp ./*.mjs hardened-replay/
cp "$richLive/hardened/bind-visible-custody-motor.mjs" hardened-replay/
ln -s ../source hardened-replay/source
cd hardened-replay
for mode in strict identity;do
 if [ "$mode" = identity ];then modeEnv=(env CUSTODY_BINDING_IDENTITY=1);else modeEnv=(env -u CUSTODY_BINDING_IDENTITY);fi
 replay "${modeEnv[@]}" node audit-custody-binding.mjs hardened-calibration-"$mode".json "$lab/rich-social-live-v1/fresh/rich-social-rich-life-active-0.json" "$lab/rich-social-live-v1/fresh/rich-social-rich-life-withheld-0.json" "$lab/rich-social-live-v1/fresh/rich-social-rich-life-active-1.json" "$lab/rich-social-live-v1/fresh/rich-social-rich-life-withheld-1.json"
 replay cmp hardened-calibration-"$mode".json "$lab/rich-social-live-v1/fresh/rich-custody-$([ "$mode" = identity ] && echo identity || echo binding)-results.json"
 replay "${modeEnv[@]}" node audit-custody-binding.mjs hardened-holdout-"$mode".json "../rich-social-holdout-custody-binding-live-active-0.json" "../rich-social-holdout-custody-binding-live-active-1.json"
 replay cmp hardened-holdout-"$mode".json "../holdout-custody-$mode.json"
done

socialChoice="$integrated/social-choice"
mkdir -p "$lab/social-choice-v1/fresh"
cd "$lab/social-choice-v1/fresh"
cp "$lab/rich-social-holdout-v1/fresh/"*.mjs "$lab/rich-social-holdout-v1/fresh/rich-social-holdout-panel.json" .
cp -aL "$lab/rich-social-holdout-v1/fresh/source" source
cp "$socialChoice/"*.mjs "$socialChoice/"*.sha256 .
cp "$repo/dna/experimental/bind-visible-custody-motor.mjs" .
sha256sum -c social-choice-freeze.sha256
sha256sum -c inquiry-freeze.sha256
node test-observed-custody-choice.mjs
node test-observed-possibility-inquiry.mjs
node --check social-choice-run.mjs

sha256sum -c negative-choice-freeze.sha256
node test-observed-no-change-choice.mjs
freshChoice="$integrated/social-choice-holdout"
mkdir -p "$lab/social-choice-holdout-selection"
cd "$lab/social-choice-holdout-selection"
cp "$lab/rich-social-holdout-selection/"{peer-cue.mjs,gradient-prior-starts.json,repeated-panel.json,body-context-panel.json,resource-gradient-panel.json,prepared-holdout-panel.json,prior-rich-social-panel.json} .
cp "$lab/rich-social-holdout-selection/rich-social-holdout-panel.json" prior-rich-holdout-panel.json
cp -aL "$lab/rich-social-holdout-selection/source" source
cp "$freshChoice/"{select-social-choice-holdout.mjs,fresh-choice-panel-freeze.sha256} .
node select-social-choice-holdout.mjs
sha256sum -c fresh-choice-panel-freeze.sha256
cmp social-choice-holdout-panel.json "$freshChoice/social-choice-holdout-panel.json"
cmp social-choice-holdout-selection.json "$freshChoice/social-choice-holdout-selection.json"
mkdir -p "$lab/social-choice-holdout-v1/fresh"
cd "$lab/social-choice-holdout-v1/fresh"
cp "$lab/social-choice-v1/fresh/"*.mjs .
cp -aL "$lab/social-choice-v1/fresh/source" source
cp "$freshChoice/"{social-choice-holdout-run.mjs,audit-social-choice-holdout.mjs,social-choice-holdout-panel.json,fresh-choice-run-freeze.sha256} .
sha256sum -c fresh-choice-run-freeze.sha256
node --check social-choice-holdout-run.mjs

socialConsolidation="$integrated/social-consolidation"
for dest in "$lab/social-choice-v1/fresh" "$lab/social-choice-holdout-v1/fresh";do
 cd "$dest"
 cp "$socialConsolidation/"*.mjs "$socialConsolidation/consolidation-freeze.sha256" .
 sha256sum -c consolidation-freeze.sha256
 node test-social-association-memory.mjs
done

socialSampling="$integrated/social-sampling"
for dest in "$lab/social-choice-v1/fresh" "$lab/social-choice-holdout-v1/fresh";do
 cd "$dest"
 cp "$socialSampling/"*.mjs "$socialSampling/sample-inquiry-freeze.sha256" .
 sha256sum -c sample-inquiry-freeze.sha256
 node test-observed-sample-inquiry.mjs
done

choiceResults="$integrated/social-choice-results"
for mode in long fresh;do
 if [ "$mode" = long ];then
  cd "$lab/social-choice-v1/fresh"
  driver=social-choice-run.mjs;panel=rich-social-holdout;horizon=2400;audit=audit-social-choice.mjs
 else
  cd "$lab/social-choice-holdout-v1/fresh"
  driver=social-choice-holdout-run.mjs;panel=social-choice-holdout;horizon=1440;audit=audit-social-choice-holdout.mjs
 fi
 cp "$socialSampling/"{compact-sample-opportunities.mjs,compact-sample-freeze.sha256} .
 sha256sum -c compact-sample-freeze.sha256
 for i in 0 1;do for arm in active withheld;do
  replay node "$driver" "$i" admission-withheld "$panel" "$horizon" shadow on active shadow physical active "$arm"
 done;done
 files=("$panel-social-choice-active-0.json" "$panel-social-choice-withheld-0.json" "$panel-social-choice-active-1.json" "$panel-social-choice-withheld-1.json")
 replay node "$audit" "$mode-choice-results.json" "${files[@]}"
 replay node audit-observed-inquiry.mjs "$mode-inquiry-results.json" "${files[@]}"
 replay node audit-observed-no-change-choice.mjs "$mode-negative-results.json" "${files[@]}"
 replay node audit-social-association.mjs "$mode-consolidation-results.json" "${files[@]}"
 replay node audit-observed-sample-inquiry.mjs "$mode-sample-results.json" "${files[@]}"
 replay node compact-sample-opportunities.mjs "$mode-sample-results.json" "$mode-sample-compact.json" "${files[@]}"
 cp "$choiceResults/$mode-audits.sha256" .
 replay sha256sum -c "$mode-audits.sha256"
done
sampleLive="$socialSampling/live-choice"
mkdir -p "$lab/social-sample-choice-v1/fresh"
cd "$lab/social-sample-choice-v1/fresh"
cp "$lab/social-choice-holdout-v1/fresh/"*.mjs "$lab/social-choice-holdout-v1/fresh/social-choice-holdout-panel.json" .
cp -aL "$lab/social-choice-holdout-v1/fresh/source" source
cp "$sampleLive/"*.mjs "$sampleLive/"*.sha256 .
sha256sum -c sample-choice-live-freeze.sha256
sha256sum -c sample-live-audit-freeze.sha256
node --check sample-choice-run.mjs

sampleCorrected="$socialSampling/corrected"
cp "$sampleCorrected/"*.mjs "$sampleCorrected/"*.sha256 .
sha256sum -c corrected-audit-freeze.sha256
sha256sum -c corrected-sample-run-freeze.sha256
node test-own-sample-history.mjs
node --check sample-choice-corrected-run.mjs
for mode in long fresh;do
 if [ "$mode" = long ];then cd "$lab/social-choice-v1/fresh";panel=rich-social-holdout
 else cd "$lab/social-choice-holdout-v1/fresh";panel=social-choice-holdout
 fi
 cp "$sampleCorrected/"{own-sample-history.mjs,audit-observed-sample-corrected.mjs} .
 files=("$panel-social-choice-active-0.json" "$panel-social-choice-withheld-0.json" "$panel-social-choice-active-1.json" "$panel-social-choice-withheld-1.json")
 replay node audit-observed-sample-corrected.mjs "$mode-sample-corrected-results.json" "${files[@]}"
 replay node compact-sample-opportunities.mjs "$mode-sample-corrected-results.json" "$mode-sample-corrected-compact.json" "${files[@]}"
 cp "$sampleCorrected/$mode-corrected-results.sha256" .
 replay sha256sum -c "$mode-corrected-results.sha256"
done
sampleFresh="$socialSampling/fresh-holdout"
mkdir -p "$lab/social-sample-holdout-selection"
cd "$lab/social-sample-holdout-selection"
cp "$lab/social-choice-holdout-selection/"{peer-cue.mjs,gradient-prior-starts.json,repeated-panel.json,body-context-panel.json,resource-gradient-panel.json,prepared-holdout-panel.json,prior-rich-social-panel.json,prior-rich-holdout-panel.json} .
cp "$lab/social-choice-holdout-selection/social-choice-holdout-panel.json" prior-social-choice-panel.json
cp -aL "$lab/social-choice-holdout-selection/source" source
cp "$sampleFresh/"{select-sample-holdout.mjs,fresh-sample-panel-freeze.sha256} .
node select-sample-holdout.mjs
sha256sum -c fresh-sample-panel-freeze.sha256
cmp sample-holdout-panel.json "$sampleFresh/sample-holdout-panel.json"
cmp sample-holdout-selection.json "$sampleFresh/sample-holdout-selection.json"
mkdir -p "$lab/social-sample-holdout-v1/fresh"
cd "$lab/social-sample-holdout-v1/fresh"
cp "$lab/social-sample-choice-v1/fresh/"*.mjs .
cp -aL "$lab/social-sample-choice-v1/fresh/source" source
cp "$sampleFresh/"*.mjs "$sampleFresh/"*.sha256 "$sampleFresh/sample-holdout-panel.json" .
sha256sum -c fresh-sample-run-freeze.sha256
sha256sum -c corrected-holdout-run-freeze.sha256
node --check sample-holdout-corrected-run.mjs

# Corrected live calibration and independent sample observation trials.
sampleHardened="$socialSampling/hardened"
(cd "$sampleHardened";sha256sum -c freeze.sha256;node test-observed-sample-inquiry.mjs)
cmp "$sampleHardened/observed-sample-inquiry.mjs" "$repo/dna/experimental/observed-sample-inquiry.mjs"
cd "$lab/social-sample-choice-v1/fresh"
for i in 0 1;do for arm in active withheld;do
 replay node sample-choice-corrected-run.mjs "$i" admission-withheld social-choice-holdout 480 shadow on active shadow physical active "$arm"
done;done
old="$lab/social-choice-holdout-v1/fresh"
replay node audit-sample-choice-corrected.mjs sample-corrected-results.json social-choice-holdout-sample-corrected-active-0.json social-choice-holdout-sample-corrected-withheld-0.json "$old/social-choice-holdout-social-choice-withheld-0.json" social-choice-holdout-sample-corrected-active-1.json social-choice-holdout-sample-corrected-withheld-1.json "$old/social-choice-holdout-social-choice-withheld-1.json"
replay cmp sample-corrected-results.json "$sampleCorrected/sample-corrected-results.json"
replay node audit-sample-choice-corrected-final.mjs sample-corrected-final-results.json social-choice-holdout-sample-corrected-active-0.json social-choice-holdout-sample-corrected-withheld-0.json "$old/social-choice-holdout-social-choice-withheld-0.json" social-choice-holdout-sample-corrected-active-1.json social-choice-holdout-sample-corrected-withheld-1.json "$old/social-choice-holdout-social-choice-withheld-1.json"
replay cmp sample-corrected-final-results.json "$sampleCorrected/sample-corrected-final-results.json"

cd "$lab/social-sample-holdout-v1/fresh"
cp "$sampleFresh/"{audit-sample-followthrough.mjs,audit-sample-holdout-corrected-final.mjs} .
for i in 0 1;do for arm in active withheld;do
 replay node sample-holdout-corrected-run.mjs "$i" admission-withheld sample-holdout 600 shadow on active shadow physical active "$arm"
done;done
files=(sample-holdout-sample-corrected-active-0.json sample-holdout-sample-corrected-withheld-0.json sample-holdout-sample-corrected-active-1.json sample-holdout-sample-corrected-withheld-1.json)
replay node audit-sample-holdout-corrected.mjs sample-holdout-corrected-results.json "${files[@]}"
replay cmp sample-holdout-corrected-results.json "$sampleFresh/sample-holdout-corrected-results.json"
replay node audit-sample-holdout-corrected-final.mjs sample-holdout-final-results.json "${files[@]}"
replay cmp sample-holdout-final-results.json "$sampleFresh/sample-holdout-final-results.json"
replay node audit-sample-followthrough.mjs sample-holdout-corrected-results.json sample-holdout-followthrough.json "${files[@]}"
replay cmp sample-holdout-followthrough.json "$sampleFresh/sample-holdout-followthrough.json"
# Hardened selector exact replay; separately retain frozen live sources.
mkdir hardened-replay
cp ./*.mjs hardened-replay/
cp "$sampleHardened/observed-sample-inquiry.mjs" hardened-replay/
ln -s ../source hardened-replay/source
cd hardened-replay
replay node audit-sample-holdout-corrected.mjs hardened-holdout-results.json "../${files[0]}" "../${files[1]}" "../${files[2]}" "../${files[3]}"
replay cmp hardened-holdout-results.json ../sample-holdout-corrected-results.json
base="$lab/social-sample-choice-v1/fresh"
replay node audit-sample-choice-corrected.mjs hardened-calibration-results.json "$base/social-choice-holdout-sample-corrected-active-0.json" "$base/social-choice-holdout-sample-corrected-withheld-0.json" "$old/social-choice-holdout-social-choice-withheld-0.json" "$base/social-choice-holdout-sample-corrected-active-1.json" "$base/social-choice-holdout-sample-corrected-withheld-1.json" "$old/social-choice-holdout-social-choice-withheld-1.json"
replay cmp hardened-calibration-results.json "$base/sample-corrected-results.json"

sampleEarlier="$socialSampling/earlier-calibration"
mkdir -p "$lab/social-sample-earlier-v1/fresh"
cd "$lab/social-sample-earlier-v1/fresh"
cp "$base/"*.mjs "$lab/social-choice-v1/fresh/rich-social-holdout-panel.json" .
cp -aL "$base/source" source
cp "$sampleEarlier/"*.mjs "$sampleEarlier/"*.sha256 .
sha256sum -c earlier-sample-run-freeze.sha256
for i in 0 1;do for arm in active withheld;do
 replay node sample-earlier-run.mjs "$i" admission-withheld rich-social-holdout 480 shadow on active shadow physical active "$arm"
done;done
earlierOld="$lab/social-choice-v1/fresh"
replay node audit-sample-choice-corrected-final.mjs sample-earlier-final-results.json rich-social-holdout-sample-corrected-active-0.json rich-social-holdout-sample-corrected-withheld-0.json "$earlierOld/rich-social-holdout-social-choice-withheld-0.json" rich-social-holdout-sample-corrected-active-1.json rich-social-holdout-sample-corrected-withheld-1.json "$earlierOld/rich-social-holdout-social-choice-withheld-1.json"
replay cmp sample-earlier-final-results.json "$sampleEarlier/sample-earlier-final-results.json"

sampleExtended="$socialSampling/extended-calibration"
mkdir -p "$lab/social-sample-extended-v1/fresh"
cd "$lab/social-sample-extended-v1/fresh"
cp "$base/"*.mjs "$base/social-choice-holdout-panel.json" .
cp -aL "$base/source" source
cp "$sampleExtended/"*.mjs "$sampleExtended/"*.sha256 .
sha256sum -c extended-sample-run-freeze.sha256
node --check sample-extended-run.mjs
for arm in active withheld;do
 replay node sample-extended-run.mjs 1 admission-withheld social-choice-holdout 900 shadow on active shadow physical active "$arm"
done
replay node audit-sample-extended-final.mjs sample-extended-final-results.json social-choice-holdout-sample-corrected-active-1.json social-choice-holdout-sample-corrected-withheld-1.json "$old/social-choice-holdout-social-choice-withheld-1.json"
replay cmp sample-extended-final-results.json "$sampleExtended/sample-extended-final-results.json"

sampleMulti="$socialSampling/multi-choice"
mkdir -p "$lab/social-sample-multi-v1/fresh"
cd "$lab/social-sample-multi-v1/fresh"
cp "$lab/social-sample-holdout-v1/fresh/"*.mjs "$lab/social-sample-holdout-v1/fresh/sample-holdout-panel.json" .
cp -aL "$lab/social-sample-holdout-v1/fresh/source" source
cp "$sampleMulti/"*.mjs "$sampleMulti/"*.sha256 .
sha256sum -c multi-sample-run-freeze.sha256
sha256sum -c multi-audit-freeze.sha256
node --check sample-multi-run.mjs

cp "$sampleMulti/"{compact-sample-multi.mjs,multi-compact-freeze.sha256,multi-results.sha256} .
sha256sum -c multi-compact-freeze.sha256
for i in 0 1;do for arm in multi single withheld;do
 replay node sample-multi-run.mjs "$i" admission-withheld sample-holdout 1200 shadow on active shadow physical active "$arm"
done;done
files=(sample-holdout-sample-multi-multi-0.json sample-holdout-sample-multi-single-0.json sample-holdout-sample-multi-withheld-0.json sample-holdout-sample-multi-multi-1.json sample-holdout-sample-multi-single-1.json sample-holdout-sample-multi-withheld-1.json)
replay node audit-sample-multi.mjs multi-sample-results.json "${files[@]}"
replay node compact-sample-multi.mjs multi-sample-results.json multi-sample-compact.json
replay sha256sum -c multi-results.sha256
mkdir hardened-replay
cp ./*.mjs hardened-replay/
cp "$sampleHardened/observed-sample-inquiry.mjs" hardened-replay/
ln -s ../source hardened-replay/source
cd hardened-replay
replay node audit-sample-multi.mjs hardened-multi-results.json "../${files[0]}" "../${files[1]}" "../${files[2]}" "../${files[3]}" "../${files[4]}" "../${files[5]}"
replay cmp hardened-multi-results.json ../multi-sample-results.json

needJudgment="$integrated/need-judgment"
mkdir -p "$lab/need-judgment-panel"
cd "$lab/need-judgment-panel"
cp "$lab/rich-social-panel-v1/"{peer-cue.mjs,gradient-prior-starts.json,repeated-panel.json,body-context-panel.json,resource-gradient-panel.json,prepared-holdout-panel.json} .
cp "$integrated/rich-social-panel/rich-social-panel.json" prior-rich-social-panel.json
cp "$integrated/rich-social-holdout/rich-social-holdout-panel.json" prior-rich-holdout-panel.json
cp "$integrated/social-choice-holdout/social-choice-holdout-panel.json" prior-social-choice-panel.json
cp "$integrated/social-sampling/fresh-holdout/sample-holdout-panel.json" prior-sample-holdout-panel.json
cp "$integrated/thermal-recess/research-rock-recess.mjs" .
cp -aL "$lab/rich-social-panel-v1/source" source
cp "$needJudgment/"{select-need-judgment.mjs,need-panel-freeze.sha256} .
node select-need-judgment.mjs
sha256sum -c need-panel-freeze.sha256
cmp need-judgment-panel.json "$needJudgment/need-judgment-panel.json"
cmp need-judgment-selection.json "$needJudgment/need-judgment-selection.json"
mkdir -p "$lab/need-judgment-v1/fresh"
cd "$lab/need-judgment-v1/fresh"
cp "$lab/social-sample-multi-v1/fresh/"*.mjs .
cp -aL "$lab/social-sample-multi-v1/fresh/source" source
cp "$needJudgment/"*.mjs "$needJudgment/"*.sha256 "$needJudgment/need-judgment-panel.json" .
cp "$repo/dna/experimental/observed-sample-inquiry.mjs" .
sha256sum -c need-judgment-run-freeze.sha256
sha256sum -c need-audit-freeze.sha256
node test-need-matched-held-sample.mjs
node --check need-judgment-run.mjs
mkdir -p "$lab/need-judgment-extension-v1/fresh"
cd "$lab/need-judgment-extension-v1/fresh"
cp "$lab/need-judgment-v1/fresh/"*.mjs "$lab/social-sample-holdout-v1/fresh/sample-holdout-panel.json" .
cp -aL "$lab/need-judgment-v1/fresh/source" source
cp "$needJudgment/need-extension-freeze.sha256" .
sha256sum -c need-extension-freeze.sha256
node --check need-judgment-extension-run.mjs

mobileRich="$integrated/mobile-rich-panel"
mkdir -p "$lab/mobile-rich-panel"
cd "$lab/mobile-rich-panel"
cp "$lab/need-judgment-panel/"{peer-cue.mjs,gradient-prior-starts.json,repeated-panel.json,body-context-panel.json,resource-gradient-panel.json,prepared-holdout-panel.json,prior-rich-social-panel.json,prior-rich-holdout-panel.json,prior-social-choice-panel.json,prior-sample-holdout-panel.json} .
cp "$lab/need-judgment-panel/need-judgment-panel.json" prior-need-judgment-panel.json
cp -aL "$lab/need-judgment-panel/source" source
cp "$mobileRich/"{select-mobile-rich.mjs,mobile-rich-freeze.sha256} .
node select-mobile-rich.mjs
sha256sum -c mobile-rich-freeze.sha256
cmp mobile-rich-panel.json "$mobileRich/mobile-rich-panel.json"
cmp mobile-rich-selection.json "$mobileRich/mobile-rich-selection.json"
mkdir -p "$lab/mobile-rich-v1/fresh"
cd "$lab/mobile-rich-v1/fresh"
cp "$lab/need-judgment-v1/fresh/"*.mjs .
cp -aL "$lab/need-judgment-v1/fresh/source" source
cp "$mobileRich/"{mobile-rich-run.mjs,mobile-rich-run-freeze.sha256,mobile-rich-panel.json} .
sha256sum -c mobile-rich-run-freeze.sha256
node --check mobile-rich-run.mjs
cp "$mobileRich/repeat-inquiry/"{mobile-repeat-run.mjs,audit-mobile-repeat.mjs,mobile-repeat-freeze.sha256} .
sha256sum -c mobile-repeat-freeze.sha256
node --check mobile-repeat-run.mjs
node --check audit-mobile-repeat.mjs
deferredGoal="$integrated/deferred-goal"
for dest in "$lab/need-judgment-v1/fresh" "$lab/need-judgment-extension-v1/fresh" "$lab/mobile-rich-v1/fresh";do
 cd "$dest"
 cp "$deferredGoal/"*.mjs "$deferredGoal/deferred-goal-freeze.sha256" .
 sha256sum -c deferred-goal-freeze.sha256
 node test-deferred-own-goal.mjs
 cp "$needJudgment/compound-audit-freeze.sha256" .
 sha256sum -c compound-audit-freeze.sha256
 cp "$mobileRich/"{mobile-opportunity-audit.mjs,audit-social-lifetime.mjs,mobile-and-social-audit-freeze.sha256} .
 sha256sum -c mobile-and-social-audit-freeze.sha256
 node --check mobile-opportunity-audit.mjs
 node --check audit-social-lifetime.mjs
 cp "$mobileRich/"{mobile-admission-opportunity.mjs,audit-mobile-admission.mjs,test-mobile-admission-opportunity.mjs,mobile-visible-signal-audit.mjs,mobile-admission-freeze.sha256} .
 sha256sum -c mobile-admission-freeze.sha256
 node test-mobile-admission-opportunity.mjs
 cp "$needJudgment/body-route/"{body-route-opportunity.mjs,audit-body-route-opportunity.mjs,test-body-route-opportunity.mjs} .
 node test-body-route-opportunity.mjs
done
(cd "$needJudgment/body-route";sha256sum -c body-route-freeze.sha256)
(cd "$needJudgment/results";sha256sum -c results.sha256)
cd "$lab/need-judgment-v1/fresh"
cp "$needJudgment/results/"{compact-need-results.mjs,compact-long-life.mjs} .
for i in 0 1;do
 for arm in active withheld;do
  replay node need-judgment-run.mjs "$i" admission-withheld need-judgment 3600 shadow on active shadow physical active "$arm"
 done
 replay node audit-need-judgment.mjs "need-judgment-pair-$i.json" "need-judgment-need-judgment-active-$i.json" "need-judgment-need-judgment-withheld-$i.json"
 for arm in active withheld;do
  if [ "$i" = 1 ] && [ "$arm" = withheld ];then continue;fi
  for job in mobile-visible-signal-audit audit-mobile-admission audit-social-lifetime audit-goal-interruptions audit-compound-own-procedures audit-deferred-own-goal audit-natural-nourishment-reuse audit-body-route-opportunity;do
   replay node "$job.mjs" "$job-$arm-$i.json" "need-judgment-need-judgment-$arm-$i.json"
  done
 done
done
replay node compact-need-results.mjs need-judgment-compact.json need-judgment-pair-0.json need-judgment-pair-1.json
replay cmp need-judgment-compact.json "$needJudgment/results/need-judgment-compact.json"
cd "$lab/need-judgment-extension-v1/fresh"
for i in 0 1;do
 replay node need-judgment-extension-run.mjs "$i" admission-withheld sample-holdout 3600 shadow on active shadow physical active withheld
 for job in mobile-visible-signal-audit audit-mobile-admission audit-social-lifetime audit-goal-interruptions audit-compound-own-procedures audit-deferred-own-goal audit-natural-nourishment-reuse audit-body-route-opportunity;do
  replay node "$job.mjs" "$job-$i.json" "sample-holdout-need-judgment-withheld-$i.json"
 done
done
cd "$lab/need-judgment-v1/fresh"
replay node compact-long-life.mjs long-life-compact.json ".|active-0" ".|withheld-0" ".|active-1" "$lab/need-judgment-extension-v1/fresh|0" "$lab/need-judgment-extension-v1/fresh|1"
replay cmp long-life-compact.json "$needJudgment/results/long-life-compact.json"
for kind in retained rest;do
 mkdir -p "$lab/$kind-purpose-v1/fresh"
 cd "$lab/$kind-purpose-v1/fresh"
 cp "$lab/need-judgment-extension-v1/fresh/"*.mjs "$lab/need-judgment-extension-v1/fresh/sample-holdout-panel.json" .
 cp -aL "$lab/need-judgment-extension-v1/fresh/source" source
 cp "$needJudgment/purpose-ablation/"{"$kind-purpose-run.mjs","$kind-purpose-freeze.sha256",audit-purpose-ablation.mjs,audit-purpose-freeze.sha256} .
 sha256sum -c "$kind-purpose-freeze.sha256"
 sha256sum -c audit-purpose-freeze.sha256
 node --check "$kind-purpose-run.mjs"
 (cd "$needJudgment/purpose-ablation";sha256sum -c results.sha256)
 if [ "$kind" = retained ];then i=1;secs=960;prefix=retained-purpose;else i=0;secs=750;prefix=rest-purpose;fi
 for arm in retain forget;do
  replay node "$kind-purpose-run.mjs" "$i" admission-withheld sample-holdout "$secs" shadow on active shadow physical active withheld "$arm"
 done
 replay node audit-purpose-ablation.mjs "$lab/need-judgment-extension-v1/fresh/sample-holdout-need-judgment-withheld-$i.json" "sample-holdout-$prefix-retain-$i.json" "sample-holdout-$prefix-forget-$i.json" "$prefix-result.json"
 replay cmp "$prefix-result.json" "$needJudgment/purpose-ablation/$prefix-result.json"
done
mkdir -p "$lab/mobile-admission-causal-v1/fresh"
cd "$lab/mobile-admission-causal-v1/fresh"
cp "$lab/need-judgment-v1/fresh/"*.mjs "$lab/need-judgment-v1/fresh/need-judgment-panel.json" .
cp -aL "$lab/need-judgment-v1/fresh/source" source
cp "$mobileRich/mobile-admission-causal/"{mobile-admission-causal-run.mjs,mobile-admission-causal-freeze.sha256,audit-mobile-admission-causal.mjs,audit-mobile-causal-freeze.sha256} .
sha256sum -c mobile-admission-causal-freeze.sha256
sha256sum -c audit-mobile-causal-freeze.sha256
node --check mobile-admission-causal-run.mjs
(cd "$mobileRich/mobile-admission-causal";sha256sum -c results.sha256)
for arm in active withheld;do
 replay node mobile-admission-causal-run.mjs 0 admission-withheld need-judgment 960 shadow on active shadow physical active withheld "$arm"
done
replay node audit-mobile-admission-causal.mjs "$lab/need-judgment-v1/fresh/need-judgment-need-judgment-active-0.json" need-judgment-mobile-admission-active-0.json need-judgment-mobile-admission-withheld-0.json mobile-admission-causal-result.json
replay cmp mobile-admission-causal-result.json "$mobileRich/mobile-admission-causal/mobile-admission-causal-result.json"
cd "$lab/mobile-rich-v1/fresh"
cp "$mobileRich/repeat-inquiry/verify-mobile-repeat-prefix.mjs" .
(cd "$mobileRich/results";sha256sum -c results.sha256)
(cd "$mobileRich/repeat-inquiry";sha256sum -c results.sha256)
for i in 0 1;do
 replay node mobile-rich-run.mjs "$i" admission-withheld mobile-rich 1440 shadow on active shadow physical active withheld
 for job in mobile-opportunity-audit mobile-visible-signal-audit audit-social-lifetime audit-goal-interruptions audit-compound-own-procedures audit-deferred-own-goal audit-natural-nourishment-reuse;do
  replay node "$job.mjs" "$job-$i.json" "mobile-rich-need-judgment-withheld-$i.json"
  replay cmp "$job-$i.json" "$mobileRich/results/$job-$i.json"
 done
 replay node audit-mobile-admission.mjs "mobile-admission-$i.json" "mobile-rich-need-judgment-withheld-$i.json"
 replay cmp "mobile-admission-$i.json" "$mobileRich/results/mobile-admission-$i.json"
 replay node audit-body-route-opportunity.mjs "body-route-$i.json" "mobile-rich-need-judgment-withheld-$i.json"
 replay cmp "body-route-$i.json" "$needJudgment/body-route/body-route-$i.json"
done
for arm in multi single withheld;do
 replay node mobile-repeat-run.mjs 0 admission-withheld mobile-rich 480 shadow on active shadow physical active withheld "$arm"
done
replay node verify-mobile-repeat-prefix.mjs mobile-rich-need-judgment-withheld-0.json mobile-rich-repeat-inquiry-multi-0.json mobile-repeat-prefix.json
replay cmp mobile-repeat-prefix.json "$mobileRich/repeat-inquiry/mobile-repeat-prefix.json"
replay node audit-mobile-repeat.mjs mobile-repeat-full-results.json mobile-rich-repeat-inquiry-multi-0.json mobile-rich-repeat-inquiry-single-0.json mobile-rich-repeat-inquiry-withheld-0.json
replay node compact-sample-multi.mjs mobile-repeat-full-results.json mobile-repeat-compact.json
replay cmp mobile-repeat-compact.json "$mobileRich/repeat-inquiry/mobile-repeat-compact.json"
mkdir -p "$lab/third-mobile-panel"
cd "$lab/third-mobile-panel"
cp "$lab/mobile-rich-panel/"{peer-cue.mjs,gradient-prior-starts.json,repeated-panel.json,body-context-panel.json,resource-gradient-panel.json,prepared-holdout-panel.json,prior-rich-social-panel.json,prior-rich-holdout-panel.json,prior-social-choice-panel.json,prior-sample-holdout-panel.json,prior-need-judgment-panel.json,mobile-rich-panel.json} .
cp -aL "$lab/mobile-rich-panel/source" source
cp "$mobileRich/third-mobile/"{select-third-mobile.mjs,third-mobile-selection-freeze.sha256} .
sha256sum -c third-mobile-selection-freeze.sha256
node select-third-mobile.mjs
cmp third-mobile-panel.json "$mobileRich/third-mobile/third-mobile-panel.json"
cmp third-mobile-selection.json "$mobileRich/third-mobile/third-mobile-selection.json"
mkdir -p "$lab/third-mobile-v1/fresh"
cd "$lab/third-mobile-v1/fresh"
cp "$lab/mobile-rich-v1/fresh/"*.mjs .
cp -aL "$lab/mobile-rich-v1/fresh/source" source
cp "$mobileRich/third-mobile/"{third-mobile-run.mjs,third-mobile-run-freeze.sha256,third-mobile-panel.json} .
sha256sum -c third-mobile-run-freeze.sha256
node --check third-mobile-run.mjs
cp "$needJudgment/results/compact-long-life.mjs" "$mobileRich/third-mobile/audit-third-need-shadow.mjs" .
(cd "$mobileRich/third-mobile";sha256sum -c results.sha256)
for i in 0 1;do
 replay node third-mobile-run.mjs "$i" admission-withheld third-mobile 1440 shadow on active shadow physical active withheld
 for job in mobile-visible-signal-audit audit-mobile-admission audit-social-lifetime audit-goal-interruptions audit-compound-own-procedures audit-deferred-own-goal audit-natural-nourishment-reuse audit-body-route-opportunity;do
  replay node "$job.mjs" "$job-$i.json" "third-mobile-need-judgment-withheld-$i.json"
 done
done
replay node compact-long-life.mjs third-mobile-compact.json ".|0" ".|1"
replay cmp third-mobile-compact.json "$mobileRich/third-mobile/third-mobile-compact.json"
replay node audit-third-need-shadow.mjs third-need-shadow.json third-mobile-need-judgment-withheld-0.json third-mobile-need-judgment-withheld-1.json
replay cmp third-need-shadow.json "$mobileRich/third-mobile/third-need-shadow.json"
mkdir -p "$lab/third-social-repeat-v1/fresh"
cd "$lab/third-social-repeat-v1/fresh"
cp "$lab/third-mobile-v1/fresh/"*.mjs "$lab/third-mobile-v1/fresh/third-mobile-panel.json" .
cp -aL "$lab/third-mobile-v1/fresh/source" source
cp "$mobileRich/third-mobile/social-repeat/"{third-social-repeat-run.mjs,audit-third-social-repeat.mjs,verify-third-social-prefix.mjs,third-social-repeat-freeze.sha256} .
sha256sum -c third-social-repeat-freeze.sha256
node --check third-social-repeat-run.mjs
node --check audit-third-social-repeat.mjs
node --check verify-third-social-prefix.mjs
cp "$mobileRich/third-mobile/social-repeat/"{compact-third-social-repeat.mjs,audit-social-material-origin.mjs} .
(cd "$mobileRich/third-mobile/social-repeat";sha256sum -c results.sha256)
for arm in multi single three;do
 replay node third-social-repeat-run.mjs 1 admission-withheld third-mobile 900 shadow on active shadow physical active withheld "$arm"
done
replay node verify-third-social-prefix.mjs "$lab/third-mobile-v1/fresh/third-mobile-need-judgment-withheld-1.json" third-mobile-social-persistence-multi-1.json third-social-prefix.json
replay cmp third-social-prefix.json "$mobileRich/third-mobile/social-repeat/third-social-prefix.json"
replay node audit-third-social-repeat.mjs third-social-repeat-result.json third-mobile-social-persistence-multi-1.json third-mobile-social-persistence-single-1.json third-mobile-social-persistence-three-1.json
replay node compact-third-social-repeat.mjs third-social-repeat-result.json third-social-repeat-compact.json
replay cmp third-social-repeat-compact.json "$mobileRich/third-mobile/social-repeat/third-social-repeat-compact.json"
replay node audit-social-material-origin.mjs third-mobile-social-persistence-multi-1.json third-social-repeat-result.json third-social-origin.json
replay cmp third-social-origin.json "$mobileRich/third-mobile/social-repeat/third-social-origin.json"
diverseNeed="$needJudgment/diverse-need-holdout"
mkdir -p "$lab/diverse-need-panel"
cd "$lab/diverse-need-panel"
cp "$lab/third-mobile-panel/"{peer-cue.mjs,gradient-prior-starts.json,repeated-panel.json,body-context-panel.json,resource-gradient-panel.json,prepared-holdout-panel.json,prior-rich-social-panel.json,prior-rich-holdout-panel.json,prior-social-choice-panel.json,prior-sample-holdout-panel.json,prior-need-judgment-panel.json,mobile-rich-panel.json,third-mobile-panel.json} .
cp -aL "$lab/third-mobile-panel/source" source
cp "$diverseNeed/"{select-diverse-need.mjs,diverse-need-selection-freeze.sha256} .
sha256sum -c diverse-need-selection-freeze.sha256
node select-diverse-need.mjs
cmp diverse-need-panel.json "$diverseNeed/diverse-need-panel.json"
cmp diverse-need-selection.json "$diverseNeed/diverse-need-selection.json"
mkdir -p "$lab/diverse-need-v1/fresh"
cd "$lab/diverse-need-v1/fresh"
cp "$lab/need-judgment-v1/fresh/"*.mjs .
cp -aL "$lab/need-judgment-v1/fresh/source" source
cp "$diverseNeed/"{diverse-need-run.mjs,diverse-need-run-freeze.sha256,diverse-need-panel.json} .
sha256sum -c diverse-need-run-freeze.sha256
node --check diverse-need-run.mjs
(cd "$diverseNeed/results";sha256sum -c results.sha256)
cp "$needJudgment/results/"{compact-need-results,compact-long-life}.mjs .
for i in 0 1;do
 for arm in active withheld;do
  replay node diverse-need-run.mjs "$i" admission-withheld diverse-need 3600 shadow on active shadow physical active "$arm"
  for job in mobile-visible-signal-audit audit-mobile-admission audit-social-lifetime audit-goal-interruptions audit-compound-own-procedures audit-deferred-own-goal audit-natural-nourishment-reuse audit-body-route-opportunity;do
   replay node "$job.mjs" "$job-$arm-$i.json" "diverse-need-need-judgment-$arm-$i.json"
  done
 done
 replay node audit-need-judgment.mjs "need-judgment-pair-$i.json" "diverse-need-need-judgment-active-$i.json" "diverse-need-need-judgment-withheld-$i.json"
done
replay node compact-need-results.mjs diverse-need-compact.json need-judgment-pair-0.json need-judgment-pair-1.json
replay cmp diverse-need-compact.json "$diverseNeed/results/diverse-need-compact.json"
replay node compact-long-life.mjs diverse-life-compact.json ".|active-0" ".|withheld-0" ".|active-1" ".|withheld-1"
replay cmp diverse-life-compact.json "$diverseNeed/results/diverse-life-compact.json"
spatialFamiliarity="$integrated/spatial-familiarity"
cp "$spatialFamiliarity/"*.mjs "$spatialFamiliarity/spatial-familiarity-freeze.sha256" .
sha256sum -c spatial-familiarity-freeze.sha256
node test-visible-location-familiarity.mjs
(cd "$spatialFamiliarity";sha256sum -c results.sha256)
replay node audit-unknown-spatial-cues.mjs unknown-spatial-cues.json diverse-need-need-judgment-withheld-0.json diverse-need-need-judgment-withheld-1.json
replay cmp unknown-spatial-cues.json "$spatialFamiliarity/unknown-spatial-cues.json"
replay node audit-visible-location-familiarity.mjs visible-location-familiarity.json diverse-need-need-judgment-withheld-0.json diverse-need-need-judgment-withheld-1.json
replay cmp visible-location-familiarity.json "$spatialFamiliarity/visible-location-familiarity.json"
spatialRoute="$spatialFamiliarity/native-route-probe"
mkdir -p "$lab/spatial-route-probe-v1/fresh"
cd "$lab/spatial-route-probe-v1/fresh"
cp "$lab/diverse-need-v1/fresh/"*.mjs "$lab/diverse-need-v1/fresh/diverse-need-panel.json" .
cp -aL "$lab/diverse-need-v1/fresh/source" source
cp "$spatialRoute/"*.mjs "$spatialRoute/"*.sha256 "$spatialRoute/spatial-native-observer.patch" .
sha256sum -c spatial-route-freeze.sha256
sha256sum -c spatial-route-audit-freeze.sha256
(cd source;patch -p1 < ../spatial-native-observer.patch)
node --check source/src/discovery.js
node --check source/src/controller.js
node --check spatial-route-run.mjs
node --check audit-spatial-route-probe.mjs
(cd "$spatialRoute";sha256sum -c results.sha256)
for i in 0 1;do
 replay node spatial-route-run.mjs "$i" admission-withheld diverse-need 600 shadow on active shadow physical active withheld
 replay node verify-spatial-route-prefix.mjs "$lab/diverse-need-v1/fresh/diverse-need-need-judgment-withheld-$i.json" "diverse-need-spatial-route-withheld-$i.json" "spatial-route-prefix-$i.json"
 replay cmp "spatial-route-prefix-$i.json" "$spatialRoute/spatial-route-prefix-$i.json"
 replay node audit-spatial-route-probe.mjs "spatial-route-result-$i.json" "diverse-need-spatial-route-withheld-$i.json"
 replay cmp "spatial-route-result-$i.json" "$spatialRoute/spatial-route-result-$i.json"
done
cp "$spatialFamiliarity/"{spatial-novelty-arbitration,test-spatial-novelty-arbitration,audit-spatial-novelty-shadow}.mjs "$spatialFamiliarity/spatial-novelty-freeze.sha256" .
cp "$spatialFamiliarity/spatial-novelty-shadow.json" .
sha256sum -c spatial-novelty-freeze.sha256
node test-spatial-novelty-arbitration.mjs
replay node audit-spatial-novelty-shadow.mjs spatial-novelty-shadow-replay.json diverse-need-spatial-route-withheld-0.json diverse-need-spatial-route-withheld-1.json
replay cmp spatial-novelty-shadow-replay.json "$spatialFamiliarity/spatial-novelty-shadow.json"
noveltyCausal="$spatialFamiliarity/novelty-causal"
mkdir -p "$lab/spatial-novelty-v1/fresh"
cd "$lab/spatial-novelty-v1/fresh"
cp "$lab/spatial-route-probe-v1/fresh/"*.mjs "$lab/spatial-route-probe-v1/fresh/diverse-need-panel.json" .
cp -aL "$lab/spatial-route-probe-v1/fresh/source" source
cp "$noveltyCausal/"*.mjs "$noveltyCausal/"*.sha256 "$noveltyCausal/spatial-novelty-native.patch" .
sha256sum -c spatial-novelty-run-freeze.sha256
sha256sum -c spatial-novelty-causal-audit-freeze.sha256
(cd source;patch -p1 < ../spatial-novelty-native.patch)
node --check source/src/discovery.js
node --check spatial-novelty-run.mjs
node test-spatial-novelty-arbitration.mjs
(cd "$noveltyCausal";sha256sum -c results.sha256)
for i in 0 1;do
 for arm in active withheld;do
  replay node spatial-novelty-run.mjs "$i" admission-withheld diverse-need 600 shadow on active shadow physical active withheld "$arm"
 done
 replay node audit-spatial-novelty-causal.mjs "spatial-novelty-result-$i.json" "diverse-need-spatial-novelty-active-$i.json" "diverse-need-spatial-novelty-withheld-$i.json" "$lab/spatial-route-probe-v1/fresh/diverse-need-spatial-route-withheld-$i.json"
 replay cmp "spatial-novelty-result-$i.json" "$noveltyCausal/spatial-novelty-result-$i.json"
done
spatialRepetition="$spatialFamiliarity/repetition"
ambientAxis="$integrated/ambient-axis-transfer"
mkdir -p "$lab/spatial-repetition-v1/fresh"
cd "$lab/spatial-repetition-v1/fresh"
cp "$lab/spatial-novelty-v1/fresh/"*.mjs "$lab/spatial-novelty-v1/fresh/diverse-need-panel.json" .
cp -aL "$lab/spatial-novelty-v1/fresh/source" source
cp "$spatialRepetition/"*.mjs "$spatialRepetition/"*.sha256 "$ambientAxis/"*.mjs "$ambientAxis/"*.sha256 .
sha256sum -c spatial-repetition-freeze.sha256
sha256sum -c spatial-repetition-audit-freeze.sha256
sha256sum -c ambient-axis-transfer-freeze.sha256
sha256sum -c ambient-axis-audit-freeze.sha256
node test-own-location-inquiry-history.mjs
node test-own-ambient-axis-transfer.mjs
node --check spatial-repetition-run.mjs
node --check audit-spatial-repetition.mjs
node --check audit-ambient-axis-transfer.mjs
(cd "$spatialRepetition/original-site1";sha256sum -c results.sha256)
(cd "$ambientAxis";sha256sum -c original-site1-results.sha256)
peerSpatialOriginal="$integrated/peer-spatial-interest"
cp "$peerSpatialOriginal/"{peer-visible-location-visit.mjs,audit-peer-visible-location-visit.mjs} .
(cd "$peerSpatialOriginal";sha256sum -c original-site1-results.sha256)
for arm in multi single withheld;do
 replay node spatial-repetition-run.mjs 1 admission-withheld diverse-need 3600 shadow on active shadow physical active withheld "$arm"
 replay node audit-ambient-axis-transfer.mjs "ambient-axis-1-$arm.json" "diverse-need-spatial-repetition-$arm-1.json"
 replay cmp "ambient-axis-1-$arm.json" "$ambientAxis/ambient-axis-1-$arm.json"
 replay node audit-peer-visible-location-visit.mjs "peer-spatial-1-$arm.json" "diverse-need-spatial-repetition-$arm-1.json"
 replay cmp "peer-spatial-1-$arm.json" "$peerSpatialOriginal/peer-spatial-1-$arm.json"
done
replay node --max-old-space-size=6144 audit-spatial-repetition.mjs spatial-repetition-result-1.json diverse-need-spatial-repetition-multi-1.json diverse-need-spatial-repetition-single-1.json diverse-need-spatial-repetition-withheld-1.json "$noveltyCausal/spatial-novelty-result-1.json"
replay cmp spatial-repetition-result-1.json "$spatialRepetition/original-site1/spatial-repetition-result-1.json"
replay node spatial-repetition-run.mjs 0 admission-withheld diverse-need 3600 shadow on active shadow physical active withheld withheld
cp "$spatialRepetition/original-site1/audit-repetition-opportunity-diagnostic.mjs" .
cp "$ambientAxis/audit-ambient-axis-opportunity.mjs" .
(cd "$spatialRepetition/original-site1";sha256sum -c opportunity-freeze.sha256)
(cd "$ambientAxis";sha256sum -c opportunity-freeze.sha256)
replay node audit-repetition-opportunity-diagnostic.mjs repetition-opportunity-1.json diverse-need-spatial-repetition-multi-1.json diverse-need-spatial-repetition-single-1.json diverse-need-spatial-repetition-withheld-1.json
replay cmp repetition-opportunity-1.json "$spatialRepetition/original-site1/repetition-opportunity-1.json"
replay node audit-ambient-axis-opportunity.mjs ambient-axis-opportunity-1.json diverse-need-spatial-repetition-multi-1.json diverse-need-spatial-repetition-single-1.json diverse-need-spatial-repetition-withheld-1.json
replay cmp ambient-axis-opportunity-1.json "$ambientAxis/ambient-axis-opportunity-1.json"
contextRevisit="$integrated/contextual-revisit"
cp "$contextRevisit/"*.mjs "$contextRevisit/contextual-revisit-freeze.sha256" .
sha256sum -c contextual-revisit-freeze.sha256
(cd "$contextRevisit";sha256sum -c contextual-revisit-audit-freeze.sha256)
node test-own-context-revisit-inquiry.mjs
replay node audit-context-revisit-opportunity.mjs contextual-revisit-1.json diverse-need-spatial-repetition-multi-1.json diverse-need-spatial-repetition-single-1.json diverse-need-spatial-repetition-withheld-1.json
replay cmp contextual-revisit-1.json "$contextRevisit/contextual-revisit-1.json"
cmp visible-location-familiarity.mjs "$repo/dna/experimental/visible-location-familiarity.mjs"
cmp spatial-novelty-arbitration.mjs "$repo/dna/experimental/spatial-novelty-arbitration.mjs"
recoveryProtection="$spatialRepetition/recovery-protection"
mkdir -p "$lab/spatial-repetition-recovery-v2/fresh"
cd "$lab/spatial-repetition-recovery-v2/fresh"
cp "$lab/spatial-repetition-v1/fresh/"*.mjs "$lab/spatial-repetition-v1/fresh/diverse-need-panel.json" .
cp -aL "$lab/spatial-repetition-v1/fresh/source" source
cp "$recoveryProtection/"*.mjs "$recoveryProtection/"*.sha256 "$recoveryProtection/spatial-recovery-protection.patch" .
sha256sum -c spatial-repetition-v2-freeze.sha256
sha256sum -c spatial-repetition-v2-audit-freeze.sha256
(cd "$recoveryProtection";sha256sum -c original-failure-logs.sha256)
(cd source;patch -p1 < ../spatial-recovery-protection.patch)
node --check source/src/movement-recovery.js
node --check source/src/discovery.js
node --check spatial-repetition-v2-run.mjs
cp "$recoveryProtection/recovery-observer-protection.test.mjs" "$recoveryProtection/recovery-observer-test-freeze.sha256" .
sha256sum -c recovery-observer-test-freeze.sha256
cp "$recoveryProtection/verify-recovery-guard-withheld-parity.mjs" "$recoveryProtection/recovery-withheld-parity-freeze.sha256" .
sha256sum -c recovery-withheld-parity-freeze.sha256
node --check verify-recovery-guard-withheld-parity.mjs
mkdir -p source/tests
cp recovery-observer-protection.test.mjs source/tests/
(cd source;node --test tests/recovery-observer-protection.test.mjs)
(cd "$recoveryProtection";sha256sum -c results.sha256)
(cd "$ambientAxis";sha256sum -c recovery-v2-results.sha256)
(cd "$peerSpatialOriginal";sha256sum -c recovery-v2-results.sha256)
(cd "$contextRevisit";sha256sum -c recovery-v2-results.sha256)
for arm in multi single withheld;do
 replay node spatial-repetition-v2-run.mjs 0 admission-withheld diverse-need 3600 shadow on active shadow physical active withheld "$arm"
 replay node audit-ambient-axis-transfer.mjs "ambient-axis-v2-0-$arm.json" "diverse-need-spatial-repetition-v2-$arm-0.json"
 replay cmp "ambient-axis-v2-0-$arm.json" "$ambientAxis/ambient-axis-v2-0-$arm.json"
 replay node audit-peer-visible-location-visit.mjs "peer-spatial-v2-0-$arm.json" "diverse-need-spatial-repetition-v2-$arm-0.json"
 replay cmp "peer-spatial-v2-0-$arm.json" "$peerSpatialOriginal/peer-spatial-v2-0-$arm.json"
done
replay node --max-old-space-size=6144 audit-spatial-repetition.mjs spatial-repetition-v2-result-0.json diverse-need-spatial-repetition-v2-multi-0.json diverse-need-spatial-repetition-v2-single-0.json diverse-need-spatial-repetition-v2-withheld-0.json "$noveltyCausal/spatial-novelty-result-0.json"
replay cmp spatial-repetition-v2-result-0.json "$recoveryProtection/spatial-repetition-v2-result-0.json"
replay node --max-old-space-size=6144 verify-recovery-guard-withheld-parity.mjs recovery-withheld-parity.json "$lab/spatial-repetition-v1/fresh/diverse-need-spatial-repetition-withheld-0.json" diverse-need-spatial-repetition-v2-withheld-0.json
replay cmp recovery-withheld-parity.json "$recoveryProtection/recovery-withheld-parity.json"
replay node --max-old-space-size=6144 audit-repetition-opportunity-diagnostic.mjs repetition-opportunity-v2-0.json diverse-need-spatial-repetition-v2-multi-0.json diverse-need-spatial-repetition-v2-single-0.json diverse-need-spatial-repetition-v2-withheld-0.json
replay bash -c 'gzip -dc "$1" | cmp - "$2"' _ "$recoveryProtection/repetition-opportunity-v2-0.json.gz" repetition-opportunity-v2-0.json
replay node --max-old-space-size=6144 audit-ambient-axis-opportunity.mjs ambient-axis-opportunity-v2-0.json diverse-need-spatial-repetition-v2-multi-0.json diverse-need-spatial-repetition-v2-single-0.json diverse-need-spatial-repetition-v2-withheld-0.json
replay bash -c 'gzip -dc "$1" | cmp - "$2"' _ "$ambientAxis/ambient-axis-opportunity-v2-0.json.gz" ambient-axis-opportunity-v2-0.json
replay node --max-old-space-size=6144 audit-context-revisit-opportunity.mjs contextual-revisit-v2-0.json diverse-need-spatial-repetition-v2-multi-0.json diverse-need-spatial-repetition-v2-single-0.json diverse-need-spatial-repetition-v2-withheld-0.json
replay bash -c 'gzip -dc "$1" | cmp - "$2"' _ "$contextRevisit/contextual-revisit-v2-0.json.gz" contextual-revisit-v2-0.json
contextRoute="$contextRevisit/native-route"
mkdir -p "$lab/context-route-v1/fresh"
cd "$lab/context-route-v1/fresh"
cp "$lab/spatial-repetition-recovery-v2/fresh/"*.mjs "$lab/spatial-repetition-recovery-v2/fresh/diverse-need-panel.json" .
cp -aL "$lab/spatial-repetition-recovery-v2/fresh/source" source
cp "$contextRoute/"*.mjs "$contextRoute/"*.sha256 "$contextRoute/context-route-native.patch" .
cp "$contextRevisit/"{own-context-revisit-inquiry.mjs,test-own-context-revisit-inquiry.mjs} .
sha256sum -c context-route-run-freeze.sha256
sha256sum -c context-route-arbitration-freeze.sha256
sha256sum -c context-route-audit-freeze.sha256
sha256sum -c context-route-native-freeze.sha256
(cd source;patch -p1 < ../context-route-native.patch)
node --check source/src/discovery.js
node --check source/src/controller.js
node --check context-route-run.mjs
node test-context-revisit-arbitration.mjs
node test-own-context-revisit-inquiry.mjs
contextScopeCorrection="$contextRoute/scope-correction"
(cd "$contextScopeCorrection";sha256sum -c scope-correction-freeze.sha256)
for arm in active withheld;do
 replay node context-route-run.mjs 0 admission-withheld diverse-need 1800 shadow on active shadow physical active withheld multi "$arm"
done
replay node --max-old-space-size=6144 audit-context-route-causal.mjs invalid-v1-control-parity.json diverse-need-context-revisit-active-0.json diverse-need-context-revisit-withheld-0.json "$spatialFamiliarity/repetition/recovery-protection/spatial-repetition-v2-result-0.json"
replay cmp invalid-v1-control-parity.json "$contextScopeCorrection/invalid-v1-control-parity.json"
mkdir -p "$lab/context-route-v2/fresh"
cd "$lab/context-route-v2/fresh"
cp "$lab/context-route-v1/fresh/"*.mjs "$lab/context-route-v1/fresh/diverse-need-panel.json" .
cp -aL "$lab/context-route-v1/fresh/source" source
cp "$contextScopeCorrection/"{context-route-v2-run.mjs,audit-context-route-v2.mjs} .
node --check context-route-v2-run.mjs
node --check audit-context-route-v2.mjs
(cd "$contextScopeCorrection";sha256sum -c results.sha256)
for arm in active withheld;do
 replay node context-route-v2-run.mjs 0 admission-withheld diverse-need 1500 shadow on active shadow physical active withheld multi "$arm"
done
replay node --max-old-space-size=6144 audit-context-route-v2.mjs context-route-v2-result.json diverse-need-context-revisit-v2-active-0.json diverse-need-context-revisit-v2-withheld-0.json "$spatialFamiliarity/repetition/recovery-protection/spatial-repetition-v2-result-0.json" "$lab/context-route-v1/fresh/diverse-need-context-revisit-withheld-0.json"
replay cmp context-route-v2-result.json "$contextScopeCorrection/context-route-v2-result.json"
genericSpatial="$spatialFamiliarity/generic-visual-holdout"
mkdir -p "$lab/generic-spatial-panel"
cd "$lab/generic-spatial-panel"
cp "$lab/diverse-need-panel/"*.json "$lab/diverse-need-panel/peer-cue.mjs" .
cp -aL "$lab/diverse-need-panel/source" source
cp "$genericSpatial/"{select-generic-spatial.mjs,generic-spatial-selection-freeze.sha256} .
sha256sum -c generic-spatial-selection-freeze.sha256
node select-generic-spatial.mjs
cmp generic-spatial-panel.json "$genericSpatial/generic-spatial-panel.json"
cmp generic-spatial-selection.json "$genericSpatial/generic-spatial-selection.json"
contextHoldout="$contextRevisit/fresh-holdout"
mkdir -p "$lab/context-holdout-panel"
cd "$lab/context-holdout-panel"
cp "$lab/generic-spatial-panel/"*.json "$lab/generic-spatial-panel/peer-cue.mjs" .
cp -aL "$lab/generic-spatial-panel/source" source
cp "$lab/spatial-repetition-recovery-v2/fresh/source/src/research-rock-recess.mjs" source/src/
cp "$contextHoldout/"{select-context-holdout.mjs,context-holdout-selection-freeze.sha256} .
sha256sum -c context-holdout-selection-freeze.sha256
node select-context-holdout.mjs
cmp context-holdout-panel.json "$contextHoldout/context-holdout-panel.json"
cmp context-holdout-selection.json "$contextHoldout/context-holdout-selection.json"
mkdir -p "$lab/context-fresh-holdout-v1/fresh"
cd "$lab/context-fresh-holdout-v1/fresh"
cp "$lab/context-route-v1/fresh/"*.mjs "$lab/context-holdout-panel/context-holdout-panel.json" .
cp -aL "$lab/context-route-v1/fresh/source" source
cp "$contextHoldout/"{context-holdout-run.mjs,audit-context-holdout.mjs,context-holdout-run-freeze.sha256} .
sha256sum -c context-holdout-run-freeze.sha256
node --check context-holdout-run.mjs
node --check audit-context-holdout.mjs
cp "$contextHoldout/"{context-holdout-v2-run.mjs,scope-corrected-run-freeze.sha256} .
sha256sum -c scope-corrected-run-freeze.sha256
node --check context-holdout-v2-run.mjs
cp "$contextHoldout/audit-context-holdout-v2-control.mjs" .
(cd "$contextHoldout";sha256sum -c scope-corrected-analysis-freeze.sha256)
node --check audit-context-holdout-v2-control.mjs
replay node context-holdout-run.mjs 0 admission-withheld context-holdout 1800 shadow on active shadow physical active withheld multi withheld
replay node audit-context-revisit-opportunity.mjs context-holdout-shadow-control.json context-holdout-context-revisit-withheld-0.json
replay bash -c 'gzip -dc "$1" | cmp - "$2"' _ "$contextHoldout/context-holdout-shadow-control.json.gz" context-holdout-shadow-control.json
(cd "$contextHoldout";sha256sum -c invalid-v1-control-parity.sha256)
replay node context-holdout-run.mjs 0 admission-withheld context-holdout 1800 shadow on active shadow physical active withheld multi active
replay node --max-old-space-size=6144 audit-context-holdout.mjs invalid-v1-control-parity.json context-holdout-context-revisit-active-0.json context-holdout-context-revisit-withheld-0.json
replay cmp invalid-v1-control-parity.json "$contextHoldout/invalid-v1-control-parity.json"
(cd "$contextHoldout";sha256sum -c scope-corrected-results.sha256)
replay node context-holdout-v2-run.mjs 0 admission-withheld context-holdout 1800 shadow on active shadow physical active withheld multi active
replay node --max-old-space-size=4096 audit-context-holdout-v2-control.mjs context-holdout-v2-result.json context-holdout-context-revisit-v2-active-0.json context-holdout-context-revisit-withheld-0.json
replay cmp context-holdout-v2-result.json "$contextHoldout/context-holdout-v2-result.json"
mkdir -p "$lab/generic-spatial-v1/fresh"
cd "$lab/generic-spatial-v1/fresh"
cp "$lab/spatial-novelty-v1/fresh/"*.mjs "$lab/generic-spatial-panel/generic-spatial-panel.json" .
cp -aL "$lab/spatial-novelty-v1/fresh/source" source
cp "$genericSpatial/"{generic-spatial-run.mjs,generic-spatial-run-freeze.sha256,audit-generic-spatial.mjs,generic-spatial-audit-freeze.sha256} .
sha256sum -c generic-spatial-run-freeze.sha256
sha256sum -c generic-spatial-audit-freeze.sha256
node --check generic-spatial-run.mjs
node --check audit-generic-spatial.mjs
peerSpatial="$integrated/peer-spatial-interest"
cp "$peerSpatial/"*.mjs "$peerSpatial/"*.sha256 .
sha256sum -c peer-location-freeze.sha256
sha256sum -c peer-location-audit-freeze.sha256
node test-peer-visible-location-visit.mjs
node --check audit-peer-visible-location-visit.mjs
locationMemory="$integrated/location-memory-consolidation"
cp "$locationMemory/"*.mjs "$locationMemory/"*.sha256 .
sha256sum -c location-memory-freeze.sha256
sha256sum -c location-memory-audit-freeze.sha256
node test-consolidated-location-familiarity.mjs > synthetic-location-stress.json
cmp synthetic-location-stress.json "$locationMemory/synthetic-stress-result.json"
node test-location-archive-capacity.mjs > archive-capacity-replay.json
cmp archive-capacity-replay.json "$locationMemory/archive-capacity-result.json"
node --check audit-consolidated-location-familiarity.mjs
cmp visible-location-familiarity.mjs "$repo/dna/experimental/visible-location-familiarity.mjs"
(cd "$genericSpatial";sha256sum -c results.sha256)
(cd "$peerSpatial";sha256sum -c generic-results.sha256)
(cd "$locationMemory";sha256sum -c generic-results.sha256)
for i in 0 1;do
 for arm in active withheld;do
  replay node generic-spatial-run.mjs "$i" admission-withheld generic-spatial 900 shadow on active shadow physical active withheld "$arm"
  replay node audit-peer-visible-location-visit.mjs "peer-generic-$i-$arm.json" "generic-spatial-generic-novelty-$arm-$i.json"
  replay cmp "peer-generic-$i-$arm.json" "$peerSpatial/peer-generic-$i-$arm.json"
  replay node audit-consolidated-location-familiarity.mjs "location-memory-$i-$arm.json" "generic-spatial-generic-novelty-$arm-$i.json"
  replay cmp "location-memory-$i-$arm.json" "$locationMemory/location-memory-$i-$arm.json"
 done
 replay node audit-generic-spatial.mjs "generic-spatial-result-$i.json" "generic-spatial-generic-novelty-active-$i.json" "generic-spatial-generic-novelty-withheld-$i.json"
 replay cmp "generic-spatial-result-$i.json" "$genericSpatial/generic-spatial-result-$i.json"
done
peerInquiry="$peerSpatial/inquiry-shadow"
cp "$peerInquiry/"*.mjs "$peerInquiry/"*.sha256 .
sha256sum -c peer-inquiry-freeze.sha256
(cd "$peerInquiry";sha256sum -c shadow-result-freeze.sha256)
node test-peer-location-inquiry.mjs
replay node audit-peer-location-inquiry-shadow.mjs peer-location-inquiry-shadow-replay.json generic-spatial-generic-novelty-active-0.json peer-generic-0-active.json generic-spatial-generic-novelty-withheld-0.json peer-generic-0-withheld.json generic-spatial-generic-novelty-active-1.json peer-generic-1-active.json generic-spatial-generic-novelty-withheld-1.json peer-generic-1-withheld.json
replay cmp peer-location-inquiry-shadow-replay.json "$peerInquiry/peer-location-inquiry-shadow.json"
broadRepetition="$spatialFamiliarity/broad-repetition"
mkdir -p "$lab/broad-repetition-v1/fresh"
cd "$lab/broad-repetition-v1/fresh"
cp "$lab/spatial-repetition-recovery-v2/fresh/"*.mjs "$lab/generic-spatial-panel/generic-spatial-panel.json" .
cp -aL "$lab/spatial-repetition-recovery-v2/fresh/source" source
cp "$broadRepetition/"*.mjs "$broadRepetition/"*.sha256 .
sha256sum -c broad-repetition-freeze.sha256
sha256sum -c broad-repetition-audit-freeze.sha256
node --check broad-repetition-run.mjs
node --check audit-broad-repetition.mjs
cp "$locationMemory/"{audit-consolidated-location-familiarity,consolidated-location-familiarity}.mjs .
cp "$peerInquiry/"{audit-peer-location-inquiry-shadow,peer-location-inquiry}.mjs .
cp "$repo/dna/experimental/own-location-inquiry-history.mjs" .
sha256sum -c broad-diagnostic-freeze.sha256
(cd "$broadRepetition";sha256sum -c results.sha256)
for i in 0 1;do
 for arm in multi single withheld;do
  replay node broad-repetition-run.mjs "$i" admission-withheld generic-spatial 1800 shadow on active shadow physical active withheld "$arm"
  raw="generic-spatial-broad-repetition-$arm-$i.json"
  replay node audit-peer-visible-location-visit.mjs "peer-broad-$i-$arm.json" "$raw"
  replay cmp "peer-broad-$i-$arm.json" "$broadRepetition/peer-broad-$i-$arm.json"
  replay node audit-consolidated-location-familiarity.mjs "memory-broad-$i-$arm.json" "$raw"
  replay cmp "memory-broad-$i-$arm.json" "$broadRepetition/memory-broad-$i-$arm.json"
  replay node audit-natural-nourishment-reuse.mjs "nourishment-broad-$i-$arm.json" "$raw"
  replay cmp "nourishment-broad-$i-$arm.json" "$broadRepetition/nourishment-broad-$i-$arm.json"
 done
 replay node --max-old-space-size=6144 audit-broad-repetition.mjs "broad-repetition-result-$i.json" "generic-spatial-broad-repetition-multi-$i.json" "generic-spatial-broad-repetition-single-$i.json" "generic-spatial-broad-repetition-withheld-$i.json" "$genericSpatial/generic-spatial-result-$i.json"
 replay cmp "broad-repetition-result-$i.json" "$broadRepetition/broad-repetition-result-$i.json"
 replay node --max-old-space-size=4096 audit-broad-life-tradeoffs.mjs "broad-life-tradeoffs-$i.json" "generic-spatial-broad-repetition-multi-$i.json" "generic-spatial-broad-repetition-single-$i.json" "generic-spatial-broad-repetition-withheld-$i.json"
 replay cmp "broad-life-tradeoffs-$i.json" "$broadRepetition/broad-life-tradeoffs-$i.json"
 replay node --max-old-space-size=4096 audit-peer-location-inquiry-shadow.mjs "peer-inquiry-broad-$i.json" "generic-spatial-broad-repetition-multi-$i.json" "peer-broad-$i-multi.json" "generic-spatial-broad-repetition-single-$i.json" "peer-broad-$i-single.json" "generic-spatial-broad-repetition-withheld-$i.json" "peer-broad-$i-withheld.json"
 replay cmp "peer-inquiry-broad-$i.json" "$broadRepetition/peer-inquiry-broad-$i.json"
 replay node audit-broad-opportunity-bottleneck.mjs "broad-opportunity-$i.json" "generic-spatial-broad-repetition-multi-$i.json"
 replay cmp "broad-opportunity-$i.json" "$broadRepetition/broad-opportunity-$i.json"
 replay node audit-ordinary-opportunity-learning.mjs "ordinary-learning-$i.json" "generic-spatial-broad-repetition-multi-$i.json"
 replay cmp "ordinary-learning-$i.json" "$broadRepetition/ordinary-learning-$i.json"
done
admissionCombination="$broadRepetition/admission-combination"
mkdir -p "$lab/admission-combination-v1/fresh"
cd "$lab/admission-combination-v1/fresh"
cp "$lab/broad-repetition-v1/fresh/"*.mjs "$lab/broad-repetition-v1/fresh/generic-spatial-panel.json" .
cp -aL "$lab/broad-repetition-v1/fresh/source" source
cp "$admissionCombination/"*.mjs "$admissionCombination/admission-combination-freeze.sha256" .
sha256sum -c admission-combination-freeze.sha256
node --check admission-combination-run.mjs
node --check audit-admission-combination.mjs
(cd "$admissionCombination";sha256sum -c results.sha256)
for i in 0 1;do
 replay node admission-combination-run.mjs "$i" admission-active generic-spatial 720 shadow on active shadow physical active withheld multi
 replay node --max-old-space-size=4096 audit-admission-combination.mjs "admission-combination-result-$i.json" "generic-spatial-admission-combination-multi-$i.json" "$lab/broad-repetition-v1/fresh/generic-spatial-broad-repetition-multi-$i.json"
 replay cmp "admission-combination-result-$i.json" "$admissionCombination/admission-combination-result-$i.json"
 replay node audit-admission-body-followthrough.mjs "admission-body-followthrough-$i.json" "generic-spatial-admission-combination-multi-$i.json" "admission-combination-result-$i.json" "$lab/broad-repetition-v1/fresh/generic-spatial-broad-repetition-multi-$i.json"
 replay cmp "admission-body-followthrough-$i.json" "$admissionCombination/admission-body-followthrough-$i.json"
done
replay node --max-old-space-size=4096 audit-joint-admission-effect.mjs joint-admission-effect.json generic-spatial-admission-combination-multi-0.json generic-spatial-admission-combination-multi-1.json "$lab/broad-repetition-v1/fresh/generic-spatial-broad-repetition-multi-0.json" "$lab/broad-repetition-v1/fresh/generic-spatial-broad-repetition-multi-1.json"
replay cmp joint-admission-effect.json "$admissionCombination/joint-admission-effect.json"
jointEffects="$admissionCombination/joint-effects"
mkdir -p "$lab/joint-admission-v1/fresh"
cd "$lab/joint-admission-v1/fresh"
cp "$lab/admission-combination-v1/fresh/"*.mjs "$lab/admission-combination-v1/fresh/generic-spatial-panel.json" .
cp -aL "$lab/admission-combination-v1/fresh/source" source
cp "$jointEffects/"*.mjs "$jointEffects/joint-effects-freeze.sha256" .
sha256sum -c joint-effects-freeze.sha256
node test-joint-admission-effect.mjs
node --check joint-admission-run.mjs
node --check audit-joint-admission.mjs
(cd "$jointEffects";sha256sum -c results.sha256)
node --check audit-joint-visible-output.mjs
node --check audit-joint-nochange.mjs
replay node joint-admission-run.mjs 0 admission-active generic-spatial 360 shadow on active shadow physical active withheld multi
replay node --max-old-space-size=4096 audit-joint-admission.mjs joint-admission-result.json generic-spatial-joint-admission-multi-0.json "$lab/admission-combination-v1/fresh/generic-spatial-admission-combination-multi-0.json" "$lab/broad-repetition-v1/fresh/generic-spatial-broad-repetition-multi-0.json"
replay cmp joint-admission-result.json "$jointEffects/joint-admission-result.json"
replay node audit-joint-visible-output.mjs joint-visible-output.json generic-spatial-joint-admission-multi-0.json joint-admission-result.json
replay cmp joint-visible-output.json "$jointEffects/joint-visible-output.json"
replay node joint-admission-run.mjs 1 admission-active generic-spatial 360 shadow on active shadow physical active withheld multi
replay node audit-joint-nochange.mjs joint-nochange-result.json generic-spatial-joint-admission-multi-1.json "$lab/admission-combination-v1/fresh/generic-spatial-admission-combination-multi-1.json"
replay cmp joint-nochange-result.json "$jointEffects/joint-nochange-result.json"
freshJoint="$jointEffects/fresh-panel"
mkdir -p "$lab/joint-fresh-panel"
cd "$lab/joint-fresh-panel"
cp "$lab/context-holdout-panel/"*.json "$lab/context-holdout-panel/peer-cue.mjs" .
cp -aL "$lab/context-holdout-panel/source" source
cp "$freshJoint/"{select-joint-fresh.mjs,joint-fresh-run.mjs,audit-joint-fresh.mjs,joint-fresh-panel.json,joint-fresh-selection.json,fresh-joint-freeze.sha256} .
sha256sum -c fresh-joint-freeze.sha256
node select-joint-fresh.mjs
cmp joint-fresh-panel.json "$freshJoint/joint-fresh-panel.json"
cmp joint-fresh-selection.json "$freshJoint/joint-fresh-selection.json"
mkdir -p "$lab/joint-fresh-v1/fresh"
cd "$lab/joint-fresh-v1/fresh"
cp "$lab/joint-admission-v1/fresh/"*.mjs "$lab/joint-fresh-panel/joint-fresh-panel.json" .
cp -aL "$lab/joint-admission-v1/fresh/source" source
cp "$freshJoint/"{joint-fresh-run.mjs,audit-joint-fresh.mjs} .
node --check joint-fresh-run.mjs
node --check audit-joint-fresh.mjs
custodyConsequence="$jointEffects/custody-consequence"
portableJoint="$jointEffects/portable-joint"
peerHeldAppearance="$jointEffects/peer-held-appearance"
freshFollowthrough="$freshJoint/followthrough"
for pkg in "$custodyConsequence" "$portableJoint" "$peerHeldAppearance" "$freshFollowthrough";do
 (cd "$pkg";sha256sum -c *freeze.sha256)
 for stage in "$lab/joint-fresh-v1/fresh" "$lab/joint-admission-v1/fresh";do cp "$pkg/"*.mjs "$stage/";done
done
node test-own-evidence-dominance.mjs
node test-joint-portable-parity.mjs
node test-peer-new-held-appearance.mjs
node --check native-own-custody-consequence.mjs
node --check audit-custody-consequence.mjs
node --check audit-joint-fresh-followthrough.mjs
contextConditioned="$custodyConsequence/context-conditioned"
jointRepeat="$jointEffects/joint-repetition"
for pkg in "$contextConditioned" "$jointRepeat";do
 (cd "$pkg";sha256sum -c *freeze.sha256)
 for stage in "$lab/joint-fresh-v1/fresh" "$lab/joint-admission-v1/fresh";do cp "$pkg/"*.mjs "$stage/";done
done
node test-own-context-conditioned-predictor.mjs
compareArchive(){ if [ -f "$2.gz" ];then replay bash -c 'gzip -dc "$1" | cmp - "$2"' _ "$2.gz" "$1";else replay cmp "$1" "$2";fi; }
(cd "$freshJoint";sha256sum -c results.sha256)
for i in 0 1;do
 for arm in active withheld;do
  replay node joint-fresh-run.mjs "$i" admission-active joint-fresh 1200 shadow on active shadow physical active withheld multi "$arm"
  replay node audit-natural-nourishment-reuse.mjs "joint-fresh-nourishment-$i-$arm.json" "joint-fresh-joint-fresh-$arm-$i.json"
  compareArchive "joint-fresh-nourishment-$i-$arm.json" "$freshJoint/joint-fresh-nourishment-$i-$arm.json"
 done
 af="joint-fresh-joint-fresh-active-$i.json";wf="joint-fresh-joint-fresh-withheld-$i.json"
 replay node --max-old-space-size=4096 audit-joint-fresh.mjs "joint-fresh-result-$i.json" "$af" "$wf"
 compareArchive "joint-fresh-result-$i.json" "$freshJoint/joint-fresh-result-$i.json"
 replay node audit-joint-fresh-followthrough.mjs "joint-fresh-followthrough-$i.json" "joint-fresh-result-$i.json" "$af" "$wf"
 compareArchive "joint-fresh-followthrough-$i.json" "$freshJoint/joint-fresh-followthrough-$i.json"
 replay node audit-portable-joint-parity.mjs "portable-joint-fresh-$i.json" "$af" "$wf"
 compareArchive "portable-joint-fresh-$i.json" "$freshJoint/portable-joint-fresh-$i.json"
 replay node audit-custody-consequence.mjs "custody-consequence-fresh-$i.json" "$af" "$wf"
 compareArchive "custody-consequence-fresh-$i.json" "$freshJoint/custody-consequence-fresh-$i.json"
 replay node audit-peer-new-held-appearance.mjs "peer-held-appearance-fresh-$i.json" "$af" "$wf"
 compareArchive "peer-held-appearance-fresh-$i.json" "$freshJoint/peer-held-appearance-fresh-$i.json"
 replay node audit-peer-held-attention.mjs "peer-held-attention-fresh-$i.json" "peer-held-appearance-fresh-$i.json" "$af" "$wf"
 compareArchive "peer-held-attention-fresh-$i.json" "$freshJoint/peer-held-attention-fresh-$i.json"
 replay node audit-context-conditioned-custody.mjs "context-conditioned-fresh-$i.json" "$af" "$wf"
 compareArchive "context-conditioned-fresh-$i.json" "$freshJoint/context-conditioned-fresh-$i.json"
 replay node audit-joint-effect-retention.mjs "joint-effect-retention-fresh-$i.json" "$af" "$wf"
 compareArchive "joint-effect-retention-fresh-$i.json" "$freshJoint/joint-effect-retention-fresh-$i.json"
done
mkdir -p "$lab/joint-repeat-v1/fresh"
cd "$lab/joint-repeat-v1/fresh"
cp "$lab/joint-fresh-v1/fresh/"*.mjs "$lab/joint-fresh-v1/fresh/joint-fresh-panel.json" .
cp -aL "$lab/joint-fresh-v1/fresh/source" source
cp "$jointRepeat/"*.mjs .
node --check joint-repeat-run.mjs
node --check audit-joint-repeat.mjs
(cd "$jointRepeat";sha256sum -c results.sha256)
for i in 0 1;do
 for arm in multi single;do replay node joint-repeat-run.mjs "$i" admission-active joint-fresh 1800 shadow on active shadow physical active withheld multi "$arm";done
 m="joint-fresh-joint-repeat-multi-$i.json";ss="joint-fresh-joint-repeat-single-$i.json"
 replay node --max-old-space-size=5120 audit-joint-repeat.mjs "joint-repeat-result-$i.json" "$m" "$ss" "$lab/joint-fresh-v1/fresh/joint-fresh-joint-fresh-active-$i.json"
 compareArchive "joint-repeat-result-$i.json" "$jointRepeat/joint-repeat-result-$i.json"
 replay node --max-old-space-size=4096 audit-joint-repeat-followthrough.mjs "joint-repeat-followthrough-$i.json" "joint-repeat-result-$i.json" "$m" "$ss"
 compareArchive "joint-repeat-followthrough-$i.json" "$jointRepeat/joint-repeat-followthrough-$i.json"
 replay node audit-portable-joint-parity.mjs "portable-joint-repeat-$i.json" "$m" "$ss"
 compareArchive "portable-joint-repeat-$i.json" "$jointRepeat/portable-joint-repeat-$i.json"
 replay node audit-joint-effect-retention.mjs "joint-effect-retention-repeat-$i.json" "$m" "$ss"
 compareArchive "joint-effect-retention-repeat-$i.json" "$jointRepeat/joint-effect-retention-repeat-$i.json"
 replay node --max-old-space-size=4096 audit-custody-consequence.mjs "custody-consequence-repeat-$i.json" "$m" "$ss"
 compareArchive "custody-consequence-repeat-$i.json" "$jointRepeat/custody-consequence-repeat-$i.json"
 replay node --max-old-space-size=4096 audit-context-conditioned-custody.mjs "context-conditioned-repeat-$i.json" "$m" "$ss"
 compareArchive "context-conditioned-repeat-$i.json" "$jointRepeat/context-conditioned-repeat-$i.json"
done
peerHeldAttention="$peerHeldAppearance/attention-causal"
mkdir -p "$lab/peer-held-attention-v1/fresh"
cd "$lab/peer-held-attention-v1/fresh"
cp "$lab/joint-fresh-v1/fresh/"*.mjs "$lab/joint-fresh-v1/fresh/joint-fresh-panel.json" .
cp -aL "$lab/joint-fresh-v1/fresh/source" source
cp "$peerHeldAttention/"*.mjs .
(cd "$peerHeldAttention";sha256sum -c peer-held-attention-causal-freeze.sha256)
node test-peer-held-appearance-inquiry.mjs
node --check peer-held-attention-run.mjs
node --check audit-peer-held-attention-causal.mjs
mkdir -p "$lab/peer-held-attention-v2/fresh"
cd "$lab/peer-held-attention-v2/fresh"
cp "$lab/peer-held-attention-v1/fresh/"*.mjs "$lab/peer-held-attention-v1/fresh/joint-fresh-panel.json" .
cp -aL "$lab/peer-held-attention-v1/fresh/source" source
cp "$peerHeldAttention/peer-held-attention-v2-run.mjs" .
(cd source;patch -p1 < "$peerHeldAttention/peer-held-native-v2.patch")
node --check source/src/discovery.js
node --check source/src/controller.js
node --check peer-held-attention-v2-run.mjs
cp "$peerHeldAttention/"{peer-held-attention-v3-run.mjs,audit-peer-held-attention-v3-causal.mjs,audit-calibrated-held-followthrough.mjs} .
node --check peer-held-attention-v3-run.mjs
node --check audit-peer-held-attention-v3-causal.mjs
(cd "$peerHeldAttention";sha256sum -c results.sha256)
replay node peer-held-attention-v2-run.mjs 1 admission-active joint-fresh 240 shadow on active shadow physical active withheld multi withheld active
replay node peer-held-attention-v3-run.mjs 1 admission-active joint-fresh 240 shadow on active shadow physical active withheld multi withheld withheld
replay node --max-old-space-size=4096 audit-peer-held-attention-v3-causal.mjs peer-held-attention-v3-result.json joint-fresh-peer-held-attention-v2-active-1.json joint-fresh-peer-held-attention-v3-withheld-1.json "$lab/joint-fresh-v1/fresh/joint-fresh-joint-fresh-withheld-1.json" "$freshJoint/peer-held-attention-fresh-1.json"
compareArchive peer-held-attention-v3-result.json "$peerHeldAttention/peer-held-attention-v3-result.json"
replay node audit-calibrated-held-followthrough.mjs peer-held-attention-followthrough.json peer-held-attention-v3-result.json joint-fresh-peer-held-attention-v2-active-1.json joint-fresh-peer-held-attention-v3-withheld-1.json
compareArchive peer-held-attention-followthrough.json "$peerHeldAttention/peer-held-attention-followthrough.json"
peerFresh="$peerHeldAttention/fresh-panel"
mkdir -p "$lab/peer-fresh-panel"
cd "$lab/peer-fresh-panel"
cp "$lab/joint-fresh-panel/"*.json "$lab/joint-fresh-panel/peer-cue.mjs" .
cp -aL "$lab/joint-fresh-panel/source" source
cp "$peerFresh/"{select-peer-fresh.mjs,peer-held-fresh-run.mjs,audit-peer-held-fresh.mjs,peer-fresh-panel.json,peer-fresh-selection.json,peer-fresh-source-freeze.sha256} .
sha256sum -c peer-fresh-source-freeze.sha256
node select-peer-fresh.mjs
cmp peer-fresh-panel.json "$peerFresh/peer-fresh-panel.json"
cmp peer-fresh-selection.json "$peerFresh/peer-fresh-selection.json"
mkdir -p "$lab/peer-held-fresh-v1/fresh"
cd "$lab/peer-held-fresh-v1/fresh"
cp "$lab/peer-held-attention-v2/fresh/"*.mjs "$lab/peer-fresh-panel/peer-fresh-panel.json" .
cp -aL "$lab/peer-held-attention-v2/fresh/source" source
cp "$peerFresh/"{peer-held-fresh-run.mjs,audit-peer-held-fresh.mjs} .
node --check peer-held-fresh-run.mjs
node --check audit-peer-held-fresh.mjs
(cd "$peerFresh";sha256sum -c social-coverage-audit-freeze.sha256;sha256sum -c results.sha256)
cp "$peerFresh/"{audit-social-observation-opportunity.mjs,audit-current-peer-route-opportunity.mjs} .
node --check audit-social-observation-opportunity.mjs
node --check audit-current-peer-route-opportunity.mjs
for i in 0 1;do
 for arm in active withheld;do
  replay node peer-held-fresh-run.mjs "$i" admission-active peer-fresh 900 shadow on active shadow physical active withheld multi active "$arm"
 done
 af="peer-fresh-peer-held-fresh-active-$i.json";wf="peer-fresh-peer-held-fresh-withheld-$i.json"
 replay node --max-old-space-size=4096 audit-peer-held-fresh.mjs "peer-held-fresh-result-$i.json" "$af" "$wf"
 compareArchive "peer-held-fresh-result-$i.json" "$peerFresh/peer-held-fresh-result-$i.json"
 replay node --max-old-space-size=4096 audit-portable-joint-parity.mjs "portable-joint-peer-held-$i.json" "$af" "$wf"
 compareArchive "portable-joint-peer-held-$i.json" "$peerFresh/portable-joint-peer-held-$i.json"
 replay node --max-old-space-size=4096 audit-social-observation-opportunity.mjs "social-observation-opportunity-$i.json" "$af" "$wf"
 compareArchive "social-observation-opportunity-$i.json" "$peerFresh/social-observation-opportunity-$i.json"
 replay node --max-old-space-size=4096 audit-current-peer-route-opportunity.mjs "current-peer-route-opportunity-$i.json" "$af" "$wf"
 compareArchive "current-peer-route-opportunity-$i.json" "$peerFresh/current-peer-route-opportunity-$i.json"
done
peerRoute="$peerFresh/native-peer-route-probe"
mkdir -p "$lab/peer-route-probe-v1/fresh"
cd "$lab/peer-route-probe-v1/fresh"
cp "$lab/peer-held-fresh-v1/fresh/"*.mjs "$lab/peer-held-fresh-v1/fresh/peer-fresh-panel.json" .
cp -aL "$lab/peer-held-fresh-v1/fresh/source" source
cp "$peerRoute/"{peer-route-probe-run.mjs,audit-peer-route-probe.mjs,peer-route-observer.patch,peer-route-probe-freeze.sha256} .
sha256sum -c peer-route-probe-freeze.sha256
(cd source;patch -p1 < ../peer-route-observer.patch)
node --check source/src/discovery.js
node --check source/src/controller.js
node --check peer-route-probe-run.mjs
node --check audit-peer-route-probe.mjs
(cd "$peerRoute";sha256sum -c results.sha256)
for i in 0 1;do
 replay node peer-route-probe-run.mjs "$i" admission-active peer-fresh 180 shadow on active shadow physical active withheld multi active withheld
 replay node --max-old-space-size=4096 audit-peer-route-probe.mjs "peer-route-probe-result-$i.json" "peer-fresh-peer-route-probe-withheld-$i.json" "$lab/peer-held-fresh-v1/fresh/peer-fresh-peer-held-fresh-withheld-$i.json"
 compareArchive "peer-route-probe-result-$i.json" "$peerRoute/peer-route-probe-result-$i.json"
done
currentPeer="$peerRoute/current-peer-inquiry"
mkdir -p "$lab/current-peer-inquiry-v1/fresh"
cd "$lab/current-peer-inquiry-v1/fresh"
cp "$lab/peer-route-probe-v1/fresh/"*.mjs "$lab/peer-route-probe-v1/fresh/peer-fresh-panel.json" .
cp -aL "$lab/peer-route-probe-v1/fresh/source" source
cp "$currentPeer/"{PROTOCOL.md,peer-current-inquiry.mjs,test-peer-current-inquiry.mjs,peer-current-inquiry-run.mjs,current-peer-inquiry-native.patch,audit-peer-current-inquiry.mjs,current-peer-inquiry-freeze.sha256} .
sha256sum -c current-peer-inquiry-freeze.sha256
node test-peer-current-inquiry.mjs
(cd source;patch -p1 < ../current-peer-inquiry-native.patch)
node --check source/src/discovery.js
node --check peer-current-inquiry-run.mjs
node --check audit-peer-current-inquiry.mjs
(cd "$currentPeer";sha256sum -c results.sha256)
for i in 0 1;do
 for arm in active withheld evidence-withheld;do
  replay node peer-current-inquiry-run.mjs "$i" admission-active peer-fresh 900 shadow on active shadow physical active withheld multi active withheld "$arm"
 done
 replay node --max-old-space-size=4096 audit-peer-current-inquiry.mjs "current-peer-inquiry-result-$i.json" "peer-fresh-peer-current-inquiry-active-$i.json" "peer-fresh-peer-current-inquiry-withheld-$i.json" "peer-fresh-peer-current-inquiry-evidence-withheld-$i.json" "$peerFresh/peer-held-fresh-result-$i.json" "$peerRoute/peer-route-probe-result-$i.json"
 compareArchive "current-peer-inquiry-result-$i.json" "$currentPeer/current-peer-inquiry-result-$i.json"
done
peerYield="$currentPeer/experience-yield"
peerExposure="$peerYield/portable-memory"
cd "$lab/current-peer-inquiry-v1/fresh"
(cd "$peerYield";sha256sum -c peer-inquiry-episodes-freeze.sha256;sha256sum -c calibration-results.sha256)
cp "$peerYield/audit-peer-inquiry-episodes.mjs" .
node --check audit-peer-inquiry-episodes.mjs
replay node --max-old-space-size=4096 audit-peer-inquiry-episodes.mjs calibration-episodes-0.json peer-fresh-peer-current-inquiry-active-0.json peer-fresh-peer-current-inquiry-withheld-0.json
replay node --max-old-space-size=4096 audit-peer-inquiry-episodes.mjs calibration-episodes-1.json peer-fresh-peer-current-inquiry-withheld-1.json
for i in 0 1;do compareArchive "calibration-episodes-$i.json" "$peerYield/calibration-episodes-$i.json";done
(cd "$peerExposure";sha256sum -c information-exposure-freeze.sha256)
cp "$peerExposure/"{own-information-exposure-memory.mjs,test-own-information-exposure-memory.mjs,replay-own-information-exposure.mjs} .
node test-own-information-exposure-memory.mjs
node --check replay-own-information-exposure.mjs
replay node replay-own-information-exposure.mjs calibration-information-exposure.json calibration-episodes-0.json calibration-episodes-1.json
compareArchive calibration-information-exposure.json "$peerExposure/calibration-information-exposure.json"
peerInquiryHoldout="$currentPeer/independent-holdout"
mkdir -p "$lab/current-peer-holdout-panel"
cd "$lab/current-peer-holdout-panel"
cp "$lab/joint-fresh-panel/"*.json "$lab/joint-fresh-panel/peer-cue.mjs" "$lab/peer-fresh-panel/peer-fresh-panel.json" .
cp -aL "$lab/joint-fresh-panel/source" source
cp "$peerInquiryHoldout/"{PROTOCOL.md,select-peer-inquiry-holdout.mjs,peer-inquiry-holdout-panel.json,peer-inquiry-holdout-selection.json,peer-current-inquiry-holdout-run.mjs,peer-route-probe-holdout-run.mjs,audit-peer-current-inquiry-holdout.mjs,peer-inquiry-holdout-freeze.sha256} .
sha256sum -c peer-inquiry-holdout-freeze.sha256
node select-peer-inquiry-holdout.mjs
cmp peer-inquiry-holdout-panel.json "$peerInquiryHoldout/peer-inquiry-holdout-panel.json"
cmp peer-inquiry-holdout-selection.json "$peerInquiryHoldout/peer-inquiry-holdout-selection.json"
mkdir -p "$lab/current-peer-holdout-v1/"{baseline,active}
cd "$lab/current-peer-holdout-v1/baseline"
cp "$lab/peer-route-probe-v1/fresh/"*.mjs "$lab/current-peer-holdout-panel/peer-inquiry-holdout-panel.json" "$peerInquiryHoldout/peer-route-probe-holdout-run.mjs" .
cp -aL "$lab/peer-route-probe-v1/fresh/source" source
node --check peer-route-probe-holdout-run.mjs
for i in 0 1;do replay node peer-route-probe-holdout-run.mjs "$i" admission-active peer-inquiry-holdout 900 shadow on active shadow physical active withheld multi active withheld;done
cd "$lab/current-peer-holdout-v1/active"
cp "$lab/current-peer-inquiry-v1/fresh/"*.mjs "$lab/current-peer-holdout-panel/peer-inquiry-holdout-panel.json" "$peerInquiryHoldout/"{peer-current-inquiry-holdout-run.mjs,audit-peer-current-inquiry-holdout.mjs} .
cp -aL "$lab/current-peer-inquiry-v1/fresh/source" source
node --check peer-current-inquiry-holdout-run.mjs
node --check audit-peer-current-inquiry-holdout.mjs
(cd "$peerInquiryHoldout";sha256sum -c results.sha256)
for i in 0 1;do
 for arm in active withheld evidence-withheld;do
  replay node peer-current-inquiry-holdout-run.mjs "$i" admission-active peer-inquiry-holdout 900 shadow on active shadow physical active withheld multi active withheld "$arm"
 done
 replay node --max-old-space-size=4096 audit-peer-current-inquiry-holdout.mjs "current-peer-inquiry-holdout-result-$i.json" "peer-inquiry-holdout-peer-current-inquiry-active-$i.json" "peer-inquiry-holdout-peer-current-inquiry-withheld-$i.json" "peer-inquiry-holdout-peer-current-inquiry-evidence-withheld-$i.json" "$lab/current-peer-holdout-v1/baseline/peer-inquiry-holdout-peer-route-probe-withheld-$i.json"
 compareArchive "current-peer-inquiry-holdout-result-$i.json" "$peerInquiryHoldout/current-peer-inquiry-holdout-result-$i.json"
done
cd "$lab/current-peer-holdout-v1/active"
(cd "$peerYield";sha256sum -c holdout-results.sha256)
cp "$peerYield/audit-peer-inquiry-episodes.mjs" "$peerExposure/"{own-information-exposure-memory.mjs,replay-own-information-exposure.mjs} .
for i in 0 1;do
 replay node --max-old-space-size=4096 audit-peer-inquiry-episodes.mjs "holdout-episodes-$i.json" "peer-inquiry-holdout-peer-current-inquiry-active-$i.json" "peer-inquiry-holdout-peer-current-inquiry-withheld-$i.json"
 compareArchive "holdout-episodes-$i.json" "$peerYield/holdout-episodes-$i.json"
done
replay node replay-own-information-exposure.mjs holdout-information-exposure.json holdout-episodes-0.json holdout-episodes-1.json
compareArchive holdout-information-exposure.json "$peerExposure/holdout-information-exposure.json"
peerFollow="$currentPeer/matched-observation-followthrough"
(cd "$peerFollow";sha256sum -c matched-peer-observation-freeze.sha256;sha256sum -c results.sha256)
cp "$peerFollow/audit-matched-peer-inquiry-observation.mjs" .
node --check audit-matched-peer-inquiry-observation.mjs
for i in 0 1;do
 replay node --max-old-space-size=4096 audit-matched-peer-inquiry-observation.mjs "holdout-matched-observation-$i.json" "current-peer-inquiry-holdout-result-$i.json" "peer-inquiry-holdout-peer-current-inquiry-active-$i.json" "peer-inquiry-holdout-peer-current-inquiry-withheld-$i.json" "peer-inquiry-holdout-peer-current-inquiry-evidence-withheld-$i.json"
 compareArchive "holdout-matched-observation-$i.json" "$peerFollow/holdout-matched-observation-$i.json"
done
cd "$lab/current-peer-inquiry-v1/fresh"
cp "$peerFollow/audit-matched-peer-inquiry-observation.mjs" .
for i in 0 1;do
 replay node --max-old-space-size=4096 audit-matched-peer-inquiry-observation.mjs "calibration-matched-observation-$i.json" "current-peer-inquiry-result-$i.json" "peer-fresh-peer-current-inquiry-active-$i.json" "peer-fresh-peer-current-inquiry-withheld-$i.json" "peer-fresh-peer-current-inquiry-evidence-withheld-$i.json"
 compareArchive "calibration-matched-observation-$i.json" "$peerFollow/calibration-matched-observation-$i.json"
done
visibilityOpportunity="$currentPeer/visibility-opportunity"
visibilityLearned="$visibilityOpportunity/learned-continuity"
(cd "$visibilityOpportunity";sha256sum -c visibility-opportunity-freeze.sha256;sha256sum -c results.sha256)
(cd "$visibilityLearned";sha256sum -c visibility-learning-freeze.sha256)
cp "$visibilityOpportunity/"{relative-visibility-forecast.mjs,test-relative-visibility-forecast.mjs,audit-relative-visibility-forecast.mjs} "$visibilityLearned/"{own-visibility-continuity-memory.mjs,test-own-visibility-continuity-memory.mjs,audit-own-visibility-learning.mjs} .
node test-relative-visibility-forecast.mjs
node test-own-visibility-continuity-memory.mjs
node --check audit-relative-visibility-forecast.mjs
node --check audit-own-visibility-learning.mjs
replay node --max-old-space-size=4096 audit-relative-visibility-forecast.mjs relative-visibility-result.json peer-fresh-peer-current-inquiry-withheld-0.json peer-fresh-peer-current-inquiry-withheld-1.json "$lab/current-peer-holdout-v1/baseline/peer-inquiry-holdout-peer-route-probe-withheld-0.json" "$lab/current-peer-holdout-v1/baseline/peer-inquiry-holdout-peer-route-probe-withheld-1.json"
compareArchive relative-visibility-result.json "$visibilityOpportunity/relative-visibility-result.json"
replay node --max-old-space-size=4096 audit-own-visibility-learning.mjs own-visibility-learning-result.json peer-fresh-peer-current-inquiry-withheld-0.json peer-fresh-peer-current-inquiry-withheld-1.json "$lab/current-peer-holdout-v1/baseline/peer-inquiry-holdout-peer-route-probe-withheld-0.json" "$lab/current-peer-holdout-v1/baseline/peer-inquiry-holdout-peer-route-probe-withheld-1.json"
compareArchive own-visibility-learning-result.json "$visibilityLearned/own-visibility-learning-result.json"
visibilityLive="$visibilityLearned/live"
mkdir -p "$lab/visibility-continuity-live-v1/fresh"
cd "$lab/visibility-continuity-live-v1/fresh"
cp "$lab/current-peer-holdout-v1/baseline/"*.mjs "$lab/current-peer-holdout-panel/peer-inquiry-holdout-panel.json" .
cp -aL "$lab/current-peer-holdout-v1/baseline/source" source
cp "$visibilityLive/"{PROTOCOL.md,native-visibility-continuity-port.mjs,test-native-visibility-continuity-port.mjs,visibility-continuity-live-run.mjs,audit-visibility-continuity-live.mjs,own-visibility-continuity-memory.mjs,visibility-live-freeze.sha256} .
sha256sum -c visibility-live-freeze.sha256
node test-native-visibility-continuity-port.mjs
node --check visibility-continuity-live-run.mjs
node --check audit-visibility-continuity-live.mjs
(cd "$visibilityLive";sha256sum -c results.sha256)
for i in 0 1;do
 replay node visibility-continuity-live-run.mjs "$i" admission-active peer-inquiry-holdout 900 shadow on active shadow physical active withheld multi active withheld
 replay node --max-old-space-size=4096 audit-visibility-continuity-live.mjs "visibility-live-result-$i.json" "peer-inquiry-holdout-visibility-continuity-live-$i.json" "$lab/current-peer-holdout-v1/baseline/peer-inquiry-holdout-peer-route-probe-withheld-$i.json" "$lab/current-peer-inquiry-v1/fresh/own-visibility-learning-result.json"
 compareArchive "visibility-live-result-$i.json" "$visibilityLive/visibility-live-result-$i.json"
done
sharedObserved="$visibilityLearned/shared-core"
mkdir -p "$lab/shared-observed-window"
cd "$lab/shared-observed-window"
cp "$lab/current-peer-inquiry-v1/fresh/"{peer-cue.mjs,peer-new-held-appearance.mjs,visible-custody-transition.mjs,audit-own-visibility-learning.mjs,relative-visibility-forecast.mjs} .
cp "$sharedObserved/"{PROTOCOL.md,own-observed-window-predictor.mjs,test-own-observed-window-predictor.mjs,own-visibility-continuity-memory.mjs,test-own-visibility-continuity-memory.mjs,audit-observed-change-window-prediction.mjs,audit-observed-change-window-asof.mjs,sensed-window-prediction-freeze.sha256,asof-source-freeze.sha256} .
sha256sum -c sensed-window-prediction-freeze.sha256
sha256sum -c asof-source-freeze.sha256
node test-own-observed-window-predictor.mjs
node test-own-visibility-continuity-memory.mjs
node --check audit-observed-change-window-prediction.mjs
node --check audit-observed-change-window-asof.mjs
(cd "$sharedObserved";sha256sum -c results.sha256)
cv="$lab/current-peer-inquiry-v1/fresh"
hv="$lab/current-peer-holdout-v1/baseline"
replay node --max-old-space-size=4096 audit-own-visibility-learning.mjs shared-core-visibility-parity.json "$cv/peer-fresh-peer-current-inquiry-withheld-0.json" "$cv/peer-fresh-peer-current-inquiry-withheld-1.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-0.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-1.json"
compareArchive shared-core-visibility-parity.json "$visibilityLearned/own-visibility-learning-result.json"
replay node --max-old-space-size=4096 audit-observed-change-window-prediction.mjs observed-change-window-result.json "$cv/peer-fresh-peer-current-inquiry-withheld-0.json" "$cv/peer-fresh-peer-current-inquiry-withheld-1.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-0.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-1.json"
compareArchive observed-change-window-result.json "$sharedObserved/observed-change-window-result.json"
replay node --max-old-space-size=4096 audit-observed-change-window-asof.mjs observed-change-window-asof-result.json "$cv/peer-fresh-peer-current-inquiry-withheld-0.json" "$cv/peer-fresh-peer-current-inquiry-withheld-1.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-0.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-1.json"
replay cmp observed-change-window-asof-result.json observed-change-window-result.json
replay sha256sum -c "$sharedObserved/exact-parity-output.sha256"
cmp own-observed-window-predictor.mjs "$repo/dna/experimental/own-observed-window-predictor.mjs"
cmp own-visibility-continuity-memory.mjs "$repo/dna/experimental/own-visibility-continuity-memory.mjs"
dualObserved="$sharedObserved/dual-live"
mkdir -p "$lab/dual-observed-window-live-v1/fresh"
cd "$lab/dual-observed-window-live-v1/fresh"
cp "$lab/visibility-continuity-live-v1/fresh/"*.mjs "$lab/current-peer-holdout-panel/peer-inquiry-holdout-panel.json" .
cp -aL "$lab/visibility-continuity-live-v1/fresh/source" source
cp "$dualObserved/"{PROTOCOL.md,native-observed-change-window-port.mjs,test-native-observed-change-window-port.mjs,dual-observed-window-live-run.mjs,own-observed-window-predictor.mjs,audit-dual-observed-window-live.mjs,dual-observed-window-live-freeze.sha256,dual-live-audit-freeze.sha256} .
sha256sum -c dual-observed-window-live-freeze.sha256
sha256sum -c dual-live-audit-freeze.sha256
node test-native-observed-change-window-port.mjs
node --check dual-observed-window-live-run.mjs
node --check audit-dual-observed-window-live.mjs
(cd "$dualObserved";sha256sum -c results.sha256)
for i in 0 1;do
 replay node dual-observed-window-live-run.mjs "$i" admission-active peer-inquiry-holdout 900 shadow on active shadow physical active withheld multi active withheld
 replay node --max-old-space-size=4096 audit-dual-observed-window-live.mjs "dual-observed-live-result-$i.json" "peer-inquiry-holdout-dual-observed-window-live-$i.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-$i.json" "$lab/visibility-continuity-live-v1/fresh/peer-inquiry-holdout-visibility-continuity-live-$i.json" "$lab/shared-observed-window/observed-change-window-asof-result.json"
 compareArchive "dual-observed-live-result-$i.json" "$dualObserved/dual-observed-live-result-$i.json"
done
cd "$lab/shared-observed-window"
attentionOpportunity="$sharedObserved/attention-opportunity"
(cd "$attentionOpportunity";sha256sum -c attention-opportunity-freeze.sha256)
cp "$attentionOpportunity/audit-observer-attention-opportunity.mjs" .
node --check audit-observer-attention-opportunity.mjs
replay node --max-old-space-size=4096 audit-observer-attention-opportunity.mjs observer-attention-opportunity-result.json observed-change-window-result.json "$cv/peer-fresh-peer-current-inquiry-withheld-0.json" "$cv/peer-fresh-peer-current-inquiry-withheld-1.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-0.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-1.json"
compareArchive observer-attention-opportunity-result.json "$attentionOpportunity/observer-attention-opportunity-result.json"
learnedPause="$sharedObserved/learned-observation-pause"
(cd "$learnedPause";sha256sum -c learned-observation-pause-v2-results.sha256;sha256sum -c audit-v2-freeze.sha256)
cp "$learnedPause/"{learned-observation-pause.mjs,test-learned-observation-pause.mjs,audit-learned-observation-pause.mjs} .
node test-learned-observation-pause.mjs
node --check audit-learned-observation-pause.mjs
replay node --max-old-space-size=4096 audit-learned-observation-pause.mjs learned-observation-pause-result.json observed-change-window-result.json "$cv/peer-fresh-peer-current-inquiry-withheld-0.json" "$cv/peer-fresh-peer-current-inquiry-withheld-1.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-0.json" "$hv/peer-inquiry-holdout-peer-route-probe-withheld-1.json"
compareArchive learned-observation-pause-result.json "$learnedPause/learned-observation-pause-result.json"
learnedPauseLive="$learnedPause/live"
mkdir -p "$lab/learned-pause-live-v1/fresh"
cd "$lab/learned-pause-live-v1/fresh"
cp "$lab/dual-observed-window-live-v1/fresh/"*.mjs "$lab/current-peer-holdout-panel/peer-inquiry-holdout-panel.json" .
cp -aL "$lab/dual-observed-window-live-v1/fresh/source" source
cp "$learnedPauseLive/"{PROTOCOL.md,learned-pause-run.mjs,learned-pause-native.patch,learned-observation-pause.mjs,test-learned-observation-pause.mjs,learned-pause-live-freeze.sha256,audit-learned-pause-live.mjs,learned-pause-live-audit-freeze.sha256,audit-pause-belief-revision.mjs,belief-revision-audit-freeze.sha256} .
sha256sum -c learned-pause-live-freeze.sha256
sha256sum -c learned-pause-live-audit-freeze.sha256
sha256sum -c belief-revision-audit-freeze.sha256
node test-learned-observation-pause.mjs
(cd source;patch -p1 < ../learned-pause-native.patch)
node --check source/src/discovery.js
node --check learned-pause-run.mjs
node --check audit-learned-pause-live.mjs
node --check audit-pause-belief-revision.mjs
(cd "$learnedPauseLive";sha256sum -c results.sha256)
for arm in active withheld general-only;do
 replay node learned-pause-run.mjs 1 admission-active peer-inquiry-holdout 420 shadow on active shadow physical active withheld multi active withheld "$arm"
done
replay node --max-old-space-size=4096 audit-learned-pause-live.mjs learned-pause-live-result.json peer-inquiry-holdout-learned-pause-active-1.json peer-inquiry-holdout-learned-pause-withheld-1.json peer-inquiry-holdout-learned-pause-general-only-1.json "$lab/dual-observed-window-live-v1/fresh/peer-inquiry-holdout-dual-observed-window-live-1.json" "$learnedPause/learned-observation-pause-result.json"
compareArchive learned-pause-live-result.json "$learnedPauseLive/learned-pause-live-result.json"
replay node --max-old-space-size=4096 audit-pause-belief-revision.mjs pause-belief-revision-result.json learned-pause-live-result.json peer-inquiry-holdout-learned-pause-active-1.json peer-inquiry-holdout-learned-pause-withheld-1.json peer-inquiry-holdout-learned-pause-general-only-1.json
compareArchive pause-belief-revision-result.json "$learnedPauseLive/pause-belief-revision-result.json"
# Independent holdout sources are frozen; behavior runs still pending.
learnedPauseHoldout="$learnedPauseLive/independent-holdout"
mkdir -p "$lab/observation-pause-holdout-panel"
cd "$lab/observation-pause-holdout-panel"
cp "$lab/current-peer-holdout-panel/"*.json "$lab/current-peer-holdout-panel/peer-cue.mjs" .
cp -aL "$lab/current-peer-holdout-panel/source" source
cp "$learnedPauseHoldout/"{PROTOCOL.md,select-observation-pause-holdout.mjs,observation-pause-holdout-panel.json,observation-pause-holdout-selection.json,learned-pause-holdout-run.mjs,dual-observed-window-holdout-baseline-run.mjs,audit-learned-pause-holdout.mjs,observation-pause-holdout-freeze.sha256} .
sha256sum -c observation-pause-holdout-freeze.sha256
node select-observation-pause-holdout.mjs
cmp observation-pause-holdout-panel.json "$learnedPauseHoldout/observation-pause-holdout-panel.json"
cmp observation-pause-holdout-selection.json "$learnedPauseHoldout/observation-pause-holdout-selection.json"
mkdir -p "$lab/observation-pause-holdout-v1/"{baseline,active}
cd "$lab/observation-pause-holdout-v1/baseline"
cp "$lab/dual-observed-window-live-v1/fresh/"*.mjs "$lab/observation-pause-holdout-panel/observation-pause-holdout-panel.json" "$learnedPauseHoldout/dual-observed-window-holdout-baseline-run.mjs" .
cp -aL "$lab/dual-observed-window-live-v1/fresh/source" source
node --check dual-observed-window-holdout-baseline-run.mjs
cd "$lab/observation-pause-holdout-v1/active"
cp "$lab/learned-pause-live-v1/fresh/"*.mjs "$lab/observation-pause-holdout-panel/observation-pause-holdout-panel.json" "$learnedPauseHoldout/"{learned-pause-holdout-run.mjs,audit-learned-pause-holdout.mjs} .
cp -aL "$lab/learned-pause-live-v1/fresh/source" source
node --check learned-pause-holdout-run.mjs
node --check audit-learned-pause-holdout.mjs
(cd "$learnedPauseHoldout";sha256sum -c results.sha256)
cd "$lab/observation-pause-holdout-v1/baseline"
for i in 0 1;do replay node dual-observed-window-holdout-baseline-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld;done
cd "$lab/observation-pause-holdout-v1/active"
for i in 0 1;do
 for arm in active withheld general-only;do
  replay node learned-pause-holdout-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld "$arm"
 done
 replay node --max-old-space-size=4096 audit-learned-pause-holdout.mjs "learned-pause-holdout-result-$i.json" "observation-pause-holdout-learned-pause-active-$i.json" "observation-pause-holdout-learned-pause-withheld-$i.json" "observation-pause-holdout-learned-pause-general-only-$i.json" "$lab/observation-pause-holdout-v1/baseline/observation-pause-holdout-dual-observed-window-live-$i.json"
 compareArchive "learned-pause-holdout-result-$i.json" "$learnedPauseHoldout/learned-pause-holdout-result-$i.json"
done
pauseFollow="$learnedPauseHoldout/followthrough"
(cd "$pauseFollow";sha256sum -c followthrough-v2-freeze.sha256;sha256sum -c results.sha256)
cp "$pauseFollow/audit-pause-holdout-followthrough.mjs" .
node --check audit-pause-holdout-followthrough.mjs
for i in 0 1;do
 replay node --max-old-space-size=4096 audit-pause-holdout-followthrough.mjs "pause-holdout-followthrough-$i.json" "learned-pause-holdout-result-$i.json" "observation-pause-holdout-learned-pause-active-$i.json" "observation-pause-holdout-learned-pause-withheld-$i.json" "observation-pause-holdout-learned-pause-general-only-$i.json"
 compareArchive "pause-holdout-followthrough-$i.json" "$pauseFollow/pause-holdout-followthrough-$i.json"
done
# Own completed intervention information, independent private assembly,
# actual positive/negative acquisition, numerical appraisal and null rank test.
intInfo="$learnedPauseLive/intervention-information"
intNative="$intInfo/native-live"
intBase="$lab/intervention-information-live-v1/fresh"
intCal="$lab/intervention-pause-calibration-v1/fresh"
intAssembly="$lab/observer-genome-assembly-v1/fresh"
intSurprise="$lab/intervention-surprise-live-v1/fresh"
intPositive="$lab/intervention-positive-holdout-v1/fresh"
intChoice="$lab/learned-intervention-choice-v1/fresh"
intStage(){
 local dst="$1" src="$2"
 mkdir -p "$dst";cd "$dst"
 cp "$src/"*.mjs "$src/"*panel.json .
 cp -aL "$src/source" source
}
intOverlay(){
 local archive="$1"
 cp "$archive/"*.mjs "$archive/"*freeze.sha256 "$archive/PROTOCOL.md" .
 (cd "$archive";for checksum in *freeze.sha256;do sha256sum -c "$checksum";done)
}
intStage "$intBase" "$lab/observation-pause-holdout-v1/baseline"
intOverlay "$intInfo"
intOverlay "$intNative"
node test-own-intervention-information.mjs
node test-native-intervention-information-port.mjs
node --check intervention-information-live-run.mjs
for i in 0 1;do
 replay node --max-old-space-size=4096 intervention-information-live-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld
 replay node --max-old-space-size=4096 audit-own-intervention-information.mjs "holdout-intervention-replay-$i.json" "$lab/observation-pause-holdout-v1/baseline/observation-pause-holdout-dual-observed-window-live-$i.json"
 compareArchive "holdout-intervention-replay-$i.json" "$intInfo/holdout-intervention-replay-$i.json"
 replay node --max-old-space-size=4096 audit-intervention-information-live.mjs "holdout-intervention-live-result-$i.json" "observation-pause-holdout-intervention-information-live-$i.json" "$lab/observation-pause-holdout-v1/baseline/observation-pause-holdout-dual-observed-window-live-$i.json" "holdout-intervention-replay-$i.json"
 compareArchive "holdout-intervention-live-result-$i.json" "$intNative/holdout-intervention-live-result-$i.json"
done
intOverlay "$intInfo/comparison"
node test-compare-own-intervention-information.mjs
intOverlay "$intInfo/appraisal"
intOverlay "$intInfo/blend"
intOverlay "$intInfo/physical-priority"
for i in 0 1;do
 d="observation-pause-holdout-intervention-information-live-$i.json";p="holdout-intervention-live-result-$i.json"
 replay node --max-old-space-size=4096 audit-own-intervention-comparison.mjs "holdout-comparison-$i.json" "$d" "$p"
 compareArchive "holdout-comparison-$i.json" "$intInfo/comparison/holdout-comparison-$i.json"
 replay node --max-old-space-size=4096 audit-intervention-information-surprise.mjs "holdout-surprise-$i.json" "$d" "$p"
 compareArchive "holdout-surprise-$i.json" "$intInfo/appraisal/holdout-surprise-$i.json"
 replay node --max-old-space-size=4096 audit-intervention-information-surprise-short.mjs "holdout-surprise-short-$i.json" "$d" "$p"
 compareArchive "holdout-surprise-short-$i.json" "$intInfo/appraisal/holdout-surprise-short-$i.json"
 replay node --max-old-space-size=4096 audit-own-intervention-blend.mjs "holdout-blend-$i.json" "$d" "$p"
 compareArchive "holdout-blend-$i.json" "$intInfo/blend/holdout-blend-$i.json"
done
replay node --max-old-space-size=4096 audit-intervention-physical-priority.mjs physical-priority-0.json observation-pause-holdout-intervention-information-live-0.json holdout-comparison-0.json
compareArchive physical-priority-0.json "$intInfo/physical-priority/physical-priority-0.json"

intStage "$intCal" "$lab/learned-pause-live-v1/fresh"
intOverlay "$intInfo"
intOverlay "$intNative"
intOverlay "$intInfo/calibration"
node --check intervention-pause-calibration-run.mjs
replay node --max-old-space-size=4096 intervention-pause-calibration-run.mjs 1 admission-active peer-inquiry-holdout 420 shadow on active shadow physical active withheld multi active withheld active
replay node --max-old-space-size=4096 audit-own-intervention-information.mjs calibration-intervention-replay.json "$lab/learned-pause-live-v1/fresh/peer-inquiry-holdout-learned-pause-active-1.json"
compareArchive calibration-intervention-replay.json "$intInfo/calibration/calibration-intervention-replay.json"
replay node --max-old-space-size=4096 audit-intervention-pause-calibration-live.mjs calibration-intervention-live-result.json peer-inquiry-holdout-intervention-pause-calibration-active-1.json "$lab/learned-pause-live-v1/fresh/peer-inquiry-holdout-learned-pause-active-1.json" calibration-intervention-replay.json
compareArchive calibration-intervention-live-result.json "$intInfo/calibration/calibration-intervention-live-result.json"
replay node --max-old-space-size=4096 audit-own-pause-intervention-acquisition.mjs pause-intervention-acquisition-result.json peer-inquiry-holdout-intervention-pause-calibration-active-1.json "$learnedPauseLive/learned-pause-live-result.json" calibration-intervention-live-result.json
compareArchive pause-intervention-acquisition-result.json "$intInfo/calibration/pause-intervention-acquisition-result.json"

intOverlay "$intInfo/comparison"
intOverlay "$intInfo/appraisal"
intOverlay "$intInfo/blend"
replay node --max-old-space-size=4096 audit-own-intervention-comparison.mjs calibration-intervention-comparison.json peer-inquiry-holdout-intervention-pause-calibration-active-1.json calibration-intervention-live-result.json
compareArchive calibration-intervention-comparison.json "$intInfo/comparison/calibration-intervention-comparison.json"
replay node --max-old-space-size=4096 audit-intervention-information-surprise-short.mjs calibration-surprise-short.json peer-inquiry-holdout-intervention-pause-calibration-active-1.json calibration-intervention-live-result.json
compareArchive calibration-surprise-short.json "$intInfo/appraisal/calibration-surprise-short.json"
replay node --max-old-space-size=4096 audit-own-intervention-blend.mjs calibration-blend.json peer-inquiry-holdout-intervention-pause-calibration-active-1.json calibration-intervention-live-result.json
compareArchive calibration-blend.json "$intInfo/blend/calibration-blend.json"

intStage "$intAssembly" "$intBase"
intOverlay "$intInfo/assembly"
node test-scene-port-registry.mjs
node test-observer-window-developmental-lifecycle.mjs
node --check observer-genome-assembly-run.mjs
for i in 0 1;do
 replay node --max-old-space-size=4096 observer-genome-assembly-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld
 replay node --max-old-space-size=4096 audit-observer-genome-assembly.mjs "assembly-proof-$i.json" "observation-pause-holdout-observer-genome-assembly-$i.json" "$intBase/observation-pause-holdout-intervention-information-live-$i.json"
 compareArchive "assembly-proof-$i.json" "$intInfo/assembly/assembly-proof-$i.json"
done
intStage "$intSurprise" "$intCal"
intOverlay "$intInfo/surprise-live"
node --check information-surprise-live-run.mjs
replay node --max-old-space-size=4096 information-surprise-live-run.mjs 1 admission-active peer-inquiry-holdout 420 shadow on active shadow physical active withheld multi active withheld active
replay node --max-old-space-size=4096 audit-information-surprise-live.mjs calibration-live-surprise-proof.json peer-inquiry-holdout-information-surprise-live-active-1.json "$intCal/peer-inquiry-holdout-intervention-pause-calibration-active-1.json" "$intCal/calibration-surprise-short.json"
compareArchive calibration-live-surprise-proof.json "$intInfo/surprise-live/calibration-live-surprise-proof.json"

intStage "$intPositive" "$lab/observation-pause-holdout-v1/active"
intOverlay "$intInfo"
intOverlay "$intNative"
intOverlay "$intInfo/calibration"
intOverlay "$intInfo/positive-holdout"
node --check intervention-pause-holdout-run.mjs
replay node --max-old-space-size=4096 intervention-pause-holdout-run.mjs 0 admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld active
replay node --max-old-space-size=4096 audit-own-intervention-information.mjs pause-holdout-intervention-replay.json "$lab/observation-pause-holdout-v1/active/observation-pause-holdout-learned-pause-active-0.json"
compareArchive pause-holdout-intervention-replay.json "$intInfo/positive-holdout/pause-holdout-intervention-replay.json"
replay node --max-old-space-size=4096 audit-intervention-pause-calibration-live.mjs pause-holdout-intervention-live-proof.json observation-pause-holdout-intervention-pause-holdout-active-0.json "$lab/observation-pause-holdout-v1/active/observation-pause-holdout-learned-pause-active-0.json" pause-holdout-intervention-replay.json
compareArchive pause-holdout-intervention-live-proof.json "$intInfo/positive-holdout/pause-holdout-intervention-live-proof.json"
replay node --max-old-space-size=4096 audit-own-pause-holdout-acquisition.mjs pause-holdout-acquisition-proof.json observation-pause-holdout-intervention-pause-holdout-active-0.json "$lab/observation-pause-holdout-v1/active/learned-pause-holdout-result-0.json" pause-holdout-intervention-live-proof.json
compareArchive pause-holdout-acquisition-proof.json "$intInfo/positive-holdout/pause-holdout-acquisition-proof.json"

intStage "$intChoice" "$intBase"
intOverlay "$intInfo/learned-choice"
cp "$intInfo/learned-choice/learned-intervention-choice-native.patch" .
(cd source;patch -p1 < ../learned-intervention-choice-native.patch)
node test-choose-learned-intervention-alternative.mjs
node --check source/src/discovery.js
node --check learned-intervention-choice-run.mjs
for arm in active withheld no-action-history;do
 replay node --max-old-space-size=4096 learned-intervention-choice-run.mjs 0 admission-active observation-pause-holdout 360 shadow on active shadow physical active withheld multi active withheld "$arm"
done
replay node --max-old-space-size=4096 audit-learned-intervention-choice.mjs learned-intervention-choice-proof.json observation-pause-holdout-learned-intervention-choice-active-0.json observation-pause-holdout-learned-intervention-choice-withheld-0.json observation-pause-holdout-learned-intervention-choice-no-action-history-0.json "$intBase/observation-pause-holdout-intervention-information-live-0.json"
compareArchive learned-intervention-choice-proof.json "$intInfo/learned-choice/learned-intervention-choice-proof.json"


# Read-only personal empirical prior and independent natural holdout.
empirical="$intInfo/empirical-prior"
repeatPause="$intInfo/repeated-pause"
empiricalPanel="$lab/empirical-own-information-panel"
empiricalRaw="$lab/empirical-own-information-v1/raw"
empiricalLive="$lab/empirical-own-information-v1/instrumented"
mkdir -p "$empiricalPanel"
cd "$empiricalPanel"
cp "$lab/observation-pause-holdout-panel/"*.json "$lab/observation-pause-holdout-panel/peer-cue.mjs" .
cp -aL "$lab/observation-pause-holdout-panel/source" source
cp "$empirical/"{select-empirical-information-panel.mjs,previous-observation-pause-panel.json} .
(cd "$empirical";sha256sum -c empirical-panel-freeze.sha256)
node select-empirical-information-panel.mjs
cmp observation-pause-holdout-panel.json "$empirical/observation-pause-holdout-panel.json"
cmp observation-pause-holdout-selection.json "$empirical/observation-pause-holdout-selection.json"
intStage "$empiricalRaw" "$lab/observation-pause-holdout-v1/baseline"
cp "$empiricalPanel/observation-pause-holdout-panel.json" .
cp "$empirical/empirical-prior-baseline-run.mjs" .
node --check empirical-prior-baseline-run.mjs
intStage "$empiricalLive" "$lab/observation-pause-holdout-v1/baseline"
cp "$empiricalPanel/observation-pause-holdout-panel.json" .
intOverlay "$intInfo"
intOverlay "$intNative"
intOverlay "$empirical"
node --check empirical-prior-instrumented-run.mjs
node test-empirical-own-intervention-prior.mjs
node test-empirical-intervention-memory.mjs
replay node --max-old-space-size=4096 audit-empirical-own-intervention-prior.mjs calibration-empirical-prior.json "$intCal/peer-inquiry-holdout-intervention-pause-calibration-active-1.json" "$intCal/calibration-intervention-live-result.json" "$intBase/observation-pause-holdout-intervention-information-live-0.json" "$intBase/holdout-intervention-live-result-0.json" "$intBase/observation-pause-holdout-intervention-information-live-1.json" "$intBase/holdout-intervention-live-result-1.json"
compareArchive calibration-empirical-prior.json "$empirical/calibration-empirical-prior.json"
replay node --max-old-space-size=4096 audit-empirical-intervention-memory.mjs calibration-empirical-memory-proof.json "$intCal/peer-inquiry-holdout-intervention-pause-calibration-active-1.json" "$intBase/observation-pause-holdout-intervention-information-live-0.json" "$intBase/observation-pause-holdout-intervention-information-live-1.json"
compareArchive calibration-empirical-memory-proof.json "$empirical/calibration-empirical-memory-proof.json"
cd "$empiricalRaw"
for i in 0 1;do replay node --max-old-space-size=4096 empirical-prior-baseline-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld;done
cd "$empiricalLive"
for i in 0 1;do
 replay node --max-old-space-size=4096 empirical-prior-instrumented-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld
 replay node --max-old-space-size=4096 audit-own-intervention-information.mjs "empirical-holdout-replay-$i.json" "$empiricalRaw/observation-pause-holdout-dual-observed-window-live-$i.json"
 compareArchive "empirical-holdout-replay-$i.json" "$empirical/empirical-holdout-replay-$i.json"
 replay node --max-old-space-size=4096 audit-intervention-information-live.mjs "empirical-holdout-live-proof-$i.json" "observation-pause-holdout-intervention-information-live-$i.json" "$empiricalRaw/observation-pause-holdout-dual-observed-window-live-$i.json" "empirical-holdout-replay-$i.json"
 compareArchive "empirical-holdout-live-proof-$i.json" "$empirical/empirical-holdout-live-proof-$i.json"
done
replay node --max-old-space-size=4096 audit-empirical-own-intervention-prior.mjs independent-empirical-prior.json observation-pause-holdout-intervention-information-live-0.json empirical-holdout-live-proof-0.json observation-pause-holdout-intervention-information-live-1.json empirical-holdout-live-proof-1.json
compareArchive independent-empirical-prior.json "$empirical/independent-empirical-prior.json"
replay node --max-old-space-size=4096 audit-empirical-intervention-memory.mjs independent-empirical-memory-proof.json observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json
compareArchive independent-empirical-memory-proof.json "$empirical/independent-empirical-memory-proof.json"

replay node --max-old-space-size=4096 describe-empirical-discrimination.mjs independent-discrimination.json independent-empirical-prior.json
compareArchive independent-discrimination.json "$empirical/independent-discrimination.json"
# Exploratory temporal contact phase context, known calibration only.
contactPhase="$intInfo/contact-phase"
cd "$empiricalLive"
intOverlay "$contactPhase"
node test-visible-contact-phase.mjs
replay node --max-old-space-size=4096 audit-contact-phase-calibration.mjs contact-phase-calibration.json "$intCal/peer-inquiry-holdout-intervention-pause-calibration-active-1.json" "$intBase/observation-pause-holdout-intervention-information-live-0.json" "$intBase/observation-pause-holdout-intervention-information-live-1.json" observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json
compareArchive contact-phase-calibration.json "$contactPhase/contact-phase-calibration.json"
replay node --max-old-space-size=4096 audit-pooled-contact-phase.mjs pooled-phase-calibration.json contact-phase-calibration.json "$intCal/peer-inquiry-holdout-intervention-pause-calibration-active-1.json" "$intBase/observation-pause-holdout-intervention-information-live-0.json" "$intBase/observation-pause-holdout-intervention-information-live-1.json" observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json
compareArchive pooled-phase-calibration.json "$contactPhase/pooled-phase-calibration.json"
# Static next holdout sources selected, trajectories pending.
phasePanel="$lab/contact-phase-next-panel"
mkdir -p "$phasePanel";cd "$phasePanel"
cp "$empiricalPanel/"*.json "$empiricalPanel/peer-cue.mjs" .
cp -aL "$empiricalPanel/source" source
cp "$contactPhase/"{select-contact-phase-holdout.mjs,previous-empirical-information-panel.json} .
node select-contact-phase-holdout.mjs
cmp observation-pause-holdout-panel.json "$contactPhase/observation-pause-holdout-panel.json"
cmp observation-pause-holdout-selection.json "$contactPhase/observation-pause-holdout-selection.json"
# Fresh independent temporal contact phase, same native source and frozen panel.
phaseRaw="$lab/contact-phase-independent-v1/raw"
phaseLive="$lab/contact-phase-independent-v1/instrumented"
intStage "$phaseRaw" "$lab/observation-pause-holdout-v1/baseline"
cp "$phasePanel/observation-pause-holdout-panel.json" "$contactPhase/contact-phase-baseline-run.mjs" .
node --check contact-phase-baseline-run.mjs
for i in 0 1;do replay node --max-old-space-size=4096 contact-phase-baseline-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld;done
intStage "$phaseLive" "$lab/observation-pause-holdout-v1/baseline"
cp "$phasePanel/observation-pause-holdout-panel.json" .
intOverlay "$intInfo"
intOverlay "$intNative"
intOverlay "$contactPhase"
intOverlay "$intInfo/place-recurrence"
intOverlay "$intInfo/passive-contact-phase"
node --check contact-phase-instrumented-run.mjs
node test-own-place-sensory-recurrence.mjs
for i in 0 1;do
 replay node --max-old-space-size=4096 contact-phase-instrumented-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld
 replay node --max-old-space-size=4096 audit-own-intervention-information.mjs "phase-holdout-replay-$i.json" "$phaseRaw/observation-pause-holdout-dual-observed-window-live-$i.json"
 compareArchive "phase-holdout-replay-$i.json" "$contactPhase/phase-holdout-replay-$i.json"
 replay node --max-old-space-size=4096 audit-intervention-information-live.mjs "phase-holdout-live-proof-$i.json" "observation-pause-holdout-intervention-information-live-$i.json" "$phaseRaw/observation-pause-holdout-dual-observed-window-live-$i.json" "phase-holdout-replay-$i.json"
 compareArchive "phase-holdout-live-proof-$i.json" "$contactPhase/phase-holdout-live-proof-$i.json"
done
replay node --max-old-space-size=4096 audit-contact-phase-calibration.mjs phase-holdout-descriptor.json observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json
compareArchive phase-holdout-descriptor.json "$contactPhase/phase-holdout-descriptor.json"
replay node --max-old-space-size=4096 audit-pooled-contact-phase.mjs phase-holdout-pooled.json phase-holdout-descriptor.json observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json
compareArchive phase-holdout-pooled.json "$contactPhase/phase-holdout-pooled.json"
replay node --max-old-space-size=4096 audit-passive-contact-phase.mjs passive-phase-holdout.json observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json
compareArchive passive-phase-holdout.json "$intInfo/passive-contact-phase/passive-phase-holdout.json"
for h in 300 120;do
 replay node --max-old-space-size=4096 audit-place-sensory-recurrence.mjs "phase-place-recurrence-$h.json" "$h" observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json
 compareArchive "phase-place-recurrence-$h.json" "$intInfo/place-recurrence/phase-place-recurrence-$h.json"
done
# Same two natural native lives extended without behavior changes.
phaseExtended="$lab/contact-phase-independent-v1/extended"
phasePlaceLive="$lab/contact-phase-independent-v1/place-live"
intStage "$phaseExtended" "$phaseLive"
intOverlay "$intInfo/sustainable-care"
intOverlay "$intInfo/place-recurrence"
node --check contact-phase-extended-run.mjs
for i in 0 1;do replay node --max-old-space-size=4096 contact-phase-extended-run.mjs "$i" admission-active observation-pause-holdout 1800 shadow on active shadow physical active withheld multi active withheld;done
replay node --max-old-space-size=4096 audit-phase-extended-prefix.mjs phase-extended-prefix-proof.json observation-pause-holdout-intervention-information-live-0.json "$phaseLive/observation-pause-holdout-intervention-information-live-0.json" observation-pause-holdout-intervention-information-live-1.json "$phaseLive/observation-pause-holdout-intervention-information-live-1.json"
compareArchive phase-extended-prefix-proof.json "$intInfo/sustainable-care/phase-extended-prefix-proof.json"
replay node --max-old-space-size=4096 audit-sustainable-care.mjs sustainable-care-diagnosis.json observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json
compareArchive sustainable-care-diagnosis.json "$intInfo/sustainable-care/sustainable-care-diagnosis.json"
for h in 300 120;do
 replay node --max-old-space-size=4096 audit-place-sensory-recurrence.mjs "extended-place-recurrence-$h.json" "$h" observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json
 compareArchive "extended-place-recurrence-$h.json" "$intInfo/place-recurrence/extended-place-recurrence-$h.json"
done
intStage "$phasePlaceLive" "$phaseExtended"
intOverlay "$intInfo/place-recurrence"
node test-native-place-sensory-port.mjs
node --check place-sensory-extended-live-run.mjs
replay node --max-old-space-size=4096 place-sensory-extended-live-run.mjs 0 admission-active observation-pause-holdout 1800 shadow on active shadow physical active withheld multi active withheld
replay node --max-old-space-size=4096 audit-place-sensory-live.mjs live-place-proof.json observation-pause-holdout-place-sensory-live-0.json "$phaseExtended/observation-pause-holdout-intervention-information-live-0.json" "$phaseExtended/extended-place-recurrence-300.json" "$phaseExtended/extended-place-recurrence-120.json"
compareArchive live-place-proof.json "$intInfo/place-recurrence/live-place-proof.json"
replay node --max-old-space-size=4096 audit-actual-place-recall.mjs actual-place-recall-proof.json observation-pause-holdout-place-sensory-live-0.json
compareArchive actual-place-recall-proof.json "$intInfo/place-recurrence/actual-place-recall-proof.json"
# Actual individually learned sensory expert selection, known calibration.
expert="$intInfo/sensory-expert-judgment"
expertLive="$lab/sensory-expert-live-v1/fresh"
intStage "$expertLive" "$phaseLive"
intOverlay "$expert"
node test-own-sensory-expert-judgment.mjs
node --check sensory-expert-live-run.mjs
replay node --max-old-space-size=4096 audit-sensory-expert-judgment.mjs expert-calibration.json "$phaseLive/observation-pause-holdout-intervention-information-live-0.json" "$phaseLive/observation-pause-holdout-intervention-information-live-1.json"
compareArchive expert-calibration.json "$expert/expert-calibration.json"
replay node --max-old-space-size=4096 audit-sensory-expert-live-replay.mjs expert-live-calibration-replay.json "$phaseLive/observation-pause-holdout-intervention-information-live-0.json"
compareArchive expert-live-calibration-replay.json "$expert/expert-live-calibration-replay.json"
replay node --max-old-space-size=4096 sensory-expert-live-run.mjs 0 admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld
replay node --max-old-space-size=4096 audit-sensory-expert-live-parity.mjs expert-live-proof.json observation-pause-holdout-sensory-expert-live-0.json "$phaseLive/observation-pause-holdout-intervention-information-live-0.json" expert-live-calibration-replay.json
compareArchive expert-live-proof.json "$expert/expert-live-proof.json"
replay node --max-old-space-size=4096 audit-actual-sensory-expert-selection.mjs actual-expert-selection-proof.json observation-pause-holdout-sensory-expert-live-0.json
compareArchive actual-expert-selection-proof.json "$expert/actual-expert-selection-proof.json"

# Matched natural resource accessibility and independent expert assay.
compact="$intInfo/compact-habitat"
compactPanel="$lab/compact-habitat-panel"
compactLive="$lab/compact-habitat-v1/fresh"
mkdir -p "$compactPanel";cd "$compactPanel"
cp "$phasePanel/"*.json "$phasePanel/peer-cue.mjs" .
cp -aL "$phasePanel/source" source
cp "$compact/"{select-compact-matched-habitat.mjs,prior-contact-phase-panel.json} .
(cd "$compact";sha256sum -c compact-habitat-freeze.sha256)
node select-compact-matched-habitat.mjs
cmp observation-pause-holdout-panel.json "$compact/observation-pause-holdout-panel.json"
cmp observation-pause-holdout-selection.json "$compact/observation-pause-holdout-selection.json"
intStage "$compactLive" "$phaseExtended"
cp "$compactPanel/observation-pause-holdout-panel.json" .
intOverlay "$compact"
node --check compact-matched-native-run.mjs
for i in 0 1 2 3;do
 replay node --max-old-space-size=4096 compact-matched-native-run.mjs "$i" admission-active observation-pause-holdout 1800 shadow on active shadow physical active withheld multi active withheld
 replay node --max-old-space-size=4096 audit-sustainable-care.mjs "compact-care-$i.json" "observation-pause-holdout-intervention-information-live-$i.json"
 compareArchive "compact-care-$i.json" "$compact/compact-care-$i.json"
done
replay node --max-old-space-size=4096 audit-compact-matched.mjs compact-matched-result.json observation-pause-holdout-panel.json observation-pause-holdout-intervention-information-live-0.json compact-care-0.json observation-pause-holdout-intervention-information-live-1.json compact-care-1.json observation-pause-holdout-intervention-information-live-2.json compact-care-2.json observation-pause-holdout-intervention-information-live-3.json compact-care-3.json
compareArchive compact-matched-result.json "$compact/compact-matched-result.json"
# Copy only read-only assay helpers, not the alternate native observer port.
cp "$expert/"{own-sensory-expert-judgment.mjs,audit-sensory-expert-judgment.mjs,visible-contact-phase.mjs,own-observed-window-predictor.mjs,learned-observation-pause.mjs} .
replay node --max-old-space-size=4096 audit-sensory-expert-judgment.mjs expert-independent-compact.json observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json observation-pause-holdout-intervention-information-live-2.json observation-pause-holdout-intervention-information-live-3.json
compareArchive expert-independent-compact.json "$expert/expert-independent-compact.json"
for h in 300 120;do
 replay node --max-old-space-size=4096 audit-place-sensory-recurrence.mjs "compact-place-recurrence-$h.json" "$h" observation-pause-holdout-intervention-information-live-0.json observation-pause-holdout-intervention-information-live-1.json observation-pause-holdout-intervention-information-live-2.json observation-pause-holdout-intervention-information-live-3.json
 compareArchive "compact-place-recurrence-$h.json" "$compact/compact-place-recurrence-$h.json"
done
# Same-life native procedure eligibility diagnostic, no rank.
foodPurpose="$intInfo/food-purpose-diagnostic"
foodPurposeLive="$lab/food-purpose-diagnostic-v1/fresh"
intStage "$foodPurposeLive" "$phaseExtended"
intOverlay "$foodPurpose"
node --check food-purpose-diagnostic-run.mjs
replay node --max-old-space-size=4096 food-purpose-diagnostic-run.mjs 1 admission-active observation-pause-holdout 1800 shadow on active shadow physical active withheld multi active withheld
replay node --max-old-space-size=4096 audit-food-purpose-diagnostic.mjs food-purpose-proof.json observation-pause-holdout-food-purpose-diagnostic-1.json "$phaseExtended/observation-pause-holdout-intervention-information-live-1.json"
compareArchive food-purpose-proof.json "$foodPurpose/food-purpose-proof.json"
# Same frozen single-source tentative transfer mechanism, candidate-only calibration.
alternativeInquiry="$intInfo/alternative-source-inquiry"
cp "$alternativeInquiry/"{audit-alternative-source-inquiry.mjs,tentative-body-transfer.mjs,body-relevance.mjs,peer-cue.mjs} .
(cd "$alternativeInquiry";sha256sum -c alternative-source-freeze.sha256)
replay node --max-old-space-size=4096 audit-alternative-source-inquiry.mjs alternative-source-opportunities.json "$phaseExtended/observation-pause-holdout-intervention-information-live-0.json" "$phaseExtended/observation-pause-holdout-intervention-information-live-1.json" "$compactLive/observation-pause-holdout-intervention-information-live-0.json" "$compactLive/observation-pause-holdout-intervention-information-live-1.json" "$compactLive/observation-pause-holdout-intervention-information-live-2.json" "$compactLive/observation-pause-holdout-intervention-information-live-3.json"
compareArchive alternative-source-opportunities.json "$alternativeInquiry/alternative-source-opportunities.json"
cp "$alternativeInquiry/"{assess-alternative-source.mjs,test-assess-alternative-source.mjs,audit-first-alternative-selector.mjs} .
(cd "$alternativeInquiry";sha256sum -c alternative-source-selector-freeze.sha256)
node test-assess-alternative-source.mjs
replay node --max-old-space-size=4096 audit-first-alternative-selector.mjs first-alternative-selector-proof.json "$alternativeInquiry/first-alternative-source-candidate.json" "$phaseExtended/observation-pause-holdout-intervention-information-live-0.json"
compareArchive first-alternative-selector-proof.json "$alternativeInquiry/first-alternative-selector-proof.json"




# Next frozen independent actual live sensory feature judgment sites.
expertIndependent="$intInfo/expert-live-independent"
expertIndependentPanel="$lab/expert-live-independent-panel"
mkdir -p "$expertIndependentPanel";cd "$expertIndependentPanel"
cp "$phasePanel/"*.json "$phasePanel/peer-cue.mjs" .
cp -aL "$phasePanel/source" source
cp "$expertIndependent/"{select-expert-live-holdout.mjs,prior-contact-phase-panel.json,prior-compact-panel.json} .
(cd "$expertIndependent";sha256sum -c expert-independent-panel-freeze.sha256;sha256sum -c expert-independent-live-freeze.sha256)
node select-expert-live-holdout.mjs
cmp observation-pause-holdout-panel.json "$expertIndependent/observation-pause-holdout-panel.json"
cmp observation-pause-holdout-selection.json "$expertIndependent/observation-pause-holdout-selection.json"
# New independent native live reliability judgments.
expertIndependentBase="$lab/expert-independent-native-v1/base"
expertIndependentLive="$lab/expert-independent-native-v1/live"
intStage "$expertIndependentBase" "$phaseLive"
cp "$expertIndependentPanel/observation-pause-holdout-panel.json" "$expertIndependent/expert-independent-baseline-run.mjs" .
node --check expert-independent-baseline-run.mjs
for i in 0 1;do replay node --max-old-space-size=4096 expert-independent-baseline-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld;done
intStage "$expertIndependentLive" "$expertLive"
cp "$expertIndependentPanel/observation-pause-holdout-panel.json" "$expertIndependent/expert-independent-live-run.mjs" .
node --check expert-independent-live-run.mjs
for i in 0 1;do
 replay node --max-old-space-size=4096 expert-independent-live-run.mjs "$i" admission-active observation-pause-holdout 900 shadow on active shadow physical active withheld multi active withheld
 replay node --max-old-space-size=4096 audit-sensory-expert-live-replay.mjs "expert-independent-replay-$i.json" "$expertIndependentBase/observation-pause-holdout-intervention-information-live-$i.json"
 compareArchive "expert-independent-replay-$i.json" "$expertIndependent/expert-independent-replay-$i.json"
 replay node --max-old-space-size=4096 audit-sensory-expert-live-parity.mjs "expert-independent-proof-$i.json" "observation-pause-holdout-sensory-expert-live-$i.json" "$expertIndependentBase/observation-pause-holdout-intervention-information-live-$i.json" "expert-independent-replay-$i.json"
 compareArchive "expert-independent-proof-$i.json" "$expertIndependent/expert-independent-proof-$i.json"
done
replay node --max-old-space-size=4096 audit-sensory-expert-judgment.mjs expert-independent-native-result.json "$expertIndependentBase/observation-pause-holdout-intervention-information-live-0.json" "$expertIndependentBase/observation-pause-holdout-intervention-information-live-1.json"
compareArchive expert-independent-native-result.json "$expertIndependent/expert-independent-native-result.json"

# First actual genuine context-disagreement, unchanged optional wait gate.
expertChoice="$intInfo/expert-disagreement-choice"
expertDisagreement="$lab/expert-disagreement-v1/fresh"
intStage "$expertDisagreement" "$compactLive"
intOverlay "$expertChoice"
cp "$expertChoice/learned-pause-native.patch" .
(cd source;patch --batch -p1 < ../learned-pause-native.patch)
node --check source/src/discovery.js
node --check expert-disagreement-run.mjs
for arm in adaptive base-only rank-withheld;do
 replay node --max-old-space-size=4096 expert-disagreement-run.mjs 0 admission-active observation-pause-holdout 300 shadow on active shadow physical active withheld multi active withheld "$arm"
done
replay node --max-old-space-size=4096 audit-expert-disagreement.mjs expert-disagreement-proof.json observation-pause-holdout-expert-disagreement-adaptive-0.json observation-pause-holdout-expert-disagreement-base-only-0.json observation-pause-holdout-expert-disagreement-rank-withheld-0.json "$compactLive/observation-pause-holdout-intervention-information-live-0.json" "$compactLive/expert-independent-compact.json"
compareArchive expert-disagreement-proof.json "$expertChoice/expert-disagreement-proof.json"



# No second actual pause in earlier shorter lives. Extended natural recurrence.
extCal="$lab/extended-pause-life-v1/calibration"
extPositive="$lab/extended-pause-life-v1/positive"
intStage "$extCal" "$intCal"
intOverlay "$repeatPause"
node --check extended-pause-calibration-run.mjs
replay node --max-old-space-size=4096 audit-repeat-pause-opportunities.mjs repeat-pause-opportunities.json "$intCal/peer-inquiry-holdout-intervention-pause-calibration-active-1.json" "$intPositive/observation-pause-holdout-intervention-pause-holdout-active-0.json"
compareArchive repeat-pause-opportunities.json "$repeatPause/repeat-pause-opportunities.json"
replay node --max-old-space-size=4096 extended-pause-calibration-run.mjs 1 admission-active peer-inquiry-holdout 1800 shadow on active shadow physical active withheld multi active withheld active
intStage "$extPositive" "$intPositive"
intOverlay "$repeatPause"
node --check extended-pause-positive-run.mjs
replay node --max-old-space-size=4096 extended-pause-positive-run.mjs 0 admission-active observation-pause-holdout 1800 shadow on active shadow physical active withheld multi active withheld active
replay node --max-old-space-size=4096 audit-extended-pause-prefix.mjs extended-pause-prefix-proof.json "$extCal/peer-inquiry-holdout-intervention-pause-calibration-active-1.json" "$intCal/peer-inquiry-holdout-intervention-pause-calibration-active-1.json" observation-pause-holdout-intervention-pause-holdout-active-0.json "$intPositive/observation-pause-holdout-intervention-pause-holdout-active-0.json"
compareArchive extended-pause-prefix-proof.json "$repeatPause/extended-pause-prefix-proof.json"
replay node --max-old-space-size=4096 audit-extended-repeat-pause.mjs extended-repeat-pause-proof.json "$extCal/peer-inquiry-holdout-intervention-pause-calibration-active-1.json" observation-pause-holdout-intervention-pause-holdout-active-0.json
compareArchive extended-repeat-pause-proof.json "$repeatPause/extended-repeat-pause-proof.json"
replay node --max-old-space-size=4096 describe-extended-life-opportunities.mjs extended-life-description.json "$extCal/peer-inquiry-holdout-intervention-pause-calibration-active-1.json" observation-pause-holdout-intervention-pause-holdout-active-0.json
compareArchive extended-life-description.json "$repeatPause/extended-life-description.json"


peerRouteEquivalence="$peerInquiryHoldout/route-equivalence"
mkdir -p "$lab/peer-current-route-witness-v1/fresh"
cd "$lab/peer-current-route-witness-v1/fresh"
cp "$lab/current-peer-holdout-v1/active/"*.mjs "$lab/current-peer-holdout-panel/peer-inquiry-holdout-panel.json" .
cp -aL "$lab/current-peer-holdout-v1/active/source" source
cp "$peerRouteEquivalence/"{PROTOCOL.md,peer-current-route-witness-run.mjs,audit-peer-route-witness-payment.mjs,audit-peer-route-equivalence.mjs,peer-route-equivalence-freeze.sha256} .
sha256sum -c peer-route-equivalence-freeze.sha256
cp "$spatialFamiliarity/inquiry-regulation/route-witness/research-paid-movement.js" source/src/
(cd source;patch -p1 < "$spatialFamiliarity/inquiry-regulation/paid-movement-observer.patch")
node --check peer-current-route-witness-run.mjs
node --check audit-peer-route-witness-payment.mjs
node --check audit-peer-route-equivalence.mjs
(cd "$peerRouteEquivalence";sha256sum -c results.sha256)
for arm in active withheld;do
 replay node peer-current-route-witness-run.mjs 1 admission-active peer-inquiry-holdout 300 shadow on active shadow physical active withheld multi active withheld "$arm"
 replay node --max-old-space-size=4096 audit-peer-route-witness-payment.mjs "payment-$arm.json" "peer-inquiry-holdout-peer-current-route-witness-$arm-1.json" "$lab/current-peer-holdout-v1/active/peer-inquiry-holdout-peer-current-inquiry-$arm-1.json"
 compareArchive "payment-$arm.json" "$peerRouteEquivalence/payment-$arm.json"
done
replay node audit-peer-route-equivalence.mjs peer-route-equivalence-result.json payment-active.json payment-withheld.json "$lab/current-peer-holdout-v1/active/current-peer-inquiry-holdout-result-1.json"
compareArchive peer-route-equivalence-result.json "$peerRouteEquivalence/peer-route-equivalence-result.json"


cd "$lab/joint-admission-v1/fresh"
(cd "$custodyConsequence";sha256sum -c calibration-results.sha256)
(cd "$portableJoint";sha256sum -c calibration-results.sha256)
(cd "$peerHeldAppearance";sha256sum -c calibration-results.sha256)
replay node test-native-custody-consequence.mjs generic-spatial-joint-admission-multi-0.json
replay node audit-custody-consequence.mjs custody-consequence-calibration.json generic-spatial-joint-admission-multi-0.json
replay bash -c 'gzip -dc "$1" | cmp - "$2"' _ "$custodyConsequence/custody-consequence-calibration.json.gz" custody-consequence-calibration.json
replay node audit-portable-joint-parity.mjs portable-joint-calibration.json generic-spatial-joint-admission-multi-0.json
replay cmp portable-joint-calibration.json "$portableJoint/portable-joint-calibration.json"
replay node audit-peer-new-held-appearance.mjs peer-held-appearance-calibration.json generic-spatial-joint-admission-multi-0.json
replay cmp peer-held-appearance-calibration.json "$peerHeldAppearance/peer-held-appearance-calibration.json"
replay node audit-peer-held-attention.mjs peer-held-attention-calibration.json peer-held-appearance-calibration.json generic-spatial-joint-admission-multi-0.json
replay cmp peer-held-attention-calibration.json "$peerHeldAppearance/peer-held-attention-calibration.json"
(cd "$contextConditioned";sha256sum -c calibration-results.sha256)
replay node audit-context-conditioned-custody.mjs context-conditioned-calibration.json generic-spatial-joint-admission-multi-0.json
compareArchive context-conditioned-calibration.json "$contextConditioned/context-conditioned-calibration.json"
plannedApproach="$spatialFamiliarity/inquiry-regulation/planned-approach"
mkdir -p "$lab/planned-approach"
cd "$lab/planned-approach"
cp "$plannedApproach/"*.mjs .
(cd "$plannedApproach";sha256sum -c planned-approach-freeze.sha256;sha256sum -c results.sha256)
node test-own-planned-approach-memory.mjs
node audit-planned-approach-history.mjs planned-approach-history.json "$spatialFamiliarity/inquiry-regulation/route-witness/paid-route-witness-result.json"
cmp planned-approach-history.json "$plannedApproach/planned-approach-history.json"
freshRoute="$plannedApproach/fresh-native"
mkdir -p "$lab/fresh-route-witness-v1/fresh"
cd "$lab/fresh-route-witness-v1/fresh"
cp "$lab/joint-fresh-v1/fresh/"*.mjs "$lab/joint-fresh-v1/fresh/joint-fresh-panel.json" .
cp -aL "$lab/joint-fresh-v1/fresh/source" source
cp "$freshRoute/"*.mjs "$plannedApproach/"{own-planned-approach-memory.mjs,audit-planned-approach-history.mjs} .
(cd "$freshRoute";sha256sum -c fresh-route-witness-freeze.sha256)
cp "$spatialFamiliarity/inquiry-regulation/route-witness/research-paid-movement.js" source/src/
(cd source;patch -p1 < "$spatialFamiliarity/inquiry-regulation/paid-movement-observer.patch")
node --check fresh-route-witness-run.mjs
node --check audit-fresh-paid-movement.mjs
node --check audit-fresh-route-witness.mjs
(cd "$freshRoute";sha256sum -c results.sha256)
replay node fresh-route-witness-run.mjs 1 admission-active joint-fresh 600 shadow on active shadow physical active withheld multi withheld
replay node --max-old-space-size=4096 audit-fresh-paid-movement.mjs fresh-paid-movement-result.json joint-fresh-fresh-route-witness-withheld-1.json "$lab/joint-fresh-v1/fresh/joint-fresh-joint-fresh-withheld-1.json"
compareArchive fresh-paid-movement-result.json "$freshRoute/fresh-paid-movement-result.json"
replay node audit-fresh-route-witness.mjs fresh-route-witness-result.json joint-fresh-fresh-route-witness-withheld-1.json fresh-paid-movement-result.json
compareArchive fresh-route-witness-result.json "$freshRoute/fresh-route-witness-result.json"
replay node audit-planned-approach-history.mjs fresh-planned-approach-history.json fresh-route-witness-result.json
compareArchive fresh-planned-approach-history.json "$freshRoute/fresh-planned-approach-history.json"
cp "$spatialFamiliarity/inquiry-regulation/own-inquiry-route-regulation.mjs" .
cp "$freshRoute/"{audit-fresh-movement-regulation-opportunity.mjs,audit-fresh-paid-goal-followthrough.mjs} .
replay node audit-fresh-movement-regulation-opportunity.mjs fresh-movement-regulation-opportunity.json joint-fresh-fresh-route-witness-withheld-1.json fresh-paid-movement-result.json
compareArchive fresh-movement-regulation-opportunity.json "$freshRoute/fresh-movement-regulation-opportunity.json"
replay node audit-fresh-paid-goal-followthrough.mjs fresh-paid-goal-followthrough.json joint-fresh-fresh-route-witness-withheld-1.json fresh-paid-movement-result.json fresh-movement-regulation-opportunity.json "$lab/joint-fresh-v1/fresh/joint-fresh-joint-fresh-withheld-1.json"
compareArchive fresh-paid-goal-followthrough.json "$freshRoute/fresh-paid-goal-followthrough.json"
routeAppraisal="$plannedApproach/route-appraisal"
cp "$routeAppraisal/"*.mjs .
(cd "$routeAppraisal";sha256sum -c route-appraisal-freeze.sha256;sha256sum -c results.sha256)
cp "$repo/dna/experimental/functional-appraisal.mjs" .
node test-own-paid-route-appraisal.mjs
replay node audit-own-paid-route-appraisal.mjs fresh-route-appraisal.json fresh-paid-movement-result.json joint-fresh-fresh-route-witness-withheld-1.json fresh-planned-approach-history.json
compareArchive fresh-route-appraisal.json "$routeAppraisal/fresh-route-appraisal.json"
replay node audit-optional-route-regulation-opportunity.mjs fresh-route-regulation-opportunity.json joint-fresh-fresh-route-witness-withheld-1.json fresh-paid-movement-result.json fresh-planned-approach-history.json fresh-route-appraisal.json
compareArchive fresh-route-regulation-opportunity.json "$routeAppraisal/fresh-route-regulation-opportunity.json"
cmp "$portableJoint/own-evidence-dominance.mjs" "$repo/dna/experimental/own-evidence-dominance.mjs"
cmp "$plannedApproach/own-planned-approach-memory.mjs" "$repo/dna/experimental/own-planned-approach-memory.mjs"
cd "$lab/broad-repetition-v1/fresh"
inquiryRegulation="$spatialFamiliarity/inquiry-regulation"
mkdir -p "$lab/inquiry-regulation-v1/fresh"
cd "$lab/inquiry-regulation-v1/fresh"
cp "$lab/broad-repetition-v1/fresh/"*.mjs "$lab/broad-repetition-v1/fresh/generic-spatial-panel.json" .
cp -aL "$lab/broad-repetition-v1/fresh/source" source
cp "$inquiryRegulation/"{own-inquiry-route-regulation.mjs,test-own-inquiry-route-regulation.mjs,research-paid-movement.js,test-paid-movement-observer.mjs,paid-movement-observer.patch,paid-movement-native.test.mjs,paid-movement-run.mjs,audit-paid-movement.mjs,inquiry-regulation-freeze.sha256} .
sha256sum -c inquiry-regulation-freeze.sha256
node test-own-inquiry-route-regulation.mjs
node test-paid-movement-observer.mjs
cp research-paid-movement.js source/src/
cp paid-movement-native.test.mjs source/tests/
(cd source;patch -p1 < ../paid-movement-observer.patch)
node --test source/tests/paid-movement-native.test.mjs
node --check paid-movement-run.mjs
node --check audit-paid-movement.mjs
cp "$inquiryRegulation/"{audit-movement-regulation-opportunity.mjs,movement-opportunity-freeze.sha256} .
sha256sum -c movement-opportunity-freeze.sha256
(cd "$inquiryRegulation";sha256sum -c results.sha256)
replay node paid-movement-run.mjs 0 admission-withheld generic-spatial 360 shadow on active shadow physical active withheld multi
replay node --max-old-space-size=4096 audit-paid-movement.mjs paid-movement-live-result.json generic-spatial-paid-movement-multi-0.json "$lab/broad-repetition-v1/fresh/generic-spatial-broad-repetition-multi-0.json"
replay cmp paid-movement-live-result.json "$inquiryRegulation/paid-movement-live-result.json"
replay node audit-movement-regulation-opportunity.mjs movement-regulation-opportunity.json generic-spatial-paid-movement-multi-0.json paid-movement-live-result.json
replay cmp movement-regulation-opportunity.json "$inquiryRegulation/movement-regulation-opportunity.json"
cp "$inquiryRegulation/"{audit-paid-goal-followthrough.mjs,paid-goal-followthrough-freeze.sha256} .
sha256sum -c paid-goal-followthrough-freeze.sha256
replay node --max-old-space-size=3072 audit-paid-goal-followthrough.mjs paid-goal-followthrough.json generic-spatial-paid-movement-multi-0.json paid-movement-live-result.json movement-regulation-opportunity.json "$lab/broad-repetition-v1/fresh/generic-spatial-broad-repetition-multi-0.json"
replay cmp paid-goal-followthrough.json "$inquiryRegulation/paid-goal-followthrough.json"
routeWitness="$inquiryRegulation/route-witness"
mkdir -p "$lab/paid-route-witness-v1/fresh"
cd "$lab/paid-route-witness-v1/fresh"
cp "$lab/inquiry-regulation-v1/fresh/"*.mjs "$lab/inquiry-regulation-v1/fresh/generic-spatial-panel.json" .
cp -aL "$lab/inquiry-regulation-v1/fresh/source" source
cp "$routeWitness/"{research-paid-movement.js,paid-route-witness-native.test.mjs,audit-paid-route-witness.mjs,route-witness-freeze.sha256} .
sha256sum -c route-witness-freeze.sha256
cp research-paid-movement.js source/src/
cp paid-route-witness-native.test.mjs source/tests/
node --test source/tests/paid-route-witness-native.test.mjs
node --check audit-paid-route-witness.mjs
(cd "$routeWitness";sha256sum -c results.sha256)
replay node paid-movement-run.mjs 0 admission-withheld generic-spatial 360 shadow on active shadow physical active withheld multi
replay node --max-old-space-size=4096 audit-paid-movement.mjs paid-route-payment-result.json generic-spatial-paid-movement-multi-0.json "$lab/broad-repetition-v1/fresh/generic-spatial-broad-repetition-multi-0.json"
replay cmp paid-route-payment-result.json "$routeWitness/paid-route-payment-result.json"
replay node audit-paid-route-witness.mjs paid-route-witness-result.json generic-spatial-paid-movement-multi-0.json paid-route-payment-result.json "$inquiryRegulation/paid-movement-live-result.json" "$inquiryRegulation/movement-regulation-opportunity.json"
replay cmp paid-route-witness-result.json "$routeWitness/paid-route-witness-result.json"
cd "$lab/broad-repetition-v1/fresh"
cmp own-location-inquiry-history.mjs "$repo/dna/experimental/own-location-inquiry-history.mjs"
cmp own-ambient-axis-transfer.mjs "$repo/dna/experimental/own-ambient-axis-transfer.mjs"
diverseAmbient="$integrated/diverse-ambient"
mkdir -p "$lab/diverse-ambient-v1/fresh"
cd "$lab/diverse-ambient-v1/fresh"
cp "$lab/diverse-need-v1/fresh/"*.mjs "$lab/diverse-need-v1/fresh/diverse-need-panel.json" .
cp -aL "$lab/diverse-need-v1/fresh/source" source
cp "$diverseAmbient/"*.mjs "$diverseAmbient/"*.sha256 .
sha256sum -c diverse-ambient-freeze.sha256
sha256sum -c diverse-ambient-audit-freeze.sha256
node --check diverse-ambient-run.mjs
node test-own-ambient-persistence.mjs
node test-own-ambient-effect.mjs
(cd "$diverseAmbient";sha256sum -c results.sha256)
for arm in fixed feedback;do
 replay node diverse-ambient-run.mjs 0 admission-withheld diverse-need 3600 shadow on active shadow physical "$arm" withheld
done
replay node --max-old-space-size=6144 audit-diverse-ambient.mjs diverse-need-adaptive-ambient-feedback-0.json diverse-need-adaptive-ambient-fixed-0.json "$lab/diverse-need-v1/fresh/diverse-need-need-judgment-withheld-0.json" diverse-ambient-result.json
replay cmp diverse-ambient-result.json "$diverseAmbient/diverse-ambient-result.json"
replay node --max-old-space-size=6144 audit-adaptive-ambient-intervals.mjs diverse-need-adaptive-ambient-feedback-0.json diverse-need-adaptive-ambient-fixed-0.json diverse-ambient-result.json diverse-ambient-intervals.json
replay cmp diverse-ambient-intervals.json "$diverseAmbient/diverse-ambient-intervals.json"
gestureProbe="$integrated/gesture-contingency"
mkdir -p "$lab/gesture-probe-v1/fresh"
cd "$lab/gesture-probe-v1/fresh"
cp "$lab/third-mobile-v1/fresh/"*.mjs "$lab/third-mobile-v1/fresh/third-mobile-panel.json" .
cp -aL "$lab/third-mobile-v1/fresh/source" source
cp "$gestureProbe/"{gesture-probe-run.mjs,gesture-probe-freeze.sha256,social-contingency-memory.mjs,test-social-contingency-memory.mjs,audit-gesture-contingency.mjs,social-contingency-freeze.sha256} .
sha256sum -c gesture-probe-freeze.sha256
sha256sum -c social-contingency-freeze.sha256
node --check gesture-probe-run.mjs
node --check audit-gesture-contingency.mjs
node test-social-contingency-memory.mjs
movementAwareness="$integrated/movement-awareness"
cp "$movementAwareness/"*.mjs "$movementAwareness/visual-range-freeze.sha256" .
sha256sum -c visual-range-freeze.sha256
node test-visual-range-memory.mjs
(cd "$gestureProbe";sha256sum -c results.sha256)
(cd "$movementAwareness";sha256sum -c results.sha256)
for i in 0 1;do
 replay node gesture-probe-run.mjs "$i" admission-withheld third-mobile 1440 shadow on active shadow physical active withheld
 replay node audit-gesture-contingency.mjs "gesture-contingency-$i.json" "third-mobile-gesture-probe-withheld-$i.json"
 replay cmp "gesture-contingency-$i.json" "$gestureProbe/gesture-contingency-$i.json"
 replay node audit-visual-range-memory.mjs "visual-range-$i.json" co-visible "third-mobile-gesture-probe-withheld-$i.json"
 replay cmp "visual-range-$i.json" "$movementAwareness/visual-range-$i.json"
 for job in mobile-visible-signal-audit audit-mobile-admission audit-social-lifetime audit-goal-interruptions audit-compound-own-procedures audit-deferred-own-goal audit-natural-nourishment-reuse audit-body-route-opportunity;do
  replay node "$job.mjs" "$job-$i.json" "third-mobile-gesture-probe-withheld-$i.json"
 done
done
replay node compact-long-life.mjs gesture-original-parity.json ".|0" ".|1"
replay cmp gesture-original-parity.json "$gestureProbe/gesture-original-parity.json"
replay cmp gesture-original-parity.json "$mobileRich/third-mobile/third-mobile-compact.json"
transformationProbe="$integrated/observable-replacement"
mkdir -p "$lab/transformation-probe-v1/fresh"
cd "$lab/transformation-probe-v1/fresh"
cp "$lab/third-mobile-v1/fresh/"*.mjs "$lab/third-mobile-v1/fresh/third-mobile-panel.json" .
cp -aL "$lab/third-mobile-v1/fresh/source" source
cp "$transformationProbe/"{transformation-probe-run.mjs,transformation-probe-freeze.sha256,observed-replacement.mjs,test-observed-replacement.mjs,audit-transformation-probe.mjs,observed-replacement-freeze.sha256} .
sha256sum -c transformation-probe-freeze.sha256
sha256sum -c observed-replacement-freeze.sha256
node --check transformation-probe-run.mjs
node --check audit-transformation-probe.mjs
node test-observed-replacement.mjs
cp "$transformationProbe/"{visual-identity-motion,continuous-observed-replacement,test-visual-identity-motion,audit-continuous-transformation,persistent-observed-replacement,audit-persistent-transformation,test-persistent-replacement,verify-third-social-prefix}.mjs "$transformationProbe/continuous-replacement-freeze.sha256" .
cp "$movementAwareness/"*.mjs .
sha256sum -c continuous-replacement-freeze.sha256
node test-visual-identity-motion.mjs
node test-persistent-replacement.mjs
(cd "$transformationProbe";sha256sum -c results.sha256)
replay node transformation-probe-run.mjs 1 admission-withheld third-mobile 900 shadow on active shadow physical active withheld
replay node verify-third-social-prefix.mjs "$lab/gesture-probe-v1/fresh/third-mobile-gesture-probe-withheld-1.json" third-mobile-transformation-probe-withheld-1.json transformation-prefix.json
replay cmp transformation-prefix.json "$transformationProbe/transformation-prefix.json"
for model in transformation-probe continuous-transformation persistent-transformation;do
 case "$model" in transformation-probe) result=transformation-result;; *) result="$model-result";;esac
 replay node "audit-$model.mjs" third-mobile-transformation-probe-withheld-1.json "$result.json"
 replay cmp "$result.json" "$transformationProbe/$result.json"
done
for mode in co-visible local;do
 replay node audit-visual-range-memory.mjs "visual-range-$mode.json" "$mode" third-mobile-transformation-probe-withheld-1.json
 replay cmp "visual-range-$mode.json" "$movementAwareness/visual-range-$mode.json"
done
mkdir -p "$lab/transformation-holdout-v1/fresh"
cd "$lab/transformation-holdout-v1/fresh"
cp "$lab/diverse-need-v1/fresh/"*.mjs "$lab/diverse-need-v1/fresh/diverse-need-panel.json" .
cp -aL "$lab/diverse-need-v1/fresh/source" source
cp "$transformationProbe/"*.mjs "$transformationProbe/"{transformation-holdout-freeze,continuous-replacement-freeze}.sha256 .
sha256sum -c transformation-holdout-freeze.sha256
sha256sum -c continuous-replacement-freeze.sha256
node --check transformation-holdout-run.mjs
cp "$transformationProbe/holdout-audit-freeze.sha256" .
sha256sum -c holdout-audit-freeze.sha256
(cd "$transformationProbe/holdout";sha256sum -c results.sha256)
for i in 0 1;do
 replay node transformation-holdout-run.mjs "$i" admission-withheld diverse-need 1440 shadow on active shadow physical active withheld
 for model in immediate continuous persistent;do
  case "$model" in persistent) audit=audit-persistent-transformation;; *) audit="audit-$model-holdout";;esac
  replay node "$audit.mjs" "diverse-need-transformation-probe-withheld-$i.json" "holdout-$model-$i.json"
  replay cmp "holdout-$model-$i.json" "$transformationProbe/holdout/holdout-$model-$i.json"
 done
 replay node verify-transformation-holdout-prefix.mjs "$lab/diverse-need-v1/fresh/diverse-need-need-judgment-withheld-$i.json" "diverse-need-transformation-probe-withheld-$i.json" "holdout-prefix-$i.json"
 replay cmp "holdout-prefix-$i.json" "$transformationProbe/holdout/holdout-prefix-$i.json"
done

adaptiveAmbient="$integrated/adaptive-ambient"
mkdir -p "$lab/adaptive-ambient-v1/fresh"
cd "$lab/adaptive-ambient-v1/fresh"
cp "$lab/thermal-choice-v1/fresh/"*.mjs "$lab/thermal-choice-v1/fresh/"*panel.json .
cp -aL "$lab/thermal-choice-v1/fresh/source" source
cp "$adaptiveAmbient/"*.mjs "$adaptiveAmbient/"*.sha256 .
sha256sum -c adaptive-ambient-freeze.sha256
sha256sum -c adaptive-ambient-audit-freeze.sha256
node test-own-ambient-persistence.mjs
node test-own-ambient-effect.mjs
cmp own-ambient-effect.mjs "$ambientEffect/own-ambient-effect.mjs"
cmp own-ambient-effect.mjs "$repo/dna/experimental/own-ambient-effect.mjs"
cmp own-ambient-persistence.mjs "$repo/dna/experimental/own-ambient-persistence.mjs"
sha256sum -c adaptive-ambient-intervals-freeze.sha256
(cd "$adaptiveAmbient";sha256sum -c results.sha256)
replay node adaptive-ambient-run.mjs 1 admission-withheld prepared-holdout 3600 shadow on active shadow physical feedback
replay node adaptive-ambient-run.mjs 1 admission-withheld prepared-holdout 3600 shadow on active shadow physical fixed
replay node audit-adaptive-ambient.mjs prepared-holdout-adaptive-ambient-feedback-1.json prepared-holdout-adaptive-ambient-fixed-1.json "$lab/thermal-choice-v1/fresh/prepared-holdout-thermal-choice-active-1.json" adaptive-ambient-results.json
replay cmp adaptive-ambient-results.json "$adaptiveAmbient/adaptive-ambient-results.json"
replay node audit-adaptive-ambient-intervals.mjs prepared-holdout-adaptive-ambient-feedback-1.json prepared-holdout-adaptive-ambient-fixed-1.json adaptive-ambient-results.json adaptive-ambient-intervals.json
replay cmp adaptive-ambient-intervals.json "$adaptiveAmbient/adaptive-ambient-intervals.json"

if [ "$prepare_only" = 1 ];then printf "Source-only lab prepared: %s\n" "$lab";fi
