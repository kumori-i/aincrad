import {createOwnAmbientEffectMemory} from './own-ambient-effect.mjs';
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnLocalTransition} from './own-local-transition.mjs';
import {learnedAmbientApproach,learnedAmbientStay} from './learned-ambient-intention.mjs';
import {assessOwnAmbientPersistence} from './own-ambient-persistence.mjs';
import {NPC_RULES} from './source/src/config.js';
const [feedback,fixed,prior]=process.argv.slice(2,5).map(p=>JSON.parse(fs.readFileSync(p))),key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,dist=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y);
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
eq(feedback.site,fixed.site);eq(fixed.site,prior.site);eq(feedback.thermalArm,'feedback');eq(fixed.thermalArm,'fixed');eq(prior.thermalArm,'active');
for(const d of [feedback,fixed,prior]){eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);ok(d.seconds>0&&d.seconds<=d.plannedSeconds+1e-7);}
eq(feedback.plannedSeconds,3600);eq(fixed.plannedSeconds,3600);eq(prior.plannedSeconds,3600);ok(Math.abs(prior.seconds-3600)<1e-7);for(const d of [feedback,fixed,prior]){eq(d.needArm,"withheld");eq(d.sampleArm,"multi");}
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries'];
const ft=(f,x)=>f==='bindingReports'?x.h.t:tick(x);
const project=(f,x)=>f==='goalSnapshots'?x.map(({ambient,...r})=>({...r,ambient:ambient?Object.fromEntries(['cue','expectation','mode','arrived','waits','formedAt','arrivedAt','lastPaidWait'].filter(k=>k in ambient).map(k=>[k,ambient[k]])):null})):x;
const cutoff=Math.round(prior.seconds*60);
for(const f of fields)eq(project(f,fixed[f].filter(x=>ft(f,x)<=cutoff)),project(f,prior[f]),f);
eq(fixed.appraisalEvents.filter(x=>x.at<=prior.seconds+1e-8),prior.appraisalEvents);
const fixedDec=new Map(fixed.decisions.map(x=>[x.actor+':'+x.t,x])),first=feedback.decisions.find(x=>key(fixedDec.get(x.actor+':'+x.t))!==key(x)),prefix={};
if(first){
 const pair=fixedDec.get(first.actor+':'+first.t);ok(pair);
 for(const f of fields){const x=project(f,feedback[f].filter(x=>ft(f,x)<first.t)),y=project(f,fixed[f].filter(x=>ft(f,x)<first.t));eq(x,y,f);prefix[f]=hash(x);}
 eq(feedback.appraisalEvents.filter(x=>x.at<first.at),fixed.appraisalEvents.filter(x=>x.at<first.at));prefix.appraisalEvents=hash(feedback.appraisalEvents.filter(x=>x.at<first.at));
}else{
 for(const f of fields){eq(project(f,feedback[f]),project(f,fixed[f]),f);prefix[f]=hash(project(f,feedback[f]));}eq(feedback.appraisalEvents,fixed.appraisalEvents);prefix.appraisalEvents=hash(feedback.appraisalEvents);
}
const arms=[];
for(const d of [feedback,fixed]){
 const models=new Map();let ptr=0;const fs0=d.recessFrames;
 for(const p of d.thermalQueries){
  while(ptr<fs0.length&&fs0[ptr].t<p.t){
   const f=fs0[ptr++];if(!f.session)continue;const sc={actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene},k=key(sc);
   if(!models.has(k))models.set(k,createOwnLocalTransition(sc,{nearRadius:NPC_RULES.tileSize/2,visionRadius:NPC_RULES.visionRadius}));models.get(k).receive(f);
  }
  const model=models.get(p.k);ok(model);eq(model.inspect(),p.prior);ok(p.prior.every(x=>x.at<p.frame.at&&x.actor===p.actor&&x.session===p.frame.session&&x.epoch===p.frame.epoch&&x.scene===p.frame.scene));
  eq(p.goal?(d.thermalArm==='feedback'?assessOwnAmbientPersistence(p.frame,p.goal):learnedAmbientStay(p.frame,p.goal)):learnedAmbientApproach(p.frame,model.recall),p.choice);
  if(p.goal){
   const arrival=d.thermalReceipts.find(x=>x.actor===p.actor&&x.receipt.eventId===p.goal.arrival?.event);ok(arrival&&arrival.exact&&arrival.receipt.result.code==='ARRIVED');eq(arrival.receipt.end.at,p.goal.arrival.endedAt);ok(arrival.receipt.end.at<p.frame.at&&dist(arrival.receipt.end.position,p.goal.cue.position)<=NPC_RULES.tileSize/2);
   for(const r of p.goal.paidWaits){
    const witness=d.thermalReceipts.find(x=>x.actor===p.actor&&x.receipt.eventId===r.event);ok(witness&&witness.exact&&witness.receipt.result.code==='WAITED'&&witness.receipt.end.at<p.frame.at);eq(witness.receipt.end.at,r.endedAt);eq(witness.receipt.result.durationSeconds,r.paid);eq(witness.startingStrain,r.startingStrain);eq(witness.endingStrain,r.endingStrain);
    const rs=d.rows.filter(x=>key(x.row.token)===key(witness.token)),begin=rs.find(x=>x.row.kind==='request');ok(begin);eq(begin.row.start.at,r.startedAt);
   }
  }
 }
 const receipts=[],matched=d.thermalDecisions.filter(x=>x.matched);
 for(const p of matched){
  const r=d.thermalReceipts.find(x=>x.actor===p.actor&&x.decisionTick===p.t);
  if(!r){receipts.push({actor:p.actor,kind:p.choice.kind,at:p.frame.at,code:'no-paid-confirmation'});continue;}
  eq(r.exact,true);eq(r.receipt.request,p.action);eq(r.startingStrain,p.frame.strain);eq(r.receipt.token.actor,p.actor);eq(r.receipt.token.session,p.frame.session);eq(r.receipt.token.epoch,p.frame.epoch);ok(r.receipt.result.durationSeconds>0);
  const rs=d.rows.filter(x=>key(x.row.token)===key(r.token)),begin=rs.find(x=>x.row.kind==='request'),dispatch=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
  ok(begin&&dispatch&&end);eq(begin.t,p.t);eq(begin.row.start.position,p.frame.position);eq(begin.row.start.at,p.frame.at);eq(dispatch.row.admitted,true);eq(dispatch.row.threw,false);eq(end.row,r.receipt);eq(end.row.link,'exact-active-or-synchronous-request');ok(begin.row.recordSequence<dispatch.row.recordSequence&&dispatch.row.recordSequence<end.row.recordSequence);
  if(p.choice.kind==='stay'){eq(r.receipt.result.code,'WAITED');eq(r.receipt.result.ok,true);ok(p.goal.arrived);if(p.goal.waits>0){const earlier=receipts.find(x=>x.actor===p.actor&&x.event===p.goal.lastPaidWait?.event);ok(earlier&&earlier.strainChange<0);}}
  eq(r.beforeBudget,p.frame.budget);ok(['availableEnergyKcal','waterDeficitMl','wetness'].every(k=>Number.isFinite(r.beforeBudget[k])&&Number.isFinite(r.afterBudget[k])));
  receipts.push({actor:p.actor,kind:p.choice.kind,at:p.frame.at,action:p.action,event:r.receipt.eventId,code:r.receipt.result.code,paid:r.receipt.result.durationSeconds,endedAt:r.receipt.end.at,endingStrain:r.endingStrain,startingStrain:r.startingStrain,strainChange:r.endingStrain-r.startingStrain,expectedEasing:p.choice.regulation?.expectedEasing??null,energyChange:r.afterBudget.availableEnergyKcal-r.beforeBudget.availableEnergyKcal,waterDeficitChange:r.afterBudget.waterDeficitMl-r.beforeBudget.waterDeficitMl,wetnessChange:r.afterBudget.wetness-r.beforeBudget.wetness,body:r.body});
 }
 // Independently replay the new actor-owned ambient effect memory in
 // chronological observed order. Paid completion and fresh own sight must
 // precede the next forecast; this learner has no policy authority.
 const effectModels=new Map(),effectForecasts=[],effectAccepted=d.ambientEffectRecords;
 for(const q of d.ambientEffectQueries){
  const sx={actor:q.query.actor,session:q.query.session,epoch:q.query.epoch,scene:q.query.scene},k=key(sx);
  if(!effectModels.has(k))effectModels.set(k,createOwnAmbientEffectMemory(sx,{nearRadius:NPC_RULES.tileSize/2},(_,r)=>r));
  const model=effectModels.get(k);
  for(const x of effectAccepted.filter(x=>x.actor===q.actor&&x.evidence.session===sx.session&&x.evidence.epoch===sx.epoch&&x.evidence.scene===sx.scene&&x.evidence.observedAt<q.query.at&&!model.inspect().some(r=>r.event===x.record.event)).sort((a,b)=>a.evidence.event-b.evidence.event)){
   // We only replay recent records when bounded history has evicted earlier
   // ones. Use latest accepted event as a monotonic ingestion watermark.
   const prior=model.inspect().at(-1);if(prior&&x.evidence.event<=prior.event)continue;
   eq(model.receive(x.evidence),x.record);
  }
  eq(model.inspect(),q.prior);eq(model.recall(q.query),q.forecast);
  const r=d.thermalReceipts.find(x=>x.actor===q.actor&&x.decisionTick===q.t);
  if(q.forecast.reason==='forecast'&&r?.exact){ok(q.forecast.events.every(e=>e<r.receipt.eventId));const actual=r.startingStrain-r.endingStrain,prior=q.prior.filter(x=>q.forecast.events.includes(x.event)).at(-1);ok(prior);const lastPaidExpected=prior.easing/prior.paid*q.query.seconds;
   effectForecasts.push({t:q.t,actor:q.actor,event:r.receipt.eventId,forecast:q.forecast,actual,error:Math.abs(q.forecast.expectedEasing-actual),neutralError:Math.abs(actual),lastPaidExpected,lastPaidError:Math.abs(lastPaidExpected-actual)});}
 }
 for(const x of effectAccepted){
  const r=d.thermalReceipts.find(y=>y.actor===x.actor&&y.receipt.eventId===x.evidence.event);ok(r&&r.exact&&r.receipt.result.code==='WAITED');eq(x.evidence.paid,r.receipt.result.durationSeconds);eq(x.evidence.endedAt,r.receipt.end.at);eq(x.evidence.startingStrain,r.startingStrain);eq(x.evidence.endingStrain,r.endingStrain);eq(x.evidence.afterPosition,r.receipt.end.position);
  const p=d.thermalDecisions.find(y=>y.actor===x.actor&&y.t===r.decisionTick&&y.matched);ok(p);eq(x.evidence.startedAt,p.frame.at);eq(x.evidence.position,p.frame.position);
  const cue=p.frame.cues.find(c=>c.id===x.evidence.cueId),afterCue=x.after.cues.find(c=>c.id===x.evidence.cueId);ok(cue&&afterCue);eq(cue.position,afterCue.position);eq(cue.position,x.evidence.cuePoint);eq(['shape','color','texture'].map(k=>cue.appearance[k]),x.evidence.appearance);eq(cue.appearance,afterCue.appearance);
  eq(['warmth','wind','precipitation'].map(k=>p.frame.ambient[k]),x.evidence.ambient);eq(['warmth','wind','precipitation'].map(k=>x.after.ambient[k]),x.evidence.afterAmbient);eq(x.after.at,x.evidence.observedAt);
 }
 const ambientEffect={accepted:effectAccepted.length,missing:d.ambientEffectMissing,forecasts:effectForecasts,meanError:effectForecasts.length?effectForecasts.reduce((s,x)=>s+x.error,0)/effectForecasts.length:null,neutralMeanError:effectForecasts.length?effectForecasts.reduce((s,x)=>s+x.neutralError,0)/effectForecasts.length:null,lastPaidMeanError:effectForecasts.length?effectForecasts.reduce((s,x)=>s+x.lastPaidError,0)/effectForecasts.length:null};
 const stopReasons={};for(const z of d.thermalStopChecks){
  const verdict=d.thermalArm==='feedback'?assessOwnAmbientPersistence(z.frame,z.goal):learnedAmbientStay(z.frame,z.goal);eq(verdict.reason,z.reason);ok(verdict.reason!=='eligible');
  stopReasons[z.reason]=(stopReasons[z.reason]??0)+1;
 }
 const firstStopCheck=d.thermalStopChecks[0]?{t:d.thermalStopChecks[0].t,actor:d.thermalStopChecks[0].actor,at:d.thermalStopChecks[0].frame.at,body:d.thermalStopChecks[0].frame.body,strain:d.thermalStopChecks[0].frame.strain,waits:d.thermalStopChecks[0].goal.waits,reason:d.thermalStopChecks[0].reason}:null;
 const actor=first?.actor??null,eps=d.recessReport.episodes.filter(x=>x.actor===actor&&(!first||x.lastAt>=first.at));
 const waits=receipts.filter(x=>x.kind==='stay'&&x.actor===actor),after=waits.filter(x=>first&&x.at>=first.at);
 arms.push({arm:d.thermalArm,seconds:d.seconds,offers:d.thermalOffers.length,matched:matched.length,receipts,afterDivergenceWaits:after.length,afterDivergencePaid:after.reduce((n,r)=>n+(r.paid??0),0),afterDivergenceStrainChange:after.reduce((n,r)=>n+(r.strainChange??0),0),coveredSeconds:eps.reduce((n,e)=>n+e.seconds,0),afterDivergenceEnergyChange:after.reduce((n,r)=>n+(r.energyChange??0),0),afterDivergenceWaterDeficitChange:after.reduce((n,r)=>n+(r.waterDeficitChange??0),0),afterDivergenceWetnessChange:after.reduce((n,r)=>n+(r.wetnessChange??0),0),interruptions:d.thermalInterruptions,stopReasons,firstStopCheck,ambientEffect,endingBody:d.bodySamples.filter(x=>x.actor===actor).at(-1)?.body,endingEnergy:d.bodySamples.filter(x=>x.actor===actor).at(-1)?.physiology.availableEnergyKcal});
}
const firstOffer=first?feedback.thermalDecisions.find(x=>x.actor===first.actor&&x.t===first.t&&x.matched):null;
if(firstOffer){eq(firstOffer.choice.kind,'stay');ok(firstOffer.goal.waits>=6);ok(firstOffer.choice.regulation?.kind==='continue-from-own-paid-easing');}
const result={checks,seed:fixed.site.ecologySeed,priorFixedFields:fields.length+1,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),first:first?{...first,fixed:fixedDec.get(first.actor+':'+first.t),feedbackOffer:firstOffer??null}:null,arms,scope:'Body/ambient gated own paid persistence; fixed six-wait comparator. A measured positive rate is not a learned entire survival policy; ordinary competing decisions always retain authority.'};
fs.writeFileSync(process.argv[5],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,first:result.first?{t:result.first.t,at:result.first.at,actor:result.first.actor,action:result.first.action,fixed:result.first.fixed,waits:result.first.feedbackOffer?.goal.waits}:null,arms:arms.map(x=>({...x,receipts:x.receipts.length,interruptions:x.interruptions.map(i=>({at:i.at,actor:i.actor,need:i.need,body:i.body,action:i.action,waits:i.goal.waits}))}))},null,2));
