import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const [d,b,...proofs]=process.argv.slice(3).map(x=>JSON.parse(fs.readFileSync(x)));let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
eq(d.site,b.site);eq(d.plannedSeconds,b.plannedSeconds);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries','locationFrames','noveltyQueries','noveltyDecisions','ownSelectionRecords','spatialQueries','spatialRoutes','jointChoices','peerAppearanceObserved','peerAppearanceSelections','appraisalEvents','peerRouteQueries','peerRouteCounts','moves'];
const digests={};for(const f of fields){eq(d[f],b[f],f);digests[f]=hash(d[f]);}
for(const f of ['visibilityLive','observedChangeLive','interventionLive'])eq(d[f],b[f],f);
const summary=[];
for(const proof of proofs){const site=proof.out.find(x=>x.seed===d.site.ecologySeed&&x.seconds===d.plannedSeconds);ok(site);
 const h=proof.config.windowTicks,ports=d.placeSensoryLive.filter(x=>x.horizon===h);
 for(const p of site.actors){const group=ports.filter(x=>x.scope.actor===p.actor);ok(group.length>0);
 const completed=group.flatMap(x=>x.completed).sort((a,b)=>a.recognizedTick-b.recognizedTick);
 const entries=group.flatMap(x=>x.entryForecasts).sort((a,b)=>a.t-b.t),menus=group.flatMap(x=>x.menuForecasts).sort((a,b)=>a.t-b.t);
 eq(hash(completed),p.completedHash,'actual completed personally visible exposure');eq(entries,p.entryForecasts,'actual place-entry forecasts');eq(menus,p.menuForecasts,'actual menu predictions');
 summary.push({actor:p.actor,horizon:h,completed:completed.length,entryForecasts:entries.length,menuForecasts:menus.length,completedHash:hash(completed),entriesHash:hash(entries),menusHash:hash(menus)});
 }
}
const result={checks,seed:d.site.ecologySeed,seconds:d.plannedSeconds,ordinaryFields:fields.length,ordinaryHash:hash(digests),identicalEarlierPrivateMemories:true,authority:false,summary};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
