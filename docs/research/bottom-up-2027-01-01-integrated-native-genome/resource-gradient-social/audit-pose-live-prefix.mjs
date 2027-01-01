import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const [live,long]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p))),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=x=>{a.ok(x);checks++;};
eq(live.site,long.site);eq(live.plannedSeconds,960);eq(long.plannedSeconds,1920);ok(live.seconds<=long.seconds+1e-8);const cutoff=Math.round(live.seconds*60);
eq(live.residueArm,'on');eq(long.residueArm,'on');eq(live.ecologyValidation.accepted,true);eq(long.ecologyValidation.accepted,true);eq(live.proofDiagnostics.length,0);eq(long.proofDiagnostics.length,0);
const prefix={};for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback']){
 const at=x=>x.endTick??x.t??x.observedAt??x.q?.t;
 const short=live[f],past=long[f].filter(x=>Number.isFinite(at(x))&&at(x)<=cutoff);
 ok(short.every(x=>Number.isFinite(at(x))&&at(x)<=cutoff));eq(short,past,f);prefix[f]=hash(short);
}
eq(live.appraisalEvents,long.appraisalEvents.filter(x=>x.at<=live.seconds+1e-8));prefix.appraisalEvents=hash(live.appraisalEvents);
const stats=Object.fromEntries(Object.entries(live.contrastStats).map(([actor,v])=>[actor,v.stats]));
const out={checks,seed:live.site.ecologySeed,seconds:live.seconds,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),lastBodyHash:hash(live.bodySamples.filter(x=>x.t===cutoff)),observations:live.contrastObservations.length,calibrations:live.contrastCalibrations.length,stats,policyChanged:false};fs.writeFileSync(process.argv[4],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
