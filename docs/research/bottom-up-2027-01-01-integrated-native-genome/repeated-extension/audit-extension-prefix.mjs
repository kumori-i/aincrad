import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),s=read('../native-repeated-source/fresh/repeated-admission-withheld-0.json'),j=read('fresh/repeated-extension-0.json'),cutoff=960*60;
let checks=0;a.equal(j.seconds,1440);a.deepEqual(j.site,s.site);a.equal(j.proofDiagnostics.length,0);checks+=3;const prefix={};
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals']){
 const xs=j[f].filter(x=>(x.endTick??x.t??x.observedAt??x.q?.t)<=cutoff);a.deepEqual(xs,s[f],f);checks++;prefix[f]=hash(xs);
}
a.deepEqual(j.appraisalEvents.filter(e=>e.at<=960+1e-8),s.appraisalEvents);checks++;
for(const p of j.proposals){a.equal(p.selected,0);a.deepEqual(p.actual,p.base.action);checks+=2;}
const pending=j.chainReceipts.filter(x=>x.record.actor==='aster'&&x.record.firstEvent===633&&x.record.outputTarget==='object:755');const out={checks,prefixFields:Object.keys(prefix).length+1,prefixHash:hash(prefix),pending,lateDecisions:j.decisions.filter(d=>d.t>cutoff).length,lateContacts:j.contacts.filter(c=>c.t>cutoff).length,final:j.bodySamples.filter(b=>b.t===1440*60).map(b=>({actor:b.actor,body:b.body,epoch:b.epoch,lifecycle:b.lifecycle}))};
fs.writeFileSync('extension-prefix-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
