import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnLocalTransition} from './own-local-transition.mjs';
import {NPC_RULES} from './source/src/config.js';
const [physical,shadow,prior]=process.argv.slice(2,5).map(p=>JSON.parse(fs.readFileSync(p)));
const tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents'];
eq(physical.site,shadow.site);eq(shadow.site,prior.site);eq(physical.recessArm,'physical');eq(shadow.recessArm,'shadow');
for(const d of [physical,shadow]){eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);eq(d.plannedSeconds,3300);ok(Math.abs(d.seconds-3300)<1e-7);}
const cutoff=Math.round(shadow.seconds*60);
for(const f of fields)eq(shadow[f],prior[f].filter(x=>tick(x)<=cutoff),f);
eq(shadow.appraisalEvents,prior.appraisalEvents.filter(x=>x.at<=shadow.seconds+1e-8));
if(shadow.noChangeObservations&&prior.noChangeObservations)eq(shadow.noChangeObservations,prior.noChangeObservations.filter(x=>x.t<=cutoff));
const first=physical.recessReport.firstClimate,shadowFirst=shadow.recessReport.firstClimate;
const prefix={};if(first){ok(shadowFirst);eq(first.actor,shadowFirst.actor);eq(first.at,shadowFirst.at);eq(first.position,shadowFirst.position);eq(first.base,shadowFirst.base);
 const t=Math.round(first.at*60);
 for(const f of fields){const x=physical[f].filter(x=>tick(x)<t),y=shadow[f].filter(x=>tick(x)<t);eq(x,y,f);prefix[f]=hash(x);}
 eq(physical.appraisalEvents.filter(x=>x.at<first.at),shadow.appraisalEvents.filter(x=>x.at<first.at));prefix.appraisalEvents=hash(physical.appraisalEvents.filter(x=>x.at<first.at));
}else{eq(shadowFirst,null);for(const f of fields){eq(physical[f],shadow[f],f);prefix[f]=hash(physical[f]);}}
const out=[];
for(const d of [physical,shadow]){
 const model=new Map(),previous=new Map(),replay=[],replayForecasts=[],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(const f of d.recessFrames){
  if(!f.session)continue;
  const s={actor:f.actor,session:f.session,epoch:f.epoch,scene:f.scene},k=JSON.stringify(s);
  if(!model.has(k))model.set(k,createOwnLocalTransition(s,{nearRadius:NPC_RULES.tileSize/2,visionRadius:NPC_RULES.visionRadius}));
  const m=model.get(k),old=previous.get(k),radius=NPC_RULES.tileSize/2,near=f.cues.filter(c=>dist(f.position,c.position)<=radius);
  if(f.awake&&old?.awake&&f.at-old.at<=.35&&near.length===1){
   const c=near[0],seen=old.cues.find(x=>x.id===c.id&&same(x.position,c.position)&&same(x.appearance,c.appearance));
   if(seen&&dist(old.position,seen.position)>radius){
    const query={...s,at:f.at,appearance:[seen.appearance.shape,seen.appearance.texture,seen.appearance.color],context:[old.ambient.weather,old.ambient.timeOfDay],ambient:[old.ambient.warmth,old.ambient.wind,old.ambient.precipitation]};
    const estimate=m.recall(query);if(estimate)replayForecasts.push({t:f.t,actor:f.actor,cue:c.id,beforeAt:old.at,query,estimate});
   }
  }
  const z=m.receive(f);if(z)replay.push({t:f.t,...z});previous.set(k,f);
 }
 eq(replay,d.recessTransitions);eq(replayForecasts,d.recessForecasts);
 const eps=d.recessReport.episodes;
 for(const e of eps){
  ok(e.ticks>0&&e.seconds>0);ok(Math.abs(e.ticks/60-e.seconds)<1e-7);ok(e.firstAt<=e.lastAt);ok(Math.abs(e.lastAt-e.firstAt-(e.ticks-1)/60)<1e-6);
  if(d.recessArm==='physical'){eq(e.firstClimate.sheltered,true);eq(e.firstClimate.raining,false);eq(e.firstClimate.feltTemperature,18);eq(e.firstClimate.wind,0);eq(e.lastClimate.feltTemperature,18);}
  else{eq(e.firstClimate,e.firstOutsideClimate);eq(e.firstClimate.sheltered,false);}
 }
 const observations=new Map();
 for(const f of d.recessFrames)for(const c of f.cues)observations.set(f.actor+':'+c.id,c);
 const transitions=d.recessTransitions,forecasts=d.recessForecasts.map(f=>{const later=transitions.find(x=>x.actor===f.actor&&x.cue.id===f.cue&&x.before.at===f.beforeAt&&x.at>f.query.at);return {...f,actual:later?.inside.ambient??null,confirmed:later?same(later.inside.ambient,f.estimate.expected):null};});
 out.push({arm:d.recessArm,firstClimate:d.recessReport.firstClimate,visibleActorFeaturePairs:observations.size,visibleFrames:d.recessFrames.filter(x=>x.cues.length).length,episodes:eps,positiveThermalEpisodes:eps.filter(e=>e.after.cold+e.after.hot<e.before.cold+e.before.hot-1e-8).length,wetnessReliefEpisodes:eps.filter(e=>e.after.wetness<e.before.wetness-1e-8).length,transitions,forecasts,individualMemory:[...model.values()].flatMap(x=>x.inspect()),final:d.bodySamples.filter(x=>x.t===cutoff).map(x=>({actor:x.actor,body:x.body,energy:x.physiology.availableEnergyKcal}))});
}
const result={checks,seed:physical.site.ecologySeed,horizon:3300,shadowEarlierFields:fields.length+1,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),out,policyChanged:false,physicalWorldVariant:true,learningScope:'Firsthand reversible sensory association only; no preference, no rank, no claim of warmth-seeking or subjective emotion.'};
fs.writeFileSync(process.argv[5],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:result.seed,prefixFields:result.prefixFields,out:out.map(x=>({...x,individualMemory:undefined}))},null,2));
