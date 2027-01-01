import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnLocalTransition} from './own-local-transition.mjs';
import {learnedAmbientApproach,learnedAmbientStay} from './learned-ambient-intention.mjs';
import {NPC_RULES} from './source/src/config.js';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,dist=(x,y)=>Math.hypot(x.x-y.x,x.y-y.y);
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations'];
function auditPair(active,withheld){
 const startChecks=checks;
 eq(active.site,withheld.site);eq(active.thermalArm,'active');eq(withheld.thermalArm,'withheld');
 for(const d of [active,withheld]){eq(d.plannedSeconds,3600);eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);ok(d.seconds<=3600+1e-7);ok(d.seconds>=0);}
 const first=active.thermalDecisions.find(x=>x.matched),prefix={};
 if(first){
  const w=withheld.thermalOffers.find(x=>x.t===first.t&&x.actor===first.actor);ok(w,'paired offer');eq(first.frame,w.frame);eq(first.choice,w.choice);eq(first.prior,w.prior);eq(first.action,w.action);eq(first.choice.kind,'approach');eq(first.need,'thermal');
  for(const f of fields){const x=active[f].filter(x=>tick(x)<first.t),y=withheld[f].filter(x=>tick(x)<first.t);eq(x,y,f);prefix[f]=hash(x);}
  eq(active.appraisalEvents.filter(x=>x.at<first.frame.at),withheld.appraisalEvents.filter(x=>x.at<first.frame.at));prefix.appraisalEvents=hash(active.appraisalEvents.filter(x=>x.at<first.frame.at));
 }else{
  for(const f of fields){eq(active[f],withheld[f],f);prefix[f]=hash(active[f]);}
  eq(active.appraisalEvents,withheld.appraisalEvents);prefix.appraisalEvents=hash(active.appraisalEvents);eq(active.ecologyValidation,withheld.ecologyValidation);eq(active.seconds,withheld.seconds);
  for(const n of active.final){const p=withheld.final.find(x=>x.id===n.id);for(const f of ['epoch','position','physiology','inventory'])eq(n[f],p[f],f);}
 }
 const armed=[];
 for(const d of [active,withheld]){
  const models=new Map();let ptr=0;const fs0=d.recessFrames;
  // Replay every actual eligible own query in temporal order; never use future
  // observations or another character's/private host climate classification.
  for(const q of d.thermalQueries){
   while(ptr<fs0.length&&fs0[ptr].t<q.t){
    const f=fs0[ptr++];if(!f.session)continue;
    const sc={actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene},k=key(sc);
    if(!models.has(k))models.set(k,createOwnLocalTransition(sc,{nearRadius:NPC_RULES.tileSize/2,visionRadius:NPC_RULES.visionRadius}));models.get(k).receive(f);
   }
   const model=models.get(q.k);ok(model);eq(model.inspect(),q.prior);eq(q.goal?learnedAmbientStay(q.frame,q.goal):learnedAmbientApproach(q.frame,model.recall),q.choice);eq(q.choice.reason,'eligible');
   ok(q.prior.every(r=>r.at<q.frame.at&&r.actor===q.actor&&r.session===q.frame.session&&r.epoch===q.frame.epoch&&r.scene===q.frame.scene));
  }
  const matched=d.thermalDecisions.filter(x=>x.matched);if(d.thermalArm==='withheld')eq(matched.length,0);
  const receipts=[],approaches=[],byScope=new Map();
  for(const p of matched){
   const k=p.k,counts=byScope.get(k)??{approach:0,stay:0};counts[p.choice.kind]++;byScope.set(k,counts);
   const r=d.thermalReceipts.find(x=>x.actor===p.actor&&x.decisionTick===p.t);if(!r){
    // Horizon may censor the final paid action. No result may be fabricated.
    receipts.push({kind:p.choice.kind,actor:p.actor,k,at:p.frame.at,action:p.action,code:'censored-or-no-paid-receipt',arrived:false});continue;
   }
   eq(r.exact,true);eq(r.receipt.request,p.action);eq(r.startingStrain,p.frame.strain);eq(r.receipt.token.actor,p.actor);eq(r.receipt.token.session,p.frame.session);eq(r.receipt.token.epoch,p.frame.epoch);ok(r.receipt.result.durationSeconds>0);
   const rs=d.rows.filter(x=>key(x.row.token)===key(r.token)),begin=rs.find(x=>x.row.kind==='request'),dispatch=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
   ok(begin&&dispatch&&end);eq(begin.t,p.t);eq(begin.row.start.position,p.frame.position);eq(begin.row.start.at,p.frame.at);eq(dispatch.row.admitted,true);eq(dispatch.row.threw,false);eq(end.row,r.receipt);eq(end.row.link,'exact-active-or-synchronous-request');ok(begin.row.recordSequence<dispatch.row.recordSequence&&dispatch.row.recordSequence<end.row.recordSequence);
   const featureDistance=dist(r.receipt.end.position,p.choice.cue.position),arrived=p.choice.kind==='approach'&&r.receipt.result.ok===true&&r.receipt.result.code==='ARRIVED'&&r.receipt.arrival?.reported===true&&featureDistance<=NPC_RULES.tileSize/2;
   if(p.choice.kind==='approach'){
    const support=p.prior.filter(x=>x.at<p.frame.at&&key(x.cue.appearance)===key(p.choice.query.appearance)&&key(x.context)===key(p.choice.query.context)&&key(x.before.ambient)===key(p.choice.query.ambient));
    eq(support.length,p.choice.expectation.support);ok(support.every(x=>key(x.inside.ambient)===key(p.choice.expectation.expected)));
    approaches.push({actor:p.actor,k,at:p.frame.at,cue:p.choice.cue.id,earlierFeatures:[...new Set(support.map(x=>x.cue.id))].sort(),novelFeature:!support.some(x=>x.cue.id===p.choice.cue.id),expected:p.choice.expectation.expected,actual:[r.actualAmbient.warmth,r.actualAmbient.wind,r.actualAmbient.precipitation],arrived,code:r.receipt.result.code,featureDistance});
   }else{
    eq(p.choice.kind,'stay');ok(p.goal.arrived);ok(receipts.some(x=>x.k===k&&x.kind==='approach'&&x.arrived));
    if(p.goal.waits>0){const earlier=receipts.find(x=>x.k===k&&x.event===p.goal.lastPaidWait?.event);ok(earlier&&earlier.strainChange<0);}
   }
   receipts.push({kind:p.choice.kind,actor:p.actor,k,at:p.frame.at,action:p.action,event:r.receipt.eventId,code:r.receipt.result.code,paid:r.receipt.result.durationSeconds,endedAt:r.receipt.end.at,position:r.receipt.end.position,featureDistance,arrived,startingStrain:r.startingStrain,endingStrain:r.endingStrain,strainChange:r.endingStrain-r.startingStrain,body:r.body,actualAmbient:r.actualAmbient});
  }
  for(const c of byScope.values()){ok(c.approach<=1);ok(c.stay<=6);}
  // Independently replay every private sensory record and forecast, even
  // when no thermal choice opportunity occurs in a fresh habitat.
  const replayModels=new Map(),previous=new Map(),transitions=[],forecastReplay=[];
  for(const f of d.recessFrames){
   if(!f.session)continue;const s={actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene},k=key(s);
   if(!replayModels.has(k))replayModels.set(k,createOwnLocalTransition(s,{nearRadius:NPC_RULES.tileSize/2,visionRadius:NPC_RULES.visionRadius}));
   const m=replayModels.get(k),old=previous.get(k),radius=NPC_RULES.tileSize/2,near=f.cues.filter(c=>dist(f.position,c.position)<=radius);
   if(f.awake&&old?.awake&&f.at-old.at<=.35&&near.length===1){
    const c=near[0],seen=old.cues.find(x=>x.id===c.id&&key(x.position)===key(c.position)&&key(x.appearance)===key(c.appearance));
    if(seen&&dist(old.position,seen.position)>radius){const query={...s,at:f.at,appearance:[seen.appearance.shape,seen.appearance.texture,seen.appearance.color],context:[old.ambient.weather,old.ambient.timeOfDay],ambient:[old.ambient.warmth,old.ambient.wind,old.ambient.precipitation]};const estimate=m.recall(query);if(estimate)forecastReplay.push({t:f.t,actor:f.actor,cue:c.id,beforeAt:old.at,query,estimate});}
   }
   const z=m.receive(f);if(z)transitions.push({t:f.t,...z});previous.set(k,f);
  }
  eq(transitions,d.recessTransitions);eq(forecastReplay,d.recessForecasts);
  const forecastResults=d.recessForecasts.map(f=>{const later=transitions.find(x=>x.actor===f.actor&&x.cue.id===f.cue&&x.before.at===f.beforeAt&&x.at>f.query.at);return {...f,actual:later?.inside.ambient??null,confirmed:later?key(later.inside.ambient)===key(f.estimate.expected):null};});
  const episodeViews=[],ownFrames=new Map(d.recessFrames.map(f=>[f.actor+':'+f.t,f]));
  for(const ep of d.recessReport.episodes){
   ok(ep.ticks>0&&ep.seconds>0);ok(Math.abs(ep.ticks/60-ep.seconds)<1e-7);ok(Math.abs(ep.lastAt-ep.firstAt-(ep.ticks-1)/60)<1e-6);
   eq(ep.firstClimate.sheltered,true);eq(ep.firstClimate.raining,false);eq(ep.firstClimate.feltTemperature,18);
   const views=d.frames.filter(f=>f.actor!==ep.actor&&f.peer?.id===ep.actor&&f.at>=ep.firstAt&&f.at<=ep.lastAt&&ownFrames.get(f.actor+':'+f.t)?.cues.some(c=>c.id===ep.roof));
   if(views.length)episodeViews.push({peer:ep.actor,observer:views[0].actor,feature:ep.roof,first:views[0].at,last:views.at(-1).at,frames:views.length});
  }
  const actors=d.final.map(x=>{const eps=d.recessReport.episodes.filter(y=>y.actor===x.id),start=first?.actor===x.id?first.frame.at:null;return{actor:x.id,epoch:x.epoch,episodes:eps.length,coveredSeconds:eps.reduce((n,y)=>n+y.seconds,0),afterGateCovered:start===null?null:eps.filter(y=>y.lastAt>=start).reduce((n,y)=>n+y.seconds,0),endBody:d.bodySamples.filter(y=>y.actor===x.id).at(-1)?.body,endEnergy:d.bodySamples.filter(y=>y.actor===x.id).at(-1)?.physiology.availableEnergyKcal};});
  armed.push({arm:d.thermalArm,seconds:d.seconds,transitions:d.recessTransitions,forecasts:forecastResults,episodeViews,thermalCounts:d.thermalCounts,offers:d.thermalOffers.length,eligibleQueries:d.thermalQueries.length,matched:matched.length,approaches,receipts,actors});
 }
 return {seed:active.site.ecologySeed,checks:checks-startChecks,plannedSeconds:3600,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),first:first?{t:first.t,at:first.frame.at,actor:first.actor,choice:first.choice,action:first.action,ordinaryAction:withheld.decisions.find(x=>x.actor===first.actor&&x.t===first.t)?.action}:null,armed};
}
const paths=process.argv.slice(2,-1);a.equal(paths.length,4);
const pairs=[];for(let i=0;i<paths.length;i+=2)pairs.push(auditPair(JSON.parse(fs.readFileSync(paths[i])),JSON.parse(fs.readFileSync(paths[i+1]))));
const result={checks,pairs,scope:'Two frozen separate native resource-gradient habitats; same physical host and exact promoted regulator; no gate retuning. Prior own evidence only, matched active/withheld. A null gate is not failed learning or generalization.'};
fs.writeFileSync(process.argv.at(-1),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(pairs.map(p=>({seed:p.seed,checks:p.checks,prefix:p.prefixFields,first:p.first,arms:p.armed.map(x=>({arm:x.arm,seconds:x.seconds,transitions:x.transitions.length,forecasts:x.forecasts.length,confirmed:x.forecasts.filter(f=>f.confirmed===true).length,episodeViews:x.episodeViews,thermalCounts:x.thermalCounts,offers:x.offers,matched:x.matched,approaches:x.approaches,receipts:x.receipts.map(y=>({kind:y.kind,actor:y.actor,code:y.code,paid:y.paid,arrived:y.arrived,strainChange:y.strainChange})),actors:x.actors}))})),null,2));
