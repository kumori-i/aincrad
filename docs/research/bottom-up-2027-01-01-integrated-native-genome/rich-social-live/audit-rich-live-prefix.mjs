import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const [live,long]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p))),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=x=>{a.ok(x);checks++;};
eq(live.site,long.site);ok([180,1680].includes(live.plannedSeconds));eq(long.plannedSeconds,3600);ok(live.seconds<=long.seconds+1e-8);const cutoff=Math.round(live.seconds*60);
for(const d of [live,long]){eq(d.residueArm,'on');eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);}
eq(live.thermalArm,long.thermalArm);eq(live.capacityArm,long.capacityArm);eq(live.preparedArm,long.preparedArm);
const prefix={};for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','thermalOffers','thermalQueries','thermalDecisions','thermalReceipts','recessFrames','recessTransitions','recessForecasts','noChangeObservations','capacityOffers','preparedOffers','preparedEvents']){
 const at=x=>x.endTick??x.t??x.observedAt??x.q?.t;
 const short=live[f],past=long[f].filter(x=>Number.isFinite(at(x))&&at(x)<=cutoff);
 ok(short.every(x=>Number.isFinite(at(x))&&at(x)<=cutoff));eq(short,past,f);prefix[f]=hash(short);
}
eq(live.appraisalEvents,long.appraisalEvents.filter(x=>x.at<=live.seconds+1e-8));prefix.appraisalEvents=hash(live.appraisalEvents);
let evidence;
if(live.bindingReports){
 const offline=JSON.parse(fs.readFileSync('rich-custody-identity-results.json')).out.find(x=>x.seed===live.site.ecologySeed&&x.arm===live.thermalArm);
 const expected=offline.rows.filter(x=>x.h.t<=cutoff).map(({h,recognition,result})=>({h,recognition,result,record:result.record??null}));
 eq(live.bindingReports,expected,'actual live binding and storage');
 for(const [k,v] of Object.entries(live.bindingStats)){const s=JSON.parse(k);eq(v,expected.filter(x=>x.record?.actor===s.actor&&x.record.session===s.session&&x.record.epoch===s.epoch&&x.record.scene===s.scene).map(x=>x.record));}
 evidence={bindingReports:live.bindingReports,bindingStats:live.bindingStats};
}else{
 const stats=Object.fromEntries(Object.entries(live.contrastStats).map(([actor,v])=>[actor,v.stats]));
 evidence={observations:live.contrastObservations.length,calibrations:live.contrastCalibrations.length,stats};
}
const result={checks,seed:live.site.ecologySeed,seconds:live.seconds,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),lastBodyHash:hash(live.bodySamples.filter(x=>x.t===cutoff)),...evidence,policyChanged:false};
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({seed:result.seed,seconds:result.seconds,prefixFields:result.prefixFields,checks:result.checks,bindings:result.bindingReports?.filter(x=>x.record).length,observations:result.observations}));
