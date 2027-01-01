import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {observedSampleInquiry} from './observed-sample-inquiry.mjs';import {attest} from './native-prediction-port.mjs';import {cue} from './peer-cue.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),same=(x,y)=>key(x)===key(y),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t;
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations'];
const ft=(f,x)=>f==='bindingReports'?x.h.t:tick(x);
function ownVisualCue(d,actor,epoch,scene,target,t){
 const observations=[];
 for(const m of d.menus.filter(m=>m.view.actor===actor&&m.view.epoch===epoch&&m.view.scene===scene&&m.t<=t))for(const o of m.view.objects.filter(o=>o.id===target))if(cue(o))observations.push({t:m.t,cue:cue(o)});
 for(const c of d.contacts.filter(c=>c.actorId===actor&&c.start.epoch===epoch&&c.start.scene===scene&&c.endTick<=t)){
  for(const o of c.start.objects.filter(o=>o.id===target))if(cue(o))observations.push({t:c.t,cue:cue(o)});
  const p=classifyTypedOutcome(actor,c);if(p.ok)for(const o of [p.evidence.sourceAfter,p.evidence.successor].filter(o=>o?.id===target&&cue(o)))observations.push({t:c.endTick,cue:cue(o)});
 }
 return observations.sort((a,b)=>a.t-b.t).at(-1)?.cue??null;
}
function audit(d){
 eq(d.plannedSeconds,480);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const qs=d.sampleQueries.filter(x=>x.reason==='eligible');ok(qs.length<=1);const results=[];
 for(const q of qs){
  eq(observedSampleInquiry(q.scope,q.entry,q.ws,q.chains,q.samples,q.priorOwn,false),q.sample);
  const w=q.sample.observation,seen=d.expressionWitnesses.find(x=>x.actor===w.actor&&x.peer===w.peer&&x.sourceTarget===w.sourceTarget&&x.sourceCue===w.sourceCue&&x.t===w.t&&x.at===w.at);
  ok(seen&&w.t<q.t&&w.sourceTarget!==q.sample.target);
  const own=d.contacts.filter(c=>c.actorId===q.actor&&c.endTick<q.t).map(c=>attest(q.actor,c)).filter(x=>x&&x.session===q.scope.session&&x.epoch===q.scope.epoch&&x.scene===q.scope.scene);
  eq(own,q.priorOwn);eq(q.chains,d.chainReceipts.filter(x=>x.t<q.t&&x.record.actor===q.actor&&x.record.session===q.scope.session&&x.record.epoch===q.scope.epoch&&x.record.scene===q.scope.scene).map(x=>x.record));
  const priorSamples=d.rows.filter(x=>x.actorId===q.actor&&x.t<q.t&&x.row.kind==='request'&&x.row.token.session===q.scope.session&&x.row.token.epoch===q.scope.epoch&&x.row.start.scene===q.scope.scene&&x.row.request?.type==='sample').map(x=>({actor:q.actor,session:q.scope.session,epoch:q.scope.epoch,scene:q.scope.scene,t:x.t,target:x.row.request.targetId,cue:ownVisualCue(d,q.actor,q.scope.epoch,q.scope.scene,x.row.request.targetId,x.t)}));
  eq(q.samples,priorSamples);
  const p=d.proposals.find(x=>x.t===q.t&&x.actor===q.actor);ok(p?.proposal.kind==='observed-sample-inquiry');eq(p.actual,d.sampleArm==='active'?q.sample.choice.action:q.sample.base.action);
  const menu=d.menus.find(x=>x.t===q.t&&x.view.actor===q.actor);ok(menu?.actualMatch);eq(menu.actual,p.actual);eq(menu.trace.selected,d.sampleArm==='active'?q.sample.index:0);
  const req=d.rows.filter(x=>x.t===q.t&&x.actorId===q.actor&&x.row.kind==='request'&&same(x.row.request,p.actual));ok(req.length===1);
  const rs=d.rows.filter(x=>x.actorId===q.actor&&same(x.row.token,req[0].row.token)),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');ok(dis);if(end){eq(end.row.request,req[0].row.request);ok(end.t>=q.t);}
  // Find every subsequent actual paid sample of this visible appearance;
  // validate independent transfer plus native bodily feedback, not merely
  // the agent's decision or a claimed intent.
  const samples=[];
  for(const x of d.rows.filter(x=>x.actorId===q.actor&&x.t>=q.t&&x.row.kind==='request'&&x.row.request?.type==='sample'&&x.row.token.session===q.scope.session&&x.row.token.epoch===q.scope.epoch&&x.row.start.scene===q.scope.scene)){
   const r=x.row,k=ownVisualCue(d,q.actor,q.scope.epoch,q.scope.scene,r.request.targetId,x.t);
   if(k!==q.sample.cue)continue;
   const chain=d.rows.filter(y=>y.actorId===q.actor&&same(y.row.token,r.token)),dispatch=chain.find(y=>y.row.kind==='dispatch-return'),completion=chain.find(y=>y.row.kind==='completion');
   const cr=completion?.row,ingestion=cr?.result?.ingestionId??null;
   const transfer=ingestion?d.digestiveTransfers.filter(y=>y.event.actorId===q.actor&&y.event.target===r.request.targetId&&y.event.ingestion?.ingestionId===ingestion&&y.t===completion.t):[];
   const feedback=ingestion?d.authenticBodyFeedback.filter(y=>y.actor===q.actor&&y.epoch===q.scope.epoch&&y.authentic&&y.feedback.ingestionId===ingestion&&y.feedback.actionId===cr.eventId).map(y=>({t:y.t,feedback:y.feedback})):[];
   const paid=!!(dispatch?.row.admitted&&!dispatch.row.threw&&cr?.result?.ok&&cr.result.code==='SWALLOWED'&&cr.result.durationSeconds>0&&transfer.length===1&&transfer[0].event.ingestion.ok===true&&transfer[0].event.portion.massGrams>0);
   samples.push({t:x.t,at:r.start.at,target:r.request.targetId,cue:k,admitted:dispatch?.row.admitted??false,code:cr?.result?.code??null,paid,ingestion,sampledAt:cr?.end.at??null,portion:transfer[0]?.event.portion??null,feedback});
  }
  results.push({q,p:{actual:p.actual,selected:p.selected},receipt:{admitted:dis.row.admitted,result:end?.row.result??null},samples,firstPaid:samples.find(x=>x.paid)??null,firstSustained:samples.find(x=>x.paid&&x.feedback.some(y=>y.feedback.effect==='sustained'&&y.feedback.hunger==='easing'&&y.feedback.energy==='easing'))??null});
 }
 return {arm:d.sampleArm,counts:d.sampleCounts,seconds:d.seconds,results,actors:d.final.map(n=>({actor:n.id,body:d.bodySamples.filter(x=>x.actor===n.id).at(-1)?.body}))};
}
const files=process.argv.slice(3),pairs=[];
ok(files.length%3===0);
for(let i=0;i<files.length;i+=3){
 const active=JSON.parse(fs.readFileSync(files[i])),withheld=JSON.parse(fs.readFileSync(files[i+1])),old=JSON.parse(fs.readFileSync(files[i+2]));eq(active.site,withheld.site);eq(active.site,old.site);eq(active.sampleArm,'active');eq(withheld.sampleArm,'withheld');
 const arm=[audit(active),audit(withheld)],first=arm[0].results[0],other=arm[1].results[0],prefix={};
 if(first){ok(other);eq(first.q,other.q);ok(!same(first.p.actual,other.p.actual));}else eq(other,undefined);
 const cutoff=Math.round(withheld.seconds*60);
 for(const f of fields){
  const x=first?active[f].filter(r=>ft(f,r)<first.q.t):active[f],y=first?withheld[f].filter(r=>ft(f,r)<first.q.t):withheld[f];
  eq(x,y,f);prefix[f]=hash(x);
  // Existing withheld arm should preserve all ordinary prior behavior
  // except new shadow proposal and prepared query logging at sole gate.
  if(!['proposals','preparedEvents','preparedOffers'].includes(f)){eq(withheld[f],old[f].filter(z=>Number.isFinite(ft(f,z))&&ft(f,z)<=cutoff),f+' frozen ordinary full prefix');}
 }
 const ae=first?active.appraisalEvents.filter(x=>x.at<first.q.entry.at):active.appraisalEvents,we=first?withheld.appraisalEvents.filter(x=>x.at<first.q.entry.at):withheld.appraisalEvents;eq(ae,we);prefix.appraisalEvents=hash(ae);
 eq(withheld.appraisalEvents,old.appraisalEvents.filter(x=>x.at<=withheld.seconds+1e-8));
 pairs.push({seed:active.site.ecologySeed,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),arm});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,pairs,scope:'one first visible peer sample-guided optional personal inquiry vs withheld; paid transfer/feedback independently verified; no peer bodily benefit assumed'},null,2)+'\n');
console.log(JSON.stringify(pairs.map(p=>({seed:p.seed,prefixFields:p.prefixFields,arm:p.arm.map(x=>({arm:x.arm,counts:x.counts,results:x.results.map(r=>({actor:r.q.actor,at:r.q.entry.at,actual:r.p.actual,receipt:r.receipt.result?.code,firstPaid:r.firstPaid,firstSustained:r.firstSustained}))}))})),null,2));
