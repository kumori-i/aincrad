import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),s=read(process.argv[2]),j=read(process.argv[3]),cutoff=960*60;
a.equal(j.seconds,1440);a.equal(s.seconds,960);a.deepEqual(j.site,s.site);a.equal(j.proofDiagnostics.length,0);a.equal(s.proofDiagnostics.length,0);let checks=5;const prefix={};
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals']){
 const xs=j[f].filter(x=>(x.endTick??x.t??x.observedAt??x.q?.t)<=cutoff);a.deepEqual(xs,s[f],f);checks++;prefix[f]=hash(xs);
}
a.deepEqual(j.appraisalEvents.filter(e=>e.at<=960+1e-8),s.appraisalEvents);checks++;
for(const p of j.proposals){a.equal(p.selected,0);a.deepEqual(p.actual,p.base.action);checks+=2;}
const result={checks,prefixFields:Object.keys(prefix).length+1,prefixHash:hash(prefix),prefixSeconds:960};
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
