import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './native-prediction-port.mjs';import {observedCustodyChoice} from './observed-custody-choice.mjs';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),same=(x,y)=>key(x)===key(y),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t;
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations'];
// bindingReports contain h.t rather than top-level t.
const ft=(f,x)=>f==='bindingReports'?x.h.t:tick(x);
function audit(d){
 eq(d.plannedSeconds,1440);eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);
 const qs=d.socialQueries.filter(x=>x.reason==='eligible');ok(qs.length<=1);const results=[];
 for(const q of qs){
  eq(observedCustodyChoice(q.scope,q.entry,q.observations,q.prior,q.hist,false),q.social);
  const r=q.social.hypothesis;
  const stored=d.bindingReports.find(b=>b.record?.actor===r.actor&&b.record?.t===r.t&&b.record?.source===r.source);
  ok(stored&&r.t<q.t);eq(stored.record,r);
  const own=d.contacts.filter(c=>c.actorId===q.actor&&c.endTick<q.t).map(c=>attest(q.actor,c)).filter(x=>x&&x.session===q.scope.session&&x.epoch===q.scope.epoch&&x.scene===q.scope.scene);
  eq(own,q.prior);eq(d.decisions.filter(x=>x.actor===q.actor&&x.epoch===q.scope.epoch&&x.t<q.t),q.hist);
  const p=d.proposals.find(x=>x.t===q.t&&x.actor===q.actor);ok(p?.proposal.kind==='social-custody-choice');
  eq(p.actual,d.socialArm==='active'?q.social.choice.action:q.social.base.action);
  const menu=d.menus.find(x=>x.t===q.t&&x.view.actor===q.actor);ok(menu&&menu.actualMatch);
  eq(menu.actual,p.actual);eq(menu.trace.selected,d.socialArm==='active'?q.social.index:0);eq(menu.need,'understanding');
  const reqs=d.rows.filter(x=>x.t===q.t&&x.actorId===q.actor&&x.row.kind==='request'&&same(x.row.request,p.actual));
  ok(reqs.length===1);
  const row=reqs[0].row,receipt=d.rows.filter(x=>x.actorId===q.actor&&same(x.row.token,row.token));
  const dis=receipt.find(x=>x.row.kind==='dispatch-return'),end=receipt.find(x=>x.row.kind==='completion');
  ok(dis);if(end){eq(end.row.request,row.request);ok(end.t>=q.t);}
  const technical=d.contacts.find(c=>c.actorId===q.actor&&c.t===q.t&&same(c.request,p.actual)),paid=technical?attest(q.actor,technical):null;
  const allAfter=d.contacts.filter(c=>c.actorId===q.actor&&c.t>=q.t).map(c=>({c,r:attest(q.actor,c)})).filter(x=>x.r&&x.r.cue===q.social.cue&&x.r.session===q.scope.session&&x.r.epoch===q.scope.epoch&&x.r.scene===q.scope.scene);
  const first=allAfter.find(x=>x.r.effect==='custody-acquired');
  results.push({q,p:{actual:p.actual,selected:p.selected},receipt:{admitted:dis.row.admitted,threw:dis.row.threw,result:end?.row.result??null},paid,firstOwnCustody:first?{t:first.c.t,at:first.r.at,motor:first.r.motor,target:first.r.target,event:first.r.event}:null,attemptsBeforeCustody:allAfter.filter(x=>!first||x.c.t<=first.c.t).length});
 }
 return {arm:d.socialArm,counts:d.socialCounts,seconds:d.seconds,bindings:d.bindingReports.filter(x=>x.record).length,results,actors:d.final.map(n=>({actor:n.id,body:d.bodySamples.filter(x=>x.actor===n.id).at(-1)?.body}))};
}
const files=process.argv.slice(3),pairs=[];
ok(files.length%2===0);
for(let i=0;i<files.length;i+=2){
 const active=JSON.parse(fs.readFileSync(files[i])),withheld=JSON.parse(fs.readFileSync(files[i+1]));eq(active.site,withheld.site);eq(active.socialArm,'active');eq(withheld.socialArm,'withheld');
 const arm=[audit(active),audit(withheld)],first=arm[0].results[0],other=arm[1].results[0],prefix={};
 if(first){
  ok(other,'own-only matched gate');eq(first.q,other.q);eq(first.p.actual,first.q.social.choice.action);eq(other.p.actual,other.q.social.base.action);ok(!same(first.p.actual,other.p.actual));
 }else eq(other,undefined);
 for(const f of fields){const x=first?active[f].filter(r=>ft(f,r)<first.q.t):active[f],y=first?withheld[f].filter(r=>ft(f,r)<first.q.t):withheld[f];eq(x,y,f);prefix[f]=hash(x);}
 const ae=first?active.appraisalEvents.filter(x=>x.at<first.q.entry.at):active.appraisalEvents,we=first?withheld.appraisalEvents.filter(x=>x.at<first.q.entry.at):withheld.appraisalEvents;eq(ae,we);prefix.appraisalEvents=hash(ae);
 if(!first){eq(active.ecologyValidation,withheld.ecologyValidation);eq(active.seconds,withheld.seconds);eq(active.socialQueries,withheld.socialQueries);for(const n of active.final){const p=withheld.final.find(x=>x.id===n.id);for(const f of ['epoch','position','physiology','inventory'])eq(n[f],p[f],f);}}
 pairs.push({seed:active.site.ecologySeed,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),arm});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,pairs,scope:'one first eligible intervention per matched pair, no target/time supplied, no label from peer private receipts; all-life own receipt veto and all existing own-only proposals preserved'},null,2)+'\n');
console.log(JSON.stringify(pairs.map(p=>({seed:p.seed,prefixFields:p.prefixFields,arms:p.arm.map(x=>({arm:x.arm,counts:x.counts,bindings:x.bindings,results:x.results.map(r=>({actor:r.q.actor,at:r.q.entry.at,target:r.q.social.target,prior:r.q.social.hypothesis,actual:r.p.actual,paid:r.paid?.effect,receipt:r.receipt.result?.code,firstOwnCustody:r.firstOwnCustody,attempts:r.attemptsBeforeCustody}))}))})),null,2));
