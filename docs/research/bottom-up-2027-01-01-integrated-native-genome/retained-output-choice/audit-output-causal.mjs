import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';
import {cue} from './peer-cue.mjs';
const [shadow,active,base]=process.argv.slice(2,5).map(p=>JSON.parse(fs.readFileSync(p))),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x);
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
for(const d of [shadow,active,base]){const ids=d.final.map(n=>n.discovery.changeMemory.worldId);ok(ids.every(x=>typeof x==='string'&&/^[\da-f-]{36}$/i.test(x)));eq(new Set(ids).size,1);for(const n of d.final)n.discovery.changeMemory.worldId='validated-world-instance';eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);}
const fields=Object.keys(base);for(const f of fields)eq(shadow[f],base[f],f);eq(shadow.procedureArm,'shadow');eq(active.procedureArm,'active');eq(shadow.site,active.site);eq(shadow.seconds,active.seconds);
eq(shadow.procedureOffers.length,active.procedureOffers.length,'same number one-shot offers');ok(shadow.procedureOffers.length<=1);
let outcome=null,prefix={};
if(active.procedureOffers.length){
 const [offer]=active.procedureOffers,[control]=shadow.procedureOffers,t=offer.t,actor=offer.actor,scope=offer.scope,target=offer.gate.origin.output,gate=offer.gate;
 eq(offer.t,control.t);eq(actor,control.actor);eq(scope,control.scope);eq(gate,control.gate);eq(offer.actual,gate.choice.action);eq(control.actual,gate.base.action);eq(gate.continuityGuaranteed,false);ok(gate.gap>0&&gate.gap<1.5);
 for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries']){
  const before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<t,x=active[f].filter(before),y=shadow[f].filter(before);eq(x,y,f);prefix[f]=hash(x);
 }
 eq(active.appraisalEvents.filter(x=>x.at<offer.at),shadow.appraisalEvents.filter(x=>x.at<offer.at));prefix.appraisalEvents=hash(shadow.appraisalEvents.filter(x=>x.at<offer.at));
 const sm=shadow.menus.find(m=>m.t===t&&m.view.actor===actor),am=active.menus.find(m=>m.t===t&&m.view.actor===actor);ok(sm&&am);
 eq(sm.view,am.view);eq(sm.trace.choices,am.trace.choices);eq(sm.trace.sequence,am.trace.sequence);eq(sm.trace.freeHand,am.trace.freeHand);eq(sm.actual,gate.base.action);eq(am.actual,gate.choice.action);
 ok(sm.actualMatch&&am.actualMatch);eq(sm.trace.selected,0);eq(am.trace.selected,gate.index);
 const so=shadow.contacts.map(looseOrigin).filter(Boolean).find(r=>r.actor===actor&&r.session===scope.session&&r.event===gate.origin.event&&r.output===target);
 ok(so);eq(so.at,gate.origin.at);ok(so.at<offer.at);eq(so.outputCue,gate.origin.outputCue);eq(so.source,gate.origin.source);
 const own=r=>r.actor===actor&&r.session===scope.session&&r.epoch===scope.epoch&&r.scene===scope.scene;
 for(const p of gate.priorGrip){const q=shadow.contacts.map(ownCustody).filter(Boolean).find(r=>own(r)&&r.event===p.event&&r.target===p.target);ok(q);eq(q.at,p.at);eq(q.motor,p.motor);eq(q.cue,gate.origin.outputCue);ok(q.at<offer.at&&q.target!==target);}
 for(const p of gate.priorBody){const q=shadow.chainReceipts.map(x=>x.record).find(r=>own(r)&&r.recognitionEvent===p.event&&r.outputTarget===p.target);ok(q);eq(q.recognizedAt,p.at);eq(q.outputCue,gate.origin.outputCue);eq(q.effect,'sustained');eq(q.pain,'none');ok(q.recognizedAt<offer.at&&q.outputTarget!==target);ok(p.need.every(n=>q[n]==='easing'));}
 function examine(d){
  const origin=d.contacts.map(looseOrigin).filter(Boolean),grips=d.contacts.map(ownCustody).filter(Boolean),by=new Map();for(const x of d.rows){const k=key(x.row.token);if(!by.has(k))by.set(k,[]);by.get(k).push(x);}
  const samples=[...by.values()].map(sampleReceipt).filter(Boolean),grip=grips.find(r=>own(r)&&r.target===target&&r.started>=offer.at);
  const sample=grip?samples.find(r=>own(r)&&r.target===target&&r.started>grip.at):null;
  const feedback=sample?d.chainReceipts.map(x=>x.record).filter(r=>own(r)&&r.outputTarget===target&&r.firstEvent===grip.event&&r.secondEvent===sample.event&&r.ingestionId===sample.ingestion):[];
  const clean=feedback.filter(r=>attestProcedure(r,origin,grips,samples,d.rows)!==null);
  const request=d.rows.find(x=>x.actorId===actor&&x.t===t&&x.row.kind==='request'),completion=request?d.rows.find(x=>x.actorId===actor&&x.row.kind==='completion'&&key(x.row.token)===key(request.row.token))?.row:null;
  const score=completion?{request:completion.request,result:completion.result,endAt:completion.end.at,event:completion.eventId}:null;
  const allGrips=grips.filter(r=>own(r)&&r.target===target&&r.started>=offer.at),allSamples=samples.filter(r=>own(r)&&r.target===target&&r.started>=offer.at);
  const allFeedback=d.chainReceipts.map(x=>x.record).filter(r=>own(r)&&r.outputTarget===target&&allGrips.some(g=>g.event===r.firstEvent)&&allSamples.some(p=>p.event===r.secondEvent&&p.ingestion===r.ingestionId));
  const allConservative=allFeedback.filter(r=>attestProcedure(r,origin,grips,samples,d.rows)!==null);
  const body=d.bodySamples.filter(r=>r.actor===actor).at(-1)?.body;
  return {atGate:score,grip:grip??null,sample:sample??null,feedback,conservative:clean,allGrips:allGrips.length,allSamples:allSamples.length,allFeedback,allConservative,body,ownOtherActions:d.decisions.filter(x=>x.actor===actor&&x.at>=offer.at&&x.at<(grip?.at??Infinity)).length};
 }
 const s=examine(shadow),v=examine(active);
 if(v.atGate)eq(v.atGate.request,offer.actual);if(s.atGate)eq(s.atGate.request,control.actual);
 const firstGripAdvance=v.grip&&s.grip?s.grip.at-v.grip.at:null;
 const firstRelief=x=>x.allFeedback.find(r=>r.effect==='sustained'&&gate.needs.some(n=>r[n]==='easing'));
 const sa=firstRelief(s),va=firstRelief(v),reliefAdvance=sa&&va?sa.recognizedAt-va.recognizedAt:null;
 outcome={offer:{actor,scope,t,at:offer.at,originAge:offer.at-so.at,gate},shadow:s,active:v,firstGripAdvance,reliefAdvance};
}else{for(const f of Object.keys(shadow).filter(k=>k!=='procedureArm'))eq(active[f],shadow[f],f);}
const result={checks,seed:shadow.site.ecologySeed,exactShadowFields:fields.length,shadowHash:hash(Object.fromEntries(fields.map(k=>[k,shadow[k]]))),prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),outcome};
fs.writeFileSync(process.argv[5],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
