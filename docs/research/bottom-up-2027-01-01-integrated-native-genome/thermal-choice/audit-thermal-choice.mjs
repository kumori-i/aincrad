import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnLocalTransition} from './own-local-transition.mjs';
import {learnedAmbientApproach,learnedAmbientStay} from './learned-ambient-intention.mjs';
import {NPC_RULES} from './source/src/config.js';
const [active,withheld,prior]=process.argv.slice(2,5).map(p=>JSON.parse(fs.readFileSync(p)));
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,dist=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y);
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
eq(active.site,withheld.site);eq(withheld.site,prior.site);eq(active.thermalArm,'active');eq(withheld.thermalArm,'withheld');
for(const d of [active,withheld,prior]){eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);ok(Math.abs(d.seconds-3300)<1e-7);}
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations'];
for(const f of fields)eq(withheld[f],prior[f],f);
eq(withheld.appraisalEvents,prior.appraisalEvents);eq(withheld.recessReport.episodes,prior.recessReport.episodes);
eq(withheld.ecologyValidation,prior.ecologyValidation);
for(const n of withheld.final){const p=prior.final.find(x=>x.id===n.id);for(const f of ['epoch','position','physiology','inventory'])eq(n[f],p[f],f);}
const first=active.thermalDecisions.find(x=>x.matched),w=withheld.thermalOffers[0],prefix={};
if(first){
 ok(w);eq(first.t,w.t);eq(first.actor,w.actor);eq(first.frame,w.frame);eq(first.choice,w.choice);eq(first.prior,w.prior);eq(first.action,w.action);eq(first.choice.kind,'approach');eq(first.need,'thermal');
 for(const f of fields){const x=active[f].filter(x=>tick(x)<first.t),y=withheld[f].filter(x=>tick(x)<first.t);eq(x,y,f);prefix[f]=hash(x);}
 eq(active.appraisalEvents.filter(x=>x.at<first.frame.at),withheld.appraisalEvents.filter(x=>x.at<first.frame.at));prefix.appraisalEvents=hash(active.appraisalEvents.filter(x=>x.at<first.frame.at));
}else{
 for(const f of fields){eq(active[f],withheld[f],f);prefix[f]=hash(active[f]);}
}
const armed=[];
for(const d of [active,withheld]){
 const models=new Map();let ptr=0;const fs0=d.recessFrames;
 for(const q of d.thermalQueries){
  while(ptr<fs0.length&&fs0[ptr].t<q.t){
   const f=fs0[ptr++];if(!f.session)continue;
   const sc={actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene},k=key(sc);
   if(!models.has(k))models.set(k,createOwnLocalTransition(sc,{nearRadius:NPC_RULES.tileSize/2,visionRadius:NPC_RULES.visionRadius}));models.get(k).receive(f);
  }
  const model=models.get(q.k);ok(model);eq(model.inspect(),q.prior);
  const actual=q.goal?learnedAmbientStay(q.frame,q.goal):learnedAmbientApproach(q.frame,model.recall);
  eq(actual,q.choice);eq(q.choice.reason,'eligible');
  ok(q.prior.every(r=>r.at<q.frame.at&&r.actor===q.actor&&r.session===q.frame.session&&r.epoch===q.frame.epoch));
 }
 const matched=d.thermalDecisions.filter(x=>x.matched);
 if(d.thermalArm==='withheld')eq(matched.length,0);
 const receipts=[];
 for(const p of matched){
  const r=d.thermalReceipts.find(x=>x.actor===p.actor&&x.decisionTick===p.t);ok(r);eq(r.exact,true);eq(r.receipt.request,p.action);eq(r.startingStrain,p.frame.strain);eq(r.receipt.token.actor,p.actor);eq(r.receipt.token.session,p.frame.session);eq(r.receipt.token.epoch,p.frame.epoch);ok(r.receipt.result.durationSeconds>0);
  const rs=d.rows.filter(x=>key(x.row.token)===key(r.token)),begin=rs.find(x=>x.row.kind==='request'),dispatch=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
  ok(begin&&dispatch&&end);eq(begin.t,p.t);eq(begin.row.start.position,p.frame.position);eq(begin.row.start.at,p.frame.at);eq(dispatch.row.admitted,true);eq(dispatch.row.threw,false);eq(end.row,r.receipt);eq(end.row.link,'exact-active-or-synchronous-request');ok(begin.row.recordSequence<dispatch.row.recordSequence&&dispatch.row.recordSequence<end.row.recordSequence);
  if(p.choice.kind==='approach'&&r.receipt.result.ok===true){eq(r.receipt.result.code,'ARRIVED');eq(r.receipt.arrival.reported,true);}
  if(p.choice.kind==='stay'){eq(r.receipt.result.code,'WAITED');eq(r.receipt.result.ok,true);ok(p.goal.arrived);ok(receipts.some(x=>x.kind==='approach'&&x.code==='ARRIVED'&&x.featureDistance<=NPC_RULES.tileSize/2));if(p.goal.waits>0){const earlier=receipts.find(x=>x.event===p.goal.lastPaidWait?.event);ok(earlier&&earlier.strainChange<0);}}
  receipts.push({kind:p.choice.kind,at:p.frame.at,action:p.action,event:r.receipt.eventId,code:r.receipt.result.code,paid:r.receipt.result.durationSeconds,endedAt:r.receipt.end.at,position:r.receipt.end.position,featureDistance:dist(r.receipt.end.position,p.choice.cue.position),startingStrain:r.startingStrain,endingStrain:r.endingStrain,strainChange:r.endingStrain-r.startingStrain,body:r.body,actualAmbient:r.actualAmbient});
 }
 ok(receipts.filter(x=>x.kind==='approach').length<=1);ok(receipts.filter(x=>x.kind==='stay').length<=6);
 const actor=first?.actor??null,episodes=d.recessReport.episodes.filter(x=>x.actor===actor&&(!first||x.lastAt>=first.frame.at));
 armed.push({arm:d.thermalArm,offers:d.thermalOffers.length,eligibleQueries:d.thermalQueries.length,matched:matched.length,receipts,coveredSeconds:episodes.reduce((n,x)=>n+x.seconds,0),actualEpisodes:episodes,endingBody:d.bodySamples.filter(x=>x.actor===actor).at(-1)?.body??null,endingEnergy:d.bodySamples.filter(x=>x.actor===actor).at(-1)?.physiology.availableEnergyKcal??null});
}
const result={checks,seed:active.site.ecologySeed,horizon:3300,withheldPriorExactFields:fields.length+1,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),first:first?{t:first.t,actor:first.actor,frame:first.frame,choice:first.choice,action:first.action,ordinaryAction:withheld.decisions.find(x=>x.actor===first.actor&&x.t===first.t)?.action}:null,armed,policyChanged:!!first,scope:'One earlier firsthand sensory association plus innate thermal regulation; actual admitted motion and own feedback only. No supplied feature utility or subjective emotion.'};
fs.writeFileSync(process.argv[5],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
