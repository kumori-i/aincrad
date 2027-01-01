// Independent exact native receipts and actor-private inquiry/withheld ledgers.
// All choices are replayed from actually earlier observations, not future
// outcomes; the control's suppressed opportunity is never individual memory.
import fs from 'node:fs';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {assessSpatialNovelty} from './spatial-novelty-arbitration.mjs';import {createOwnLocationInquiryHistory} from './own-location-inquiry-history.mjs';
const key=JSON.stringify,same=(x,y)=>key(x)===key(y),hash=x=>createHash('sha256').update(key(x)).digest('hex'),tick=x=>x.endTick??x.t??x.observedAt??x.q?.t,ft=(f,x)=>f==='bindingReports'?x.h.t:tick(x),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),ambient=f=>[f.ambient.warmth,f.ambient.wind,f.ambient.precipitation],context=f=>[f.ambient.weather,f.ambient.timeOfDay],scopeKey=(s)=>key([s.actor,s.session,s.epoch,s.scene]),locKey=(s,c)=>key([s.actor,s.session,s.epoch,s.scene,c.id,c.position]);let checks=0;
const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++};
const [multi,single,withheld,prior]=process.argv.slice(3,7).map(p=>JSON.parse(fs.readFileSync(p)));
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','chainEnded','intentionEvents','agencyEnded','radialLearned','expressionWitnesses','metabolicReceipts','digestiveTransfers','authenticBodyFeedback','capacityOffers','preparedOffers','preparedEvents','recessFrames','recessTransitions','recessForecasts','noChangeObservations','bindingReports','contrastObservations','contrastCalibrations','goalSnapshots','sampleQueries','needQueries','locationFrames'];
eq(multi.site,single.site);eq(single.site,withheld.site);eq(multi.site.ecologySeed,prior.seed);eq(multi.noveltyArm,'multi');eq(single.noveltyArm,'single');eq(withheld.noveltyArm,'withheld');for(const d of [multi,single,withheld]){eq(d.plannedSeconds,1800);eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);eq(d.needArm,'withheld');eq(d.sampleArm,'multi');}
function compare(x,y,g){
 const hashes={};for(const f of fields){const i=g?x[f].filter(r=>ft(f,r)<g.t):x[f],j=g?y[f].filter(r=>ft(f,r)<g.t):y[f];eq(i,j,f);hashes[f]=hash(i);}
 const i=x.appraisalEvents.filter(e=>!g||e.at<g.v.at),j=y.appraisalEvents.filter(e=>!g||e.at<g.v.at);eq(i,j);hashes.appraisalEvents=hash(i);
 return {fields:Object.keys(hashes).length,hash:hash(hashes),cutoff:g?.t??null};
}
const first=multi.noveltyDecisions[0]??null,firstSingle=single.noveltyDecisions[0]??null,firstWithheld=withheld.noveltyDecisions[0]??null;
if(first){ok(firstSingle&&firstWithheld);for(const g of [firstSingle,firstWithheld]){eq(g.t,first.t);eq(g.actor,first.actor);eq(g.v,first.v);eq(g.z,first.z);}eq(first.activate,true);eq(firstSingle.activate,true);eq(firstWithheld.activate,false);eq(first.actual,firstSingle.actual);ok(!same(first.actual,firstWithheld.actual));
 const p=prior.arms.find(x=>x.arm==='active');if(p.choice){eq(first.actor,p.actor);eq(first.t,p.t);eq(first.v.at,p.at);eq(first.z,p.choice);eq(first.actual,p.choice.choice.action);}else ok(first.v.at>900);
}else{eq(firstSingle,null);eq(firstWithheld,null);eq(prior.arms.find(x=>x.arm==='active').choice,null);}
const firstPrefix=compare(multi,withheld,first);
const second=multi.noveltyDecisions[1]??null,secondSingle=single.noveltyDecisions[1]??null;
if(second){ok(secondSingle);eq(second.t,secondSingle.t);eq(second.actor,secondSingle.actor);eq(second.v,secondSingle.v);eq(second.z,secondSingle.z);eq(second.activate,true);eq(secondSingle.activate,false);ok(!same(second.actual,secondSingle.actual));}else eq(secondSingle,null);
const secondPrefix=compare(multi,single,second);
function verifyLaterChain(d,r){
 const c=d.contacts.find(c=>c.actorId===r.actor&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.firstEvent);
 const p=c?classifyTypedOutcome(r.actor,c):null,own=c?attest(r.actor,c):null,output=p?.effect==='custody-acquired'?p?.evidence.sourceAfter:p?.effect==='material-detached'?p?.evidence.successor:null;
 if(!p?.ok||!own||!output)return false;
 eq(own.target,r.sourceTarget);eq(own.cue,r.sourceCue);eq(own.motor,r.firstMotor);eq(own.at,r.acquiredAt);eq(output.id,r.outputTarget);eq(cue(output),r.outputCue);
 const e=d.rows.find(x=>x.actorId===r.actor&&x.row.kind==='completion'&&x.row.token.session===r.session&&x.row.token.epoch===r.epoch&&x.row.eventId===r.secondEvent);if(!e)return false;
 const rs=d.rows.filter(x=>x.actorId===r.actor&&same(x.row.token,e.row.token)),dis=rs.find(x=>x.row.kind==='dispatch-return'),req=rs.find(x=>x.row.kind==='request');
 if(!req||!dis?.row.admitted||dis.row.threw||!e.row.result?.ok||e.row.request.type!=='sample'||e.row.result.code!=='SWALLOWED'||e.row.result.durationSeconds<=0||e.row.request.targetId!==r.outputTarget||e.row.result.ingestionId!==r.ingestionId)return false;
 eq(dis.row.normalizedRequest,e.row.request);eq(e.row.end.at,r.sampledAt);
 const transfer=d.digestiveTransfers.filter(x=>x.t===e.t&&x.event.actorId===r.actor&&x.event.target===r.outputTarget&&x.event.ingestion?.ingestionId===r.ingestionId&&x.event.ingestion.ok&&x.event.portion.massGrams>0);
 const f=d.authenticBodyFeedback.filter(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.authentic&&x.feedback.id===r.feedbackId&&x.feedback.ingestionId===r.ingestionId&&x.feedback.actionId===r.secondEvent&&x.feedback.at===r.recognizedAt);
 if(transfer.length!==1||f.length!==1)return false;
 for(const k of ['effect','hunger','energy','thirst','pain'])eq(f[0].feedback[k],r[k]);ok(r.recognizedAt>r.sampledAt);return true;
}
function analyze(d){
 const menus=new Map(d.menus.map(m=>[key([m.view.actor,m.t]),m])),guards=new Map(),shadow=new Set(),records=[],sides=[],routes=new Map(d.spatialRoutes.map(q=>[key([q.actor,q.t]),q])),decisions=new Map(d.noveltyDecisions.map(g=>[key([g.actor,g.t]),g]));
 let activeCount=0,shadowCount=0,queries=0;const reasons={};const inc=k=>reasons[k]=(reasons[k]??0)+1;
 const rowsByActor=new Map(),rowByToken=new Map();for(const r of d.rows){if(!rowsByActor.has(r.actorId))rowsByActor.set(r.actorId,[]);rowsByActor.get(r.actorId).push(r);const k=key([r.actorId,r.row.token]);if(!rowByToken.has(k))rowByToken.set(k,[]);rowByToken.get(k).push(r);}
 function model(s){const k=scopeKey(s);if(!guards.has(k)){let permit=null;const m=createOwnLocationInquiryHistory(s,(_,r)=>r===permit?r:null);guards.set(k,{m,receive(r){permit=r;try{return m.receive(r);}finally{permit=null;}}});}return guards.get(k);}
 for(const q of d.noveltyQueries){
  queries++;const h=model(q.scope),route=routes.get(key([q.actor,q.t]));ok(route);eq(q.v.candidates,route.candidates);eq(q.v.routes,route.result);
  for(const c of q.v.candidates){eq(h.m.available({...q.scope,id:c.id,position:c.position,t:q.t,at:q.v.at}).reason,'not-selected-in-retained-history');ok(!shadow.has(locKey(q.scope,c)));}
  const z=assessSpatialNovelty(q.scope,q.v,(_,r)=>q.v.routes.find(x=>same(x,r))??null);eq(z,q.z);eq(z.authority,false);if(q.recoveryProtected){eq(q.v.protected,true);ok(z.reason!=='eligible');inc('native-recovery-protected');}inc(z.reason);if(z.reason!=='eligible')continue;
  const g=decisions.get(key([q.actor,q.t]));ok(g);eq(g.v,q.v);eq(g.z,z);const expected=d.noveltyArm==='multi'||d.noveltyArm==='single'&&activeCount===0;eq(g.activate,expected);eq(g.actual,expected?z.choice.action:z.base.action);
  const c={id:z.choice.id,position:z.choice.location};
  if(expected){
   const evidence={...g.scope,...c,t:g.t,at:g.v.at,action:z.choice.action,actual:g.actual,provenance:'own-native-selected-spatial-inquiry'};
   const receipt=h.receive(evidence);eq(receipt.reason,'own-selection');eq(receipt.record,d.ownSelectionRecords[activeCount]?.record);records.push(receipt.record);activeCount++;
  }else{
   const k=locKey(g.scope,c);ok(!shadow.has(k));shadow.add(k);eq(d.shadowReservations[shadowCount],{t:g.t,actor:g.actor,scope:g.scope,...c,provenance:'experiment-only-withheld-opportunity',authority:false});shadowCount++;
  }
  const m=menus.get(key([g.actor,g.t]));ok(m);eq(m.need,'understanding');eq(m.actualMatch,true);eq(m.actual,g.actual);eq(m.trace.choices[m.trace.selected].action,g.actual);
  const req=rowsByActor.get(g.actor).filter(x=>x.t===g.t&&x.row.kind==='request');eq(req.length,1);const rs=rowByToken.get(key([g.actor,req[0].row.token])),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');ok(dis);if(dis.row.admitted)eq(dis.row.normalizedRequest,g.actual);if(end)eq(end.row.request,g.actual);
  const paid=!!(dis.row.admitted&&!dis.row.threw&&end?.row.result?.ok&&end.row.result.durationSeconds>0),actualNear=!!(paid&&g.actual.type==='move'&&end.row.result.code==='ARRIVED'&&point(end.row.end.position)&&dist(end.row.end.position,c.position)<=40);
  const frames=d.locationFrames.filter(f=>f.actor===g.actor&&f.session===g.scope.session&&f.epoch===g.scope.epoch&&f.scene===g.scope.scene);
  const before=frames.findLast(f=>f.at<g.v.at),near=frames.find(f=>f.at>g.v.at&&f.awake&&dist(f.position,c.position)<=40&&f.cues.some(u=>u.id===c.id&&same(u.position,c.position)));
  const observations=d.recessTransitions.filter(r=>r.actor===g.actor&&r.session===g.scope.session&&r.epoch===g.scope.epoch&&r.scene===g.scope.scene&&r.t>g.t&&r.cue.id===c.id);
  const ownedLaterReuses=[];
  for(const td of d.thermalDecisions.filter(r=>r.actor===g.actor&&r.matched&&r.choice.kind==='approach'&&r.choice.cue.id===c.id&&observations.some(o=>o.at<r.frame.at))){
   const rr=d.thermalReceipts.find(r=>r.actor===g.actor&&r.decisionTick===td.t);const arrival=!!(rr?.exact&&rr.receipt.result.ok&&rr.receipt.result.code==='ARRIVED');
   const stayTicks=new Set(d.thermalDecisions.filter(x=>x.actor===g.actor&&x.k===td.k&&x.t>td.t&&x.matched&&x.choice.kind==='stay'&&x.choice.cue.id===c.id).map(x=>x.t));const care=d.thermalReceipts.filter(r=>r.actor===g.actor&&stayTicks.has(r.decisionTick)&&r.exact&&r.receipt.result.code==='WAITED').map(r=>({event:r.receipt.eventId,paid:r.receipt.result.durationSeconds,startingStrain:r.startingStrain,endingStrain:r.endingStrain}));
   ownedLaterReuses.push({decisionAt:td.frame.at,expectation:td.choice.expectation,arrival,care});
  }
  const candidate=g.v.candidates.find(q=>q.id===c.id);ok(candidate);
  const priorContacts=d.contacts.filter(r=>r.actorId===g.actor&&r.endTick<g.t&&r.completion.token.session===g.scope.session&&r.completion.token.epoch===g.scope.epoch&&r.request.targetId===c.id&&r.completion.result.durationSeconds>0);eq(priorContacts.length,0);
  const laterContacts=d.contacts.filter(r=>r.actorId===g.actor&&r.t>g.t&&r.completion.token.session===g.scope.session&&r.completion.token.epoch===g.scope.epoch&&r.request.targetId===c.id).map(r=>({at:r.start.elapsed,endAt:r.end.elapsed,motor:r.request.type,paid:r.completion.result.durationSeconds??0,code:r.completion.result.code,verified:attest(g.actor,r)}));
  const ownChains=d.chainReceipts.filter(r=>r.record.actor===g.actor&&r.record.session===g.scope.session&&r.record.epoch===g.scope.epoch&&r.record.sourceTarget===c.id&&r.record.acquiredAt>g.v.at&&verifyLaterChain(d,r.record)).map(x=>x.record);
  sides.push({actor:g.actor,scope:g.scope,t:g.t,at:g.v.at,activate:g.activate,source:c,candidate,laterContacts,ownChains,base:z.base,choice:z.choice,actual:g.actual,receipt:{admitted:dis.row.admitted,paid,code:end?.row.result.code??null,duration:end?.row.result.durationSeconds??0,endpoint:end?.row.end.position??null},actualNear,firstNearAt:near?.at??null,localChange:!!(before&&near&&same(context(before),context(near))&&!same(ambient(before),ambient(near))),before:before?{at:before.at,ambient:ambient(before)}:null,near:near?{at:near.at,ambient:ambient(near)}:null,observations,laterReuses:ownedLaterReuses});
 }
 eq(activeCount,d.ownSelectionRecords.length);eq(shadowCount,d.shadowReservations.length);eq(activeCount+shadowCount,d.noveltyDecisions.length);
 const active=sides.filter(r=>r.activate),byActor={};for(const r of active)(byActor[r.actor]??=[]).push(r.source.id);
 return {arm:d.noveltyArm,queries,reasons,activeCount,shadowCount,byActor,distinctActive:new Set(active.map(x=>locKey(x.scope,x.source))).size,paidNear:active.filter(x=>x.actualNear).length,localChanged:active.filter(x=>x.actualNear&&x.localChange).length,activeObserved:active.filter(x=>x.actualNear&&x.observations.length).length,actualLaterThermalReuse:active.flatMap(x=>x.laterReuses.filter(y=>y.arrival&&y.care.some(c=>c.endingStrain<c.startingStrain))).length,sides};
}
const arms=[analyze(multi),analyze(single),analyze(withheld)];
const result={checks,seed:multi.site.ecologySeed,authority:'actual optional broad visual novelty selections, private history and exact owned later outcomes; no task reward or learned external label',firstPrefix,secondPrefix,arms};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:result.seed,firstPrefix,secondPrefix,arms:arms.map(r=>({arm:r.arm,count:r.activeCount,shadow:r.shadowCount,byActor:r.byActor,distinct:r.distinctActive,near:r.paidNear,changed:r.localChanged,observed:r.activeObserved,reuses:r.actualLaterThermalReuse,sides:r.sides.map(x=>({actor:x.actor,at:x.at,active:x.activate,source:x.source.id,near:x.actualNear,observed:x.observations.length,contacts:x.laterContacts.length,chains:x.ownChains.length,code:x.receipt.code}))}))}));
