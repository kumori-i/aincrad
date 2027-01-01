import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {needMatchedHeldSample} from './need-matched-held-sample.mjs';import {attest} from './native-prediction-port.mjs';import {ownSampleHistory} from './own-sample-history.mjs';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),same=(x,y)=>key(x)===key(y),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t;
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries'];
const ft=(f,x)=>f==='bindingReports'?x.h.t:tick(x);
function audit(d){
 eq(d.plannedSeconds,3600);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.sampleArm,'multi');
 const qs=d.needQueries.filter(x=>x.reason==='eligible');ok(qs.length<=1);const results=[];
 for(const q of qs){
  const chains=d.chainReceipts.filter(x=>x.t<q.t&&x.record.actor===q.actor&&x.record.session===q.scope.session&&x.record.epoch===q.scope.epoch&&x.record.scene===q.scope.scene).map(x=>x.record);
  const own=d.contacts.filter(c=>c.actorId===q.actor&&c.endTick<q.t).map(c=>attest(q.actor,c)).filter(x=>x&&x.session===q.scope.session&&x.epoch===q.scope.epoch&&x.scene===q.scope.scene);
  eq(q.chains,chains);eq(q.priorOwn,own);eq(needMatchedHeldSample(q.scope,q.entry,chains,own,false),q.z);
  // Both sides of the learned comparison refer to distinct prior actual
  // recognized bodily chains, independently link native feedback identities.
  for(const r of [...q.z.otherRelief,...q.z.support.flatMap(x=>x.rows)]){
   const y=d.authenticBodyFeedback.find(x=>x.actor===q.actor&&x.epoch===q.scope.epoch&&x.authentic&&x.feedback.id===r.feedbackId&&x.feedback.ingestionId===r.ingestionId&&x.feedback.actionId===r.secondEvent&&x.t<q.t);
   ok(y,'earlier native own body feedback');eq(y.feedback.effect,r.effect);
  }
  const p=d.proposals.find(x=>x.t===q.t&&x.actor===q.actor);ok(p?.proposal.kind==='need-matched-held-sample');eq(p.actual,d.needArm==='active'?q.z.choice.action:q.z.base.action);
  const m=d.menus.find(x=>x.t===q.t&&x.view.actor===q.actor);ok(m?.actualMatch);eq(m.actual,p.actual);eq(m.trace.selected,d.needArm==='active'?q.z.index:0);
  const req=d.rows.filter(x=>x.actorId===q.actor&&x.t===q.t&&x.row.kind==='request');ok(req.length===1);
  const chain=d.rows.filter(x=>x.actorId===q.actor&&same(x.row.token,req[0].row.token)),dis=chain.find(x=>x.row.kind==='dispatch-return'),end=chain.find(x=>x.row.kind==='completion');ok(dis);if(dis.row.admitted)eq(dis.row.normalizedRequest,p.actual);else ok(dis.row.synchronousCompletion&&end&&end.row.link==='exact-active-or-synchronous-request');if(end)eq(end.row.request,p.actual);
  const samples=[];
  for(const x of d.rows.filter(x=>x.actorId===q.actor&&x.t>=q.t&&x.row.kind==='dispatch-return'&&x.row.normalizedRequest?.type==='sample'&&x.row.token.session===q.scope.session&&x.row.token.epoch===q.scope.epoch)){
   const rs=d.rows.filter(y=>y.actorId===q.actor&&same(y.row.token,x.row.token)),rq=rs.find(y=>y.row.kind==='request'),cr=rs.find(y=>y.row.kind==='completion')?.row;
   if(!rq||rq.row.start.scene!==q.scope.scene)continue;
   const sample=ownSampleHistory(q.scope,rq.t+1,d).find(y=>y.t===rq.t&&y.target===x.row.normalizedRequest.targetId);if(sample?.cue!==q.z.cue)continue;
   const ingestion=cr?.result?.ingestionId,transfer=ingestion?d.digestiveTransfers.filter(y=>y.event.actorId===q.actor&&y.event.target===sample.target&&y.event.ingestion?.ingestionId===ingestion&&y.event.ingestion.ok):[];
   const feedback=ingestion?d.authenticBodyFeedback.filter(y=>y.actor===q.actor&&y.epoch===q.scope.epoch&&y.authentic&&y.feedback.ingestionId===ingestion&&y.feedback.actionId===cr.eventId):[];
   const paid=!!(x.row.admitted&&!x.row.threw&&cr?.result?.ok&&cr.result.code==='SWALLOWED'&&cr.result.durationSeconds>0&&transfer.length===1&&transfer[0].event.portion.massGrams>0);
   samples.push({target:sample.target,t:rq.t,at:rq.row.start.at,sampledAt:cr?.end.at,paid,code:cr?.result?.code,feedback:feedback.map(y=>({t:y.t,effect:y.feedback.effect,hunger:y.feedback.hunger,energy:y.feedback.energy,thirst:y.feedback.thirst})),transfer:transfer[0]?.event.portion??null});
  }
  results.push({q,actual:p.actual,receipt:{admitted:dis.row.admitted,result:end?.row.result??null,paid:!!(dis.row.admitted&&end?.row.result?.durationSeconds>0)},samples,firstPaid:samples.find(x=>x.paid)??null,firstRelevant:samples.find(x=>x.paid&&x.feedback.some(f=>q.z.needs.some(n=>f[n]==='easing')))??null});
 }
 return {arm:d.needArm,counts:d.needCounts,seconds:d.seconds,socialGates:d.sampleQueries.filter(x=>x.reason==='eligible').length,results,actors:d.final.map(n=>({actor:n.id,body:d.bodySamples.filter(x=>x.actor===n.id).at(-1)?.body}))};
}
const files=process.argv.slice(3),pairs=[];ok(files.length%2===0);
for(let i=0;i<files.length;i+=2){
 const active=JSON.parse(fs.readFileSync(files[i])),withheld=JSON.parse(fs.readFileSync(files[i+1]));eq(active.site,withheld.site);eq(active.needArm,'active');eq(withheld.needArm,'withheld');
 const arm=[audit(active),audit(withheld)],first=arm[0].results[0],other=arm[1].results[0],prefix={};
 if(first){ok(other);eq(first.q,other.q);ok(!same(first.actual,other.actual));}else eq(other,undefined);
 for(const f of fields){const x=first?active[f].filter(r=>ft(f,r)<first.q.t):active[f],y=first?withheld[f].filter(r=>ft(f,r)<first.q.t):withheld[f];eq(x,y,f);prefix[f]=hash(x);}
 const ae=first?active.appraisalEvents.filter(x=>x.at<first.q.entry.at):active.appraisalEvents,we=first?withheld.appraisalEvents.filter(x=>x.at<first.q.entry.at):withheld.appraisalEvents;eq(ae,we);prefix.appraisalEvents=hash(ae);
 if(!first){eq(active.ecologyValidation,withheld.ecologyValidation);eq(active.seconds,withheld.seconds);for(const n of active.final){const p=withheld.final.find(x=>x.id===n.id);for(const f of ['epoch','position','physiology','inventory'])eq(n[f],p[f],f);}}
 pairs.push({seed:active.site.ecologySeed,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),arm});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,pairs,authority:'one first native eligible need-conditioned held sample, all prior own and social ranks/body safety preserved'},null,2)+'\n');
console.log(JSON.stringify(pairs.map(p=>({seed:p.seed,prefixFields:p.prefixFields,arm:p.arm.map(x=>({arm:x.arm,counts:x.counts,socialGates:x.socialGates,results:x.results.map(r=>({actor:r.q.actor,at:r.q.entry.at,needs:r.q.z.needs,base:r.q.z.base.action,choice:r.q.z.choice.action,actual:r.actual,receipt:r.receipt,firstPaid:r.firstPaid?.sampledAt,firstRelevant:r.firstRelevant?.sampledAt}))}))})),null,2));
