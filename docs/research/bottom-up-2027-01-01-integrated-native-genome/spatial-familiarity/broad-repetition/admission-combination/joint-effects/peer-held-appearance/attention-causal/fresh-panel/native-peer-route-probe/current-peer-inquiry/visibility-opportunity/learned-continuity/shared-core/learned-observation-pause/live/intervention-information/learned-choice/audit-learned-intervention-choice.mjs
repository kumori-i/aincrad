import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnInterventionInformationMemory} from './own-intervention-information.mjs';
import {chooseLearnedInterventionAlternative} from './choose-learned-intervention-alternative.mjs';
const [active,withheld,without,baseline]=process.argv.slice(3,7).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;
const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const arms=[active,withheld,without],q=active.interventionChoices[0];eq(q.actor,'aster');eq(q.t,12670);
const {t,scope,v,result}=q;const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries','locationFrames','noveltyQueries','noveltyDecisions','ownSelectionRecords','spatialQueries','spatialRoutes','jointChoices','peerAppearanceObserved','peerAppearanceSelections','appraisalEvents','peerRouteQueries','peerRouteCounts','moves'];
for(const d of arms){eq(d.site,baseline.site);eq(d.plannedSeconds,360);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.interventionChoices.length,1);eq(d.interventionChoices[0].v,v);eq(d.interventionChoices[0].result,result);eq(d.interventionChoices[0].without.reason,'no-comparable-dominant-native-choice');}
for(const f of fields)eq(withheld[f],without[f],f);
for(const f of ['visibilityLive','observedChangeLive','interventionLive'])eq(withheld[f],without[f],f);
const prefix={};for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','peerRouteQueries','appraisalEvents']){const pred=x=>Number.isFinite(x.t)&&x.t<t&&(f!=='contacts'||x.endTick<t);const x=active[f].filter(pred);for(const d of [withheld,without,baseline])eq(x,d[f].filter(pred),f);prefix[f]=hash(x);}
const r=baseline.interventionLive.find(x=>x.scope.actor===q.actor);
const pre=r.records.filter(x=>x.horizon===120&&x.record.recognizedTick<t).map(x=>x.record);
const m=createOwnInterventionInformationMemory(scope,120,(_,x)=>x);
for(const h of pre)eq(m.receive(h).reason,'retained-own-completed-intervention');
const ctx=v.forecasts.find(x=>x.action===v.base.action.type).estimate.context;
for(const f of v.forecasts)eq(m.predict({...scope,t,observed:true,source:pre.at(-1).source,action:f.action,context:ctx}),f.estimate);
eq(chooseLearnedInterventionAlternative(scope,v,(_,x)=>x),result);
eq(result.choice,v.choices[result.index]);eq(result.comparison.level,'coarse');eq(v.effectSupport.find(x=>x.index===0).positive,false);eq(v.effectSupport.find(x=>x.index===result.index).positive,false);
// Native world UUID is intentionally new for each run: don't hash it as
// learned behavior. All other final state is retained/compared.
const normalizedFinal=d=>d.final.map(x=>({...x,discovery:{...x.discovery,changeMemory:{...x.discovery.changeMemory,worldId:'<native-world-id>'}}}));
eq(normalizedFinal(withheld),normalizedFinal(without));
const controlBaselinePrefix={};
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','peerRouteQueries','appraisalEvents']){
 const pred=x=>Number.isFinite(x.t)&&x.t<21600&&(f!=='contacts'||x.endTick<21600);
 const x=withheld[f].filter(pred);eq(x,baseline[f].filter(pred),f+' control vs original baseline');
 controlBaselinePrefix[f]=hash(x);
}
const outcomes=[];
for(const d of arms){const c=d.interventionChoices[0],go=d===active;eq(c.activate,go);eq(c.actual,go?result.choice.action:v.base.action);const d0=d.decisions.find(x=>x.actor===q.actor&&x.t===t);eq(d0.action,c.actual);
 const contact=d.contacts.find(x=>x.actorId===q.actor&&x.t===t);eq(contact.request,c.actual);eq(contact.dispatch.admitted,true);eq(contact.completion.token,contact.begin.token);eq(contact.completion.request,c.actual);ok(contact.endTick>=t+120);const p=d.interventionLive.find(x=>x.scope.actor===q.actor),rs=p.records.filter(x=>x.horizon===120&&x.record.decisionTick===t);eq(rs.length,1);const r=rs[0].record;eq(r.recognizedTick,contact.endTick);eq(r.action,c.actual.type);eq(r.elapsedActionSeconds,contact.completion.result.durationSeconds);eq(r.completionCode,contact.completion.result.code);eq(r.completeWindow,true);
 const w=d.observedChangeLive.find(x=>x.scope.actor===q.actor).witnesses.filter(w=>w.end>t&&w.end<=t+120);eq(r.eventOccurred,w.length>0);
 const end=normalizedFinal(d);outcomes.push({arm:d.choiceArm??(go?'active':d===withheld?'withheld':'no-action-history'),action:c.actual,completion:r.completionCode,elapsed:r.elapsedActionSeconds,witnesses:w,physicalResult:contact.completion.result,record:r,finalHash:hash(end)});}
eq(outcomes[1].witnesses,outcomes[2].witnesses);eq(outcomes[1].physicalResult,outcomes[2].physicalResult);
const report={checks,authority:false,seed:active.site.ecologySeed,gate:{t,actor:q.actor,historyCount:pre.length,comparison:result.comparison},controlsIdenticalFullOrdinaryFields:fields.length,priorHashes:prefix,controlBaselinePrefix,priorActionRecordsHash:hash(pre),outcomes,additionalWitness:outcomes[0].witnesses.length>outcomes[1].witnesses.length,elapsedDifferenceSeconds:outcomes[1].elapsed-outcomes[0].elapsed};
fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
