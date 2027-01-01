import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),same=(x,y)=>key(x)===key(y),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,ft=(f,x)=>f==='bindingReports'?x.h.t:tick(x);
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries'];
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const [full,retain,forget]=process.argv.slice(2,5).map(x=>JSON.parse(fs.readFileSync(x)));
eq(full.site,retain.site);eq(retain.site,forget.site);eq(retain.purposeArm,'retain');eq(forget.purposeArm,'forget');eq(full.plannedSeconds,3600);eq(retain.plannedSeconds,forget.plannedSeconds);ok([750,960].includes(retain.plannedSeconds));const H=retain.plannedSeconds*60;
for(const d of [full,retain,forget]){eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.needArm,'withheld');}
const prefix=(x,y,t,at)=>{const s={};for(const f of fields){const xx=x[f].filter(r=>ft(f,r)<=t),yy=y[f].filter(r=>ft(f,r)<=t);eq(xx,yy,f+' prefix');s[f]={n:xx.length,hash:hash(xx)};}const xx=x.appraisalEvents.filter(r=>r.at<=at),yy=y.appraisalEvents.filter(r=>r.at<=at);eq(xx,yy);s.appraisalEvents={n:xx.length,hash:hash(xx)};return {fields:Object.keys(s).length,records:Object.values(s).reduce((n,x)=>n+x.n,0),hash:hash(s)};};
const originalPrefix=prefix(full,retain,H,retain.seconds);
ok(retain.purposeEvents.length<=1);eq(retain.purposeEvents.length,forget.purposeEvents.length);
let gate=null,matched=null,arms=[];
if(retain.purposeEvents.length){
 const r=retain.purposeEvents[0],f=forget.purposeEvents[0];eq(r.after,r.before);eq(f.after,null);eq({...r,after:null},f);eq(r.unchanged,true);eq(f.unchanged,true);
 matched=prefix(retain,forget,r.t,r.at);gate={...r,prior:r.prior.map(x=>({actor:x.actor,sourceTarget:x.sourceTarget,recognitionEvent:x.recognitionEvent,recognizedAt:x.recognizedAt}))};
 const care=r.rest??r.drink;ok(care.completion.result.ok);ok(care.completion.request.type==='rest'||care.completion.request.type==='drink');
 for(const d of [retain,forget]){
  const g=d.purposeEvents[0],sameRun=z=>z?.run?.techniqueId===g.before.techniqueId&&z.run.startedAt===g.before.startedAt;
  for(const p of g.prior)ok(d.chainReceipts.some(x=>x.t<g.t&&same(x.record,p)));
  function receipt(s){let rq=d.rows.filter(x=>x.actorId===g.actor&&x.t===s.t&&x.row.kind==='request'&&x.row.token.session===g.scope.session&&x.row.token.epoch===g.scope.epoch);if(rq.length!==1)return null;const rs=d.rows.filter(x=>x.actorId===g.actor&&same(x.row.token,rq[0].row.token)),di=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');if(!di||!end)return null;eq(end.row.request,s.action);if(di.row.admitted)eq(di.row.normalizedRequest,s.action);return{admitted:di.row.admitted,code:end.row.result?.code,ok:end.row.result?.ok,paid:!!(di.row.admitted&&!di.row.threw&&end.row.result?.durationSeconds>0),event:end.row.eventId,endAt:end.row.end.at,target:end.row.request.targetId,ingestion:end.row.result.ingestionId??null};}
  const ds=d.goalSnapshots.filter(z=>z.actor===g.actor&&z.epoch===g.scope.epoch&&z.scene===g.scope.scene&&z.phase==='decision'&&z.t>g.t);
  const decisions=ds.slice(0,12).map(z=>({t:z.t,at:z.at,need:z.need,action:z.action,run:z.run,retained:sameRun(z),receipt:receipt(z)}));
  const samples=[];let firstAnyPaidSample=null;for(const z of ds.filter(z=>z.action.type==='sample')){
   const p=receipt(z);if(!p?.paid||!p.ok||p.code!=='SWALLOWED')continue;
   const chain=d.chainReceipts.find(x=>x.t>g.t&&x.record.actor===g.actor&&x.record.session===g.scope.session&&x.record.epoch===g.scope.epoch&&x.record.secondEvent===p.event&&x.record.ingestionId===p.ingestion&&x.record.sourceTarget===g.technique.sourceId&&x.record.outputTarget===p.target)?.record;
   const anyTransfer=d.digestiveTransfers.filter(x=>x.event.actorId===g.actor&&x.event.target===p.target&&x.event.ingestion?.ingestionId===p.ingestion&&x.event.ingestion.ok);
   if(!firstAnyPaidSample){ok(anyTransfer.length===1&&anyTransfer[0].event.portion.massGrams>0);const actualFeedback=d.authenticBodyFeedback.filter(x=>x.actor===g.actor&&x.epoch===g.scope.epoch&&x.authentic&&x.feedback.ingestionId===p.ingestion&&x.feedback.actionId===p.event);
    firstAnyPaidSample={t:z.t,at:z.at,receipt:p,portion:anyTransfer[0].event.portion,feedback:actualFeedback.map(x=>({at:x.feedback.at,effect:x.feedback.effect,hunger:x.feedback.hunger,energy:x.feedback.energy,thirst:x.feedback.thirst}))};}
   if(g.before.materialId&&p.target!==g.before.materialId||!g.before.materialId&&!chain)continue;
   const transfer=d.digestiveTransfers.filter(x=>x.event.actorId===g.actor&&x.event.target===p.target&&x.event.ingestion?.ingestionId===p.ingestion&&x.event.ingestion.ok);ok(transfer.length===1&&transfer[0].event.portion.massGrams>0);
   const feedback=d.authenticBodyFeedback.filter(x=>x.actor===g.actor&&x.epoch===g.scope.epoch&&x.authentic&&x.feedback.ingestionId===p.ingestion&&x.feedback.actionId===p.event);samples.push({decision:{t:z.t,at:z.at,need:z.need,run:z.run,retained:sameRun(z)},receipt:p,chain:chain??null,feedback:feedback.map(x=>({at:x.feedback.at,effect:x.feedback.effect,hunger:x.feedback.hunger,energy:x.feedback.energy,thirst:x.feedback.thirst})),portion:transfer[0].event.portion});
  }
  arms.push({arm:d.purposeArm,decisions,firstAnyPaidSample,firstPaid:samples[0]??null,firstSustained:samples.find(z=>z.feedback.some(f=>f.effect==='sustained'&&f.energy==='easing'))??null});
 }
}else matched=prefix(retain,forget,H,retain.seconds);
fs.writeFileSync(process.argv[5],JSON.stringify({checks,originalPrefix,matched,gate,arms,interpretation:'calibrated transient native run identity withheld once after successful care; skills, body and custody not erased; any later native re-selection recorded separately'},null,2)+'\n');
console.log(JSON.stringify({checks,originalPrefix,matched,gate:gate&&{actor:gate.actor,at:gate.at,before:gate.before},arms:arms.map(x=>({arm:x.arm,first:x.decisions[0],firstPaid:x.firstPaid,firstSustained:x.firstSustained}))}));
