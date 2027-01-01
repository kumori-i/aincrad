import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {ownCustody,looseOrigin,sampleReceipt,attestProcedure} from './native-loose-port.mjs';
const [shadow,active]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p))),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex');let checks=0;
const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
for(const d of [shadow,active]){
 const ids=d.final.map(x=>x.discovery.changeMemory.worldId);ok(ids.every(x=>typeof x==='string'&&/^[\da-f-]{36}$/i.test(x)));eq(new Set(ids).size,1);for(const n of d.final)n.discovery.changeMemory.worldId='validated-world-instance';
 eq(d.residueArm,'on');eq(d.procedureArm,'active');eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);
}
eq(shadow.site,active.site);eq(shadow.seconds,active.seconds);eq(shadow.goalArm,'shadow');eq(active.goalArm,'active');eq(shadow.procedureOffers,active.procedureOffers);eq(shadow.goals,active.goals);eq(shadow.goalOffers.length,active.goalOffers.length);ok(shadow.goalOffers.length<=1);
let outcome=null,prefix={},noOpportunity=null;
if(!active.goalOffers.length){
 for(const f of Object.keys(shadow).filter(k=>k!=='goalArm'))eq(shadow[f],active[f],f);
 noOpportunity={initialCustodyChoices:shadow.procedureOffers.length,formedGoals:shadow.goals.length,goalChoices:0,allSharedFields:Object.keys(shadow).length-1,behaviorHash:hash(Object.fromEntries(Object.entries(shadow).filter(([k])=>k!=='goalArm')))};
}else{
 const x=active.goalOffers[0],y=shadow.goalOffers[0],t=x.t,actor=x.actor,s=x.scope,g=x.gate.goal,target=g.target,first=active.procedureOffers[0];eq(x.scope,y.scope);eq(x.t,y.t);eq(x.gate,y.gate);eq(x.actual,x.gate.choice.action);eq(y.actual,y.gate.base.action);ok(x.gate.gap>0&&x.gate.gap<1.5);eq(g.target,first.gate.origin.output);eq(g.actor,actor);ok(g.formedAt>first.at&&g.formedAt<x.at);
 const own=q=>q.actor===actor&&q.session===s.session&&q.epoch===s.epoch&&q.scene===s.scene;
 const source=shadow.contacts.map(looseOrigin).filter(Boolean).find(r=>own(r)&&r.event===first.gate.origin.event&&r.output===target);ok(source);eq(source.at,first.gate.origin.at);eq(source.source,first.gate.origin.source);eq(source.outputCue,first.gate.origin.outputCue);ok(source.at<first.at&&source.paid>0);
 for(const prior of first.gate.priorGrip){const r=shadow.contacts.map(ownCustody).filter(Boolean).find(r=>own(r)&&r.event===prior.event&&r.target===prior.target);ok(r);eq(r.at,prior.at);eq(r.motor,prior.motor);eq(r.cue,source.outputCue);ok(r.at<first.at&&r.target!==target&&r.paid>0);}
 for(const prior of first.gate.priorBody){const r=shadow.chainReceipts.map(q=>q.record).find(r=>own(r)&&r.recognitionEvent===prior.event&&r.outputTarget===prior.target);ok(r);eq(r.recognizedAt,prior.at);eq(r.outputCue,source.outputCue);eq(r.effect,'sustained');eq(r.pain,'none');ok(r.recognizedAt<first.at&&r.outputTarget!==target);ok(prior.need.every(n=>r[n]==='easing'));}
 const held=shadow.contacts.map(ownCustody).filter(Boolean).find(r=>own(r)&&r.event===g.acquisitionEvent&&r.target===target);ok(held);eq(held.at,g.formedAt);eq(held.cue,g.cue);
 for(const p of g.paths){ok(new Set(p.support.map(r=>r.target)).size>=2);for(const z of p.support){const r=shadow.chainReceipts.map(q=>q.record).find(q=>own(q)&&q.recognitionEvent===z.event&&q.outputTarget===z.target);ok(r);eq(r.recognizedAt,z.at);eq(r.secondMotor,p.motor);eq(r.outputCue,g.cue);eq(r.effect,'sustained');eq(r[p.need],'easing');ok(r.recognizedAt<first.at&&r.outputTarget!==target);}}
 for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','metabolicReceipts','digestiveTransfers','authenticBodyFeedback']){
   const before=q=>(q.endTick??q.t??q.observedAt??q.q?.t)<t,a0=active[f].filter(before),b0=shadow[f].filter(before);eq(a0,b0,f);prefix[f]=hash(a0);
 }
 eq(active.appraisalEvents.filter(z=>z.at<x.at),shadow.appraisalEvents.filter(z=>z.at<x.at));prefix.appraisalEvents=hash(shadow.appraisalEvents.filter(z=>z.at<x.at));
 const am=active.menus.find(m=>m.t===t&&m.view.actor===actor),sm=shadow.menus.find(m=>m.t===t&&m.view.actor===actor);ok(am&&sm);eq(am.view,sm.view);eq(am.trace.choices,sm.trace.choices);eq(am.trace.sequence,sm.trace.sequence);eq(am.trace.freeHand,sm.trace.freeHand);eq(am.actual,x.actual);eq(sm.actual,y.actual);ok(am.view.inventory.includes(target));ok(am.actualMatch&&sm.actualMatch);
 function results(d){
  const by=new Map();for(const r of d.rows){const k=key(r.row.token);if(!by.has(k))by.set(k,[]);by.get(k).push(r);}
  const req=d.rows.find(r=>r.actorId===actor&&r.t===t&&r.row.kind==='request'),done=req?by.get(key(req.row.token)).find(r=>r.row.kind==='completion')?.row:null;
  const origins=d.contacts.map(looseOrigin).filter(Boolean),grips=d.contacts.map(ownCustody).filter(r=>r&&own(r)&&r.target===target&&r.started>=first.at),samples=[...by.values()].map(sampleReceipt).filter(r=>r&&own(r)&&r.target===target&&r.started>=first.at);
  const feedback=d.chainReceipts.map(q=>q.record).filter(r=>own(r)&&r.outputTarget===target&&grips.some(q=>q.event===r.firstEvent)&&samples.some(q=>q.event===r.secondEvent&&q.ingestion===r.ingestionId));
  const conservative=feedback.filter(r=>attestProcedure(r,origins,d.contacts.map(ownCustody).filter(Boolean),[...by.values()].map(sampleReceipt).filter(Boolean),d.rows)!==null);
  const auth=d.authenticBodyFeedback.filter(q=>q.actor===actor&&q.feedback.objectId===target&&samples.some(r=>r.ingestion===q.feedback.ingestionId&&r.event===q.feedback.actionId));
  const metabolic=d.metabolicReceipts.find(r=>r.actor===actor&&r.t===done?.end?.at*60&&r.event===done.eventId)??d.metabolicReceipts.find(r=>r.actor===actor&&r.event===done?.eventId)??null;
  return {gate:done?{request:done.request,result:done.result,event:done.eventId,at:done.end.at}:null,grips,samples,feedback,conservative,auth,metabolic:metabolic?{before:metabolic.before?{pending:metabolic.before.pending,residues:metabolic.before.residues,mass:metabolic.before.mass}:null,after:{pending:metabolic.after.pending,residues:metabolic.after.residues,mass:metabolic.after.mass},result:metabolic.receipt.result}:null};
 }
 const v=results(active),w=results(shadow);if(v.gate)eq(v.gate.request,x.actual);if(w.gate)eq(w.gate.request,y.actual);
 const actual=v.samples.find(r=>r.event===v.gate?.event),body=v.feedback.filter(r=>r.secondEvent===actual?.event&&r.firstEvent===g.acquisitionEvent);
 let transferProof=null;
 if(actual){
  const met=active.metabolicReceipts.find(q=>q.actor===actor&&q.event===actual.event),tr=active.digestiveTransfers.find(q=>q.t===met?.t&&q.event.actorId===actor&&q.event.target===target);ok(met&&tr&&met.before);
  eq(tr.event.ingestion.ingestionId,actual.ingestion);eq(met.receipt.result.ingestionId,actual.ingestion);
  const input=met.after.physical.find(r=>r.id===actual.ingestion);ok(input);eq(input.actionId,actual.event);eq(input.objectId,target);
  const near=(u,v,m)=>ok(Number.isFinite(u)&&Number.isFinite(v)&&Math.abs(u-v)<1e-6,m);
  for(const k of ['massGrams','energyKcal','waterMl'])near(tr.event.before[k]-tr.event.after[k],tr.event.portion[k],k+' finite transfer');
  near(input.originalMassGrams,tr.event.portion.massGrams,'ingest mass');near(input.originalKcal,tr.event.portion.energyKcal,'ingest kcal');near(input.originalWaterMl,tr.event.portion.waterMl,'ingest water');
  near(tr.event.after.humanRemovedKcal-tr.event.before.humanRemovedKcal,input.originalKcal,'ledger');
  for(const r of body){ok(v.auth.some(q=>q.authentic&&q.feedback.id===r.feedbackId&&q.feedback.ingestionId===actual.ingestion&&q.feedback.actionId===actual.event&&q.feedback.effect===r.effect));}
  transferProof={portion:tr.event.portion,oldCount:met.before.pending+met.before.residues,physicalMassBefore:met.before.mass,physBefore:met.before.pending,residuesBefore:met.before.residues,physAfter:met.after.pending,residuesAfter:met.after.residues,authenticFeedback:body.length,transaction:tr.event};
 }
 const intervening=shadow.rows.filter(q=>q.row.kind==='completion'&&q.row.result?.ok===true&&q.row.request?.targetId===target&&['grasp','release','pull','sample','catch'].includes(q.row.request.type)&&q.row.end.at>source.at&&q.row.end.at<held.started).map(q=>({actor:q.actorId,motor:q.row.request.type,at:q.row.end.at,event:q.row.eventId}));
 outcome={offer:x,firstOffer:first,originAge:first.at-source.at,goalAge:x.at-g.formedAt,actualGoalSample:actual??null,goalBodyFeedback:body,transferProof,intervening,active:v,shadow:w};
}
const out={checks,seed:active.site.ecologySeed,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),noOpportunity,outcome,ecologyValid:true};fs.writeFileSync(process.argv[4],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
