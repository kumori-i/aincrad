import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';
const [shadow,active,base,ordinary]=process.argv.slice(2,6).map(p=>JSON.parse(fs.readFileSync(p))),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x);
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
for(const d of [shadow,active,base,ordinary]){const ids=d.final.map(n=>n.discovery.changeMemory.worldId);ok(ids.every(x=>typeof x==='string'&&/^[\da-f-]{36}$/i.test(x)));eq(new Set(ids).size,1);for(const n of d.final)n.discovery.changeMemory.worldId='validated-world-instance';eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);}
const fields=Object.keys(base);for(const f of fields)eq(shadow[f],base[f],f);eq(shadow.goalArm,'shadow');eq(active.goalArm,'active');eq(shadow.site,active.site);eq(shadow.seconds,active.seconds);eq(shadow.procedureOffers,active.procedureOffers);eq(shadow.goals,active.goals);eq(shadow.goalOffers.length,active.goalOffers.length);ok(shadow.goalOffers.length<=1);
let result=null,prefix={};
if(active.goalOffers.length){
 const [o]=active.goalOffers,[c]=shadow.goalOffers,t=o.t,actor=o.actor,s=o.scope,g=o.gate.goal,target=g.target,first=active.procedureOffers[0];
 eq(o.t,c.t);eq(o.scope,c.scope);eq(o.gate,c.gate);eq(o.actual,o.gate.choice.action);eq(c.actual,c.gate.base.action);ok(o.gate.gap>0&&o.gate.gap<1.5);
 eq(g.target,first.gate.origin.output);eq(g.originEvent,first.gate.origin.event);ok(g.formedAt<o.at&&g.formedAt>first.at);ok(g.completedTick<t);eq(g.actor,actor);
 const own=r=>r.actor===actor&&r.session===s.session&&r.epoch===s.epoch&&r.scene===s.scene;
 const acquired=base.contacts.map(ownCustody).filter(Boolean).find(r=>own(r)&&r.event===g.acquisitionEvent&&r.target===target);ok(acquired);eq(acquired.at,g.formedAt);eq(acquired.cue,g.cue);
 for(const path of g.paths){
  ok(new Set(path.support.map(x=>x.target)).size>=2);
  for(const x of path.support){const r=base.chainReceipts.map(q=>q.record).find(q=>own(q)&&q.recognitionEvent===x.event&&q.outputTarget===x.target);
   ok(r);eq(r.recognizedAt,x.at);eq(r.secondMotor,path.motor);eq(r.outputCue,g.cue);eq(r.effect,'sustained');eq(r[path.need],'easing');eq(r.pain,'none');ok(r.recognizedAt<first.at&&r.outputTarget!==target);}
 }
 for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries']){
  const before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<t,x=active[f].filter(before),y=shadow[f].filter(before);eq(x,y,f);prefix[f]=hash(x);
 }
 eq(active.appraisalEvents.filter(x=>x.at<o.at),shadow.appraisalEvents.filter(x=>x.at<o.at));prefix.appraisalEvents=hash(shadow.appraisalEvents.filter(x=>x.at<o.at));
 const sm=shadow.menus.find(m=>m.t===t&&m.view.actor===actor),am=active.menus.find(m=>m.t===t&&m.view.actor===actor);ok(sm&&am);eq(sm.view,am.view);eq(sm.trace.choices,am.trace.choices);eq(sm.trace.sequence,am.trace.sequence);eq(sm.trace.freeHand,am.trace.freeHand);eq(sm.actual,c.actual);eq(am.actual,o.actual);eq(sm.trace.selected,0);eq(am.trace.selected,o.gate.index);ok(sm.actualMatch&&am.actualMatch);ok(sm.view.inventory.includes(target));
 function examine(d,ordinaryArm=false){
  const origins=d.contacts.map(looseOrigin).filter(Boolean),grips=d.contacts.map(ownCustody).filter(Boolean),by=new Map();for(const x of d.rows){const k=key(x.row.token);if(!by.has(k))by.set(k,[]);by.get(k).push(x);}
  const samples=[...by.values()].map(sampleReceipt).filter(Boolean),allGrips=grips.filter(r=>own(r)&&r.target===target&&r.started>=first.at),allSamples=samples.filter(r=>own(r)&&r.target===target&&r.started>=first.at);
  const feedback=d.chainReceipts.map(x=>x.record).filter(r=>own(r)&&r.outputTarget===target&&allGrips.some(g=>g.event===r.firstEvent)&&allSamples.some(p=>p.event===r.secondEvent&&p.ingestion===r.ingestionId));
  const conservative=feedback.filter(r=>attestProcedure(r,origins,grips,samples,d.rows)!==null);
  const req=d.rows.find(x=>x.actorId===actor&&x.t===t&&x.row.kind==='request'),done=req?d.rows.find(x=>x.actorId===actor&&x.row.kind==='completion'&&key(x.row.token)===key(req.row.token))?.row:null;
  const gate=done?{request:done.request,result:done.result,event:done.eventId,at:done.end.at}:null;
  const peerIntervening=d.rows.filter(x=>x.actorId!==actor&&x.row.kind==='completion'&&x.row.result?.ok===true&&x.row.request?.targetId===target&&['grasp','release','pull','sample','catch'].includes(x.row.request.type)&&x.row.end.at>first.gate.origin.at&&x.row.end.at<g.formedAt).map(x=>({actor:x.actorId,event:x.row.eventId,at:x.row.end.at,motor:x.row.request.type}));
  return {gate:ordinaryArm?null:gate,grips:allGrips,samples:allSamples,feedback,conservative,peerIntervening,body:d.bodySamples.filter(x=>x.actor===actor).at(-1)?.body};
 }
 const v=examine(active),w=examine(shadow),b=examine(ordinary,true);
 if(v.gate)eq(v.gate.request,o.actual);if(w.gate)eq(w.gate.request,c.actual);
 const relief=x=>x.feedback.find(r=>r.effect==='sustained'&&r[o.gate.need]==='easing'),va=relief(v),wa=relief(w),ba=relief(b);
 const sample=v.samples.find(r=>r.event===v.gate?.event);
 const goalCompletion=sample?{sample,feedback:v.feedback.filter(r=>r.secondEvent===sample.event&&r.firstEvent===g.acquisitionEvent),conservative:v.conservative.filter(r=>r.secondEvent===sample.event&&r.firstEvent===g.acquisitionEvent)}:null;
 result={offer:o,firstOffer:first,goalCompletion,active:v,shadow:w,ordinary:b,reliefAdvanceOverSingle:va&&wa?wa.recognizedAt-va.recognizedAt:null,reliefAdvanceOverOrdinary:va&&ba?ba.recognizedAt-va.recognizedAt:null};
}else{for(const f of Object.keys(shadow).filter(k=>k!=='goalArm'))eq(active[f],shadow[f],f);}
const out={checks,seed:shadow.site.ecologySeed,exactShadowFields:fields.length,shadowHash:hash(Object.fromEntries(fields.map(k=>[k,shadow[k]]))),prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),result};
fs.writeFileSync(process.argv[6],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
