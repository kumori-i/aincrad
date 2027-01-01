import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const [j,old]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p))),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex'),c=j.rows.find(x=>x.row.kind==='completion'&&x.row.result?.code==='piece_displaced');
a.deepEqual(j.site,old.site);a.equal(j.seconds,old.seconds);a.equal(j.proofDiagnostics.length,0);let checks=3;
const cutoff=c?.t??Infinity,prefix={};
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals']){
 const before=x=> (x.endTick??x.t??x.observedAt??x.q?.t)<cutoff;const xs=j[f].filter(before),ys=old[f].filter(before);
 a.deepEqual(xs,ys,f);checks++;prefix[f]=hash(xs);
}
const t=c?.row.end.at??Infinity;
a.deepEqual(j.appraisalEvents.filter(x=>x.at<t),old.appraisalEvents.filter(x=>x.at<t));checks++;
let first=null;
if(c){const other=old.rows.find(x=>x.t===c.t&&x.actorId===c.actorId&&x.row.kind==='completion'&&key(x.row.token)===key(c.row.token));a.ok(other);a.deepEqual(c.row.request,other.row.request);a.deepEqual(c.row.end,other.row.end);a.equal(other.row.result.code,'object_struck');a.ok(!other.row.result.resultObjectId&&!other.row.result.materialId);checks+=5;first={actor:c.actorId,t:c.t,at:c.row.end.at,request:c.row.request,old:other.row.result,new:c.row.result};}
const result={checks,prefixFields:Object.keys(prefix).length+1,prefixHash:hash(prefix),first};
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
