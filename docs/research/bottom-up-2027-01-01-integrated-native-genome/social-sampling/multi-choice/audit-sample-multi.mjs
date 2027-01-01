import {ownSampleHistory} from './own-sample-history.mjs';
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
 eq(d.plannedSeconds,1200);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const qs=d.sampleQueries.filter(x=>x.reason==='eligible');ok(qs.length<=64);ok(new Set(qs.map(x=>key([x.scope,x.sample.cue]))).size===qs.length);const results=[];
 for(const recorded of qs){
  // The live trace's witness ring was referenced rather than copied.
  // Reconstruct the exact prior observer-visible prefix from immutable
  // native witness records, never the subsequent mutated ring.
  const priorWs=d.expressionWitnesses.filter(w=>w.actor===recorded.actor&&w.t<recorded.t&&w.at<recorded.entry.at).flatMap(w=>{const f=d.frames.findLast(x=>x.actor===w.actor&&x.t<=w.t),token=d.rows.findLast(x=>x.actorId===w.actor&&x.t<=w.t)?.row.token;return f&&token&&f.epoch===recorded.scope.epoch&&f.scene===recorded.scope.scene&&token.session===recorded.scope.session?[{...recorded.scope,peer:w.peer,sourceTarget:w.sourceTarget,sourceCue:w.sourceCue,t:w.t,at:w.at,provenance:'visible-peer-sample'}]:[]}).slice(-64);
  const q={...recorded,ws:priorWs};
  eq(observedSampleInquiry(q.scope,q.entry,q.ws,q.chains,q.samples,q.priorOwn,false),q.sample);
  const w=q.sample.observation,seen=d.expressionWitnesses.find(x=>x.actor===w.actor&&x.peer===w.peer&&x.sourceTarget===w.sourceTarget&&x.sourceCue===w.sourceCue&&x.t===w.t&&x.at===w.at);
  ok(seen&&w.t<q.t&&w.sourceTarget!==q.sample.target);
  const own=d.contacts.filter(c=>c.actorId===q.actor&&c.endTick<q.t).map(c=>attest(q.actor,c)).filter(x=>x&&x.session===q.scope.session&&x.epoch===q.scope.epoch&&x.scene===q.scope.scene);
  eq(own,q.priorOwn);eq(q.chains,d.chainReceipts.filter(x=>x.t<q.t&&x.record.actor===q.actor&&x.record.session===q.scope.session&&x.record.epoch===q.scope.epoch&&x.record.scene===q.scope.scene).map(x=>x.record));
  eq(q.samples,ownSampleHistory(q.scope,q.t,d));
  const p=d.proposals.find(x=>x.t===q.t&&x.actor===q.actor);ok(p?.proposal.kind==='observed-sample-inquiry');eq(p.actual,d.sampleArm!=='withheld'?q.sample.choice.action:q.sample.base.action);
  const menu=d.menus.find(x=>x.t===q.t&&x.view.actor===q.actor);ok(menu?.actualMatch);eq(menu.actual,p.actual);eq(menu.trace.selected,d.sampleArm!=='withheld'?q.sample.index:0);
  const req=d.rows.filter(x=>x.t===q.t&&x.actorId===q.actor&&x.row.kind==='request');ok(req.length===1);
  const rs=d.rows.filter(x=>x.actorId===q.actor&&same(x.row.token,req[0].row.token)),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');ok(dis);if(dis.row.admitted)eq(dis.row.normalizedRequest,p.actual);else {ok(dis.row.synchronousCompletion&&end&&end.row.link==='exact-active-or-synchronous-request','unadmitted comparator must have exact synchronous receipt');}if(end){eq(end.row.request,p.actual);ok(end.t>=q.t);}
  // Canonical normalized dispatch and linked request/completion; the raw
  // request row intentionally has no action field.
  const samples=[];
  for(const dispatch of d.rows.filter(x=>x.actorId===q.actor&&x.t>=q.t&&x.row.kind==='dispatch-return'&&x.row.normalizedRequest?.type==='sample'&&x.row.token.session===q.scope.session&&x.row.token.epoch===q.scope.epoch)){
   const action=dispatch.row.normalizedRequest,chain=d.rows.filter(y=>y.actorId===q.actor&&same(y.row.token,dispatch.row.token)),request=chain.find(y=>y.row.kind==='request'),completion=chain.find(y=>y.row.kind==='completion');
   if(!request||request.row.start.scene!==q.scope.scene)continue;
   const k=ownVisualCue(d,q.actor,q.scope.epoch,q.scope.scene,action.targetId,request.t);if(k!==q.sample.cue)continue;
   const cr=completion?.row,ingestion=cr?.result?.ingestionId??null;
   if(cr)eq(cr.request,action);
   const transfer=ingestion?d.digestiveTransfers.filter(y=>y.event.actorId===q.actor&&y.event.target===action.targetId&&y.event.ingestion?.ingestionId===ingestion&&y.t===completion.t):[];
   const feedback=ingestion?d.authenticBodyFeedback.filter(y=>y.actor===q.actor&&y.epoch===q.scope.epoch&&y.authentic&&y.feedback.ingestionId===ingestion&&y.feedback.actionId===cr.eventId).map(y=>({t:y.t,feedback:y.feedback})):[];
   const paid=!!(dispatch.row.admitted&&!dispatch.row.threw&&cr?.result?.ok&&cr.result.code==='SWALLOWED'&&cr.result.durationSeconds>0&&transfer.length===1&&transfer[0].event.ingestion.ok===true&&transfer[0].event.portion.massGrams>0);
   samples.push({t:request.t,at:request.row.start.at,target:action.targetId,cue:k,admitted:dispatch.row.admitted??false,code:cr?.result?.code??null,paid,ingestion,sampledAt:cr?.end.at??null,portion:transfer[0]?.event.portion??null,feedback});
  }
  results.push({q,p:{actual:p.actual,selected:p.selected},receipt:{admitted:dis.row.admitted,result:end?.row.result??null,admittedPaidAttempt:dis.row.admitted&&end?.row.result?.durationSeconds>0,successful:!!end?.row.result?.ok},samples,firstPaid:samples.find(x=>x.paid)??null,firstSustained:samples.find(x=>x.paid&&x.feedback.some(y=>y.feedback.effect==='sustained'&&y.feedback.hunger==='easing'&&y.feedback.energy==='easing'))??null});
 }
 return {arm:d.sampleArm,counts:d.sampleCounts,seconds:d.seconds,results,actors:d.final.map(n=>({actor:n.id,body:d.bodySamples.filter(x=>x.actor===n.id).at(-1)?.body}))};
}

function comparePrefix(a,b,before){
 const fieldsHash={};
 for(const f of fields){const ax=a[f].filter(r=>ft(f,r)<before.t),bx=b[f].filter(r=>ft(f,r)<before.t);eq(ax,bx,f);fieldsHash[f]=hash(ax);}
 const ae=a.appraisalEvents.filter(x=>x.at<before.entry.at),be=b.appraisalEvents.filter(x=>x.at<before.entry.at);eq(ae,be);fieldsHash.appraisalEvents=hash(ae);
 return {fields:Object.keys(fieldsHash).length,hash:hash(fieldsHash)};
}
function counterpart(d,q){
 const m=d.menus.find(x=>x.t===q.t&&x.view.actor===q.actor);ok(m?.actualMatch);eq(m.actual,q.sample.base.action);eq(m.trace.selected,0);
 const req=d.rows.filter(x=>x.t===q.t&&x.actorId===q.actor&&x.row.kind==='request');ok(req.length===1);
 const rs=d.rows.filter(x=>x.actorId===q.actor&&same(x.row.token,req[0].row.token)),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');ok(dis);if(dis.row.admitted)eq(dis.row.normalizedRequest,m.actual);else ok(dis.row.synchronousCompletion&&end&&end.row.link==='exact-active-or-synchronous-request');
 if(end)eq(end.row.request,m.actual);
 const samples=[];
 for(const dispatch of d.rows.filter(x=>x.actorId===q.actor&&x.t>=q.t&&x.row.kind==='dispatch-return'&&x.row.normalizedRequest?.type==='sample'&&x.row.token.session===q.scope.session&&x.row.token.epoch===q.scope.epoch)){
  const action=dispatch.row.normalizedRequest,chain=d.rows.filter(y=>y.actorId===q.actor&&same(y.row.token,dispatch.row.token)),request=chain.find(y=>y.row.kind==='request'),completion=chain.find(y=>y.row.kind==='completion');
  if(!request||request.row.start.scene!==q.scope.scene||ownVisualCue(d,q.actor,q.scope.epoch,q.scope.scene,action.targetId,request.t)!==q.sample.cue)continue;
  const cr=completion?.row,ingestion=cr?.result?.ingestionId??null;
  const transfer=ingestion?d.digestiveTransfers.filter(y=>y.event.actorId===q.actor&&y.event.target===action.targetId&&y.event.ingestion?.ingestionId===ingestion&&y.t===completion.t):[];
  const feedback=ingestion?d.authenticBodyFeedback.filter(y=>y.actor===q.actor&&y.epoch===q.scope.epoch&&y.authentic&&y.feedback.ingestionId===ingestion&&y.feedback.actionId===cr.eventId):[];
  const paid=!!(dispatch.row.admitted&&!dispatch.row.threw&&cr?.result?.ok&&cr.result.code==='SWALLOWED'&&cr.result.durationSeconds>0&&transfer.length===1&&transfer[0].event.ingestion.ok===true&&transfer[0].event.portion.massGrams>0);
  if(paid)samples.push({t:request.t,at:request.row.start.at,target:action.targetId,sampledAt:cr.end.at,portion:transfer[0].event.portion,feedback});
 }
 return {actual:m.actual,receipt:{admitted:dis.row.admitted,result:end?.row.result??null,admittedPaidAttempt:dis.row.admitted&&end?.row.result?.durationSeconds>0,successful:!!end?.row.result?.ok},firstPaid:samples[0]??null};
}
const files=process.argv.slice(3),pairs=[];ok(files.length%3===0);
for(let i=0;i<files.length;i+=3){
 const multi=JSON.parse(fs.readFileSync(files[i])),single=JSON.parse(fs.readFileSync(files[i+1])),withheld=JSON.parse(fs.readFileSync(files[i+2]));
 eq(multi.site,single.site);eq(multi.site,withheld.site);eq(multi.sampleArm,'multi');eq(single.sampleArm,'single');eq(withheld.sampleArm,'withheld');
 const arms=[audit(multi),audit(single),audit(withheld)];
 ok(arms[1].results.length<=1);
 const first=arms[0].results[0],sFirst=arms[1].results[0],wFirst=arms[2].results[0];
 let firstPrefix=null,secondPrefix=null,secondCounterpart=null;
 if(first){ok(sFirst&&wFirst);eq(first.q,sFirst.q);eq(first.q,wFirst.q);firstPrefix=comparePrefix(multi,withheld,first.q);comparePrefix(multi,single,first.q);}
 else {eq(sFirst,undefined);eq(wFirst,undefined);}
 const second=arms[0].results[1];
 if(second){ok(first);secondPrefix=comparePrefix(multi,single,second.q);secondCounterpart=counterpart(single,second.q);}
 else if(first){for(const f of fields)eq(multi[f],single[f],f+' multi/single same with no additional gate');eq(multi.appraisalEvents,single.appraisalEvents);}
 pairs.push({seed:multi.site.ecologySeed,firstPrefix,secondPrefix,secondCounterpart,arms});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,pairs,scope:'one actual independently unknown cue per actor/scope; compare first to withheld and second to same first-active single-gate arm; no causal attribution after later trajectories diverge'},null,2)+'\n');
console.log(JSON.stringify(pairs.map(p=>({seed:p.seed,firstPrefix:p.firstPrefix,secondPrefix:p.secondPrefix,secondCounterpart:p.secondCounterpart,arms:p.arms.map(x=>({arm:x.arm,counts:x.counts,gates:x.results.map(r=>({actor:r.q.actor,t:r.q.t,at:r.q.entry.at,cue:r.q.sample.cue,receipt:r.receipt,firstPaid:r.firstPaid?.sampledAt,firstSustained:r.firstSustained?.sampledAt}))}))})),null,2));
