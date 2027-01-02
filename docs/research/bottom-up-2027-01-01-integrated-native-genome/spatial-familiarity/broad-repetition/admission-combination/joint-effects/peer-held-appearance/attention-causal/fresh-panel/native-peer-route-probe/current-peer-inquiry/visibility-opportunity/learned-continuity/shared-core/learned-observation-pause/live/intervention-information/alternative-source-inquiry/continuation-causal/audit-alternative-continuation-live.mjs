import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {classifyTypedOutcome} from './typed-outcome.mjs';
const [active,rank,history,base]=process.argv.slice(3,7).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),arms=[active,rank,history],fields=Object.keys(base);
for(const [d,arm] of [[active,'active'],[rank,'rank-withheld'],[history,'own-history-withheld']]){
 eq(d.site,base.site);eq(d.plannedSeconds,600);eq(d.alternativeArm,'active');eq(d.continuationArm,arm);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.continuationQueries.length,d.continuationDecisions.length);ok(d.continuationQueries.length<=1);eq(d.alternativeDecisions,base.alternativeDecisions);
}
// World instance UUID is generated independently per native run, not a learned state or outcome.
const normalized=(d,k)=>{if(k!=='final')return d[k];const x=structuredClone(d[k]);for(const n of x){ok(typeof n.discovery.changeMemory.worldId==='string');delete n.discovery.changeMemory.worldId;}return x;};
const controlHashes={};for(const k of fields){const b=normalized(base,k);eq(normalized(rank,k),b,'rank control '+k);eq(normalized(history,k),b,'history control '+k);controlHashes[k]=hash(b);}
const g=active.continuationDecisions[0]??null;eq(rank.continuationDecisions.length,active.continuationDecisions.length);eq(history.continuationDecisions.length,active.continuationDecisions.length);
const prefixFields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','peerRouteQueries','appraisalEvents','spatialQueries','noveltyQueries','sampleQueries','needQueries','thermalQueries','jointChoices','peerAppearanceSelections','metabolicReceipts','authenticBodyFeedback','chainReceipts','socialPredictions','archiveForecasts','menuBodies','accepted'];
const prefixHashes={},out=[];
function receipts(d,req){
 const siblings=d.rows.filter(x=>x.actorId===req.actorId&&same(x.row.token,req.row.token));
 const dispatch=siblings.find(x=>x.row.kind==='dispatch-return'),end=siblings.find(x=>x.row.kind==='completion');
 if(!dispatch)return {request:req,dispatch:null,end:null};
 eq(dispatch.row.token,req.row.token);
 if(end){eq(end.row.token,req.row.token);eq(end.row.request,dispatch.row.normalizedRequest);ok(end.t>=req.t);}
 return {request:req,dispatch,end:end??null};
}
function exactFeedback(d,record){
 const f=d.authenticBodyFeedback.find(x=>x.actor===record.actor&&x.epoch===record.epoch&&x.feedback.id===record.feedbackId);
 ok(f&&f.authentic===true,'physical feedback');eq(f.feedback.id,record.feedbackId);eq(f.feedback.ingestionId,record.ingestionId);eq(f.feedback.actionId,record.secondEvent);eq(f.feedback.objectId,record.outputTarget);for(const k of ['effect','hunger','thirst','energy','pain'])eq(f.feedback[k],record[k]);ok(f.feedback.at<=record.recognizedAt);
 const sample=d.metabolicReceipts.find(x=>x.actor===record.actor&&x.event===record.secondEvent);
 ok(sample&&sample.receipt.result.ok&&sample.receipt.result.durationSeconds>0,'paid sample');eq(sample.request.targetId,record.outputTarget);eq(sample.receipt.result.code,'SWALLOWED');eq(sample.receipt.result.ingestionId,record.ingestionId);eq(sample.receipt.end.at,record.sampledAt);
 const contact=d.contacts.find(x=>x.actorId===record.actor&&x.completion.eventId===record.firstEvent&&x.request.type===record.firstMotor&&x.request.targetId===record.sourceTarget);
 ok(contact,'earlier native acquisition');const p=classifyTypedOutcome(record.actor,contact);ok(p.ok&&['custody-acquired','material-detached'].includes(p.effect),'authenticated acquisition');ok(record.acquiredAt<record.sampledAt&&record.sampledAt<record.recognizedAt);
 return {record,physicalFeedback:f,acquisition:{token:contact.completion.token,event:contact.completion.eventId,effect:p.effect,end:contact.completion.end,code:contact.completion.result.code},sample:{event:sample.event,token:sample.receipt.token,code:sample.receipt.result.code,duration:sample.receipt.result.durationSeconds,at:sample.receipt.end.at}};
}
if(g){
 for(const d of arms){const x=d.continuationDecisions[0];for(const k of ['actor','t','at','scope','z','without','body','lifecycle','trace'])eq(x[k],g[k],k);eq(x.actual,d===active?g.z.choice.action:g.z.base.action);eq(x.evaluated,d===history?g.without:g.z);}
 eq(g.z.reason,'eligible-private-alternative-continuation');eq(g.without.reason,'no-private-prerequisite-continuation-support');eq(g.z.choice.action.targetId,g.z.base.action.targetId);
 for(const k of prefixFields){const p=x=>x[k].filter(v=>v.t<g.t&&(k!=='contacts'||v.endTick<g.t));eq(p(active),p(base),'matched pre '+k);prefixHashes[k]=hash(p(active));}
 const pre=g.z.evidence.map(r=>exactFeedback(base,r));ok(new Set(pre.map(x=>x.record.ingestionId)).size>=2);
 for(const d of arms){
  const x=d.continuationDecisions[0],menu=d.menus.find(y=>y.t===g.t&&y.view.actor===g.actor);ok(menu);eq(menu.actual,x.actual);eq(menu.actualMatch,true);
  const reqs=d.rows.filter(y=>y.t===g.t&&y.actorId===g.actor&&y.row.kind==='request');eq(reqs.length,1);const gate=receipts(d,reqs[0]);
  ok(gate.dispatch&&gate.dispatch.row.admitted===true&&gate.dispatch.row.threw===false&&gate.end,'paid gate');eq(gate.dispatch.row.normalizedRequest,x.actual);ok(gate.end.row.result.durationSeconds>0);
  const acq=d.continuationAcquisitions[0];eq(acq,g.z.acquisition);const contact=d.contacts.find(x=>x.actorId===g.actor&&x.completion.eventId===acq.event);ok(contact);const proof=classifyTypedOutcome(g.actor,contact);ok(proof.ok&&proof.effect==='custody-acquired');eq(proof.token,acq.token);eq(proof.heldTarget,acq.output);ok(acq.endTick<g.t);
  const source=g.z.source,related=d.chainReceipts.filter(y=>y.t>g.t&&y.record.actor===g.actor&&y.record.sourceTarget===source),authenticated=related.map(y=>({t:y.t,...exactFeedback(d,y.record)}));
  const targetContacts=d.contacts.filter(y=>y.t>=g.t&&y.actorId===g.actor&&y.request.targetId===source).map(c=>({t:c.t,endTick:c.endTick,action:c.request,token:c.completion.token,event:c.completion.eventId,result:c.completion.result,proof:classifyTypedOutcome(g.actor,c)}));
  const targetDecisions=d.decisions.filter(y=>y.t>=g.t&&y.actor===g.actor&&y.action.targetId===source);
  const targetSamples=d.metabolicReceipts.filter(y=>y.t>=g.t&&y.actor===g.actor&&y.request.targetId===source).map(x=>({t:x.t,event:x.event,request:x.request,result:x.receipt.result,token:x.receipt.token}));
  const relief=authenticated.filter(y=>y.record.effect==='sustained'&&y.record.pain==='none'&&g.z.needs.some(n=>y.record[n]==='easing'));
  const laterOwnDifferent=d.chainReceipts.filter(y=>y.t>g.t&&y.record.actor===g.actor&&y.record.sourceTarget!==source&&!g.z.evidence.some(r=>r.sourceTarget===y.record.sourceTarget)&&y.record.sourceCue===g.z.acquisition.sourceCue).map(x=>({t:x.t,record:x.record}));
  const otherSamples=d.metabolicReceipts.filter(y=>y.t>=g.t&&y.actor!==g.actor&&y.request.targetId===source).map(y=>({actor:y.actor,t:y.t,event:y.event,result:y.receipt.result}));
  const otherRelief=d.chainReceipts.filter(y=>y.t>g.t&&y.record.actor!==g.actor&&y.record.sourceTarget===source).map(y=>({t:y.t,...exactFeedback(d,y.record)}));
  out.push({arm:d.continuationArm,gate,acq,priorEvidence:pre,targetContacts,targetDecisions,targetSamples,authenticated,firstRelief:relief[0]?.record??null,laterOwnDifferent,otherSamples,otherRelief,lifeTotals:d.final.map(y=>({actor:y.id,absorbedKcal:y.physiology.totals.absorbedKcal,metabolizedKcal:y.physiology.totals.metabolizedKcal,available:y.physiology.availableEnergyKcal,body:d.bodySamples.filter(z=>z.actor===y.id).at(-1)?.body})),finalBody:d.bodySamples.filter(y=>y.actor===g.actor).at(-1)?.body??null});
 }
}
const result={checks,calibrationOnly:true,seed:base.site.ecologySeed,gate:g,controlHashes,prefixHashes,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({checks,gate:g&&{t:g.t,actor:g.actor,at:g.at,source:g.z.source,base:g.z.base.action,choice:g.z.choice.action},out:out.map(x=>({arm:x.arm,gate:x.gate.end?.row.result,targetContacts:x.targetContacts.map(c=>[c.t,c.action.type,c.result.code]),samples:x.targetSamples.map(y=>[y.t,y.result.code]),firstRelief:x.firstRelief,additional:x.laterOwnDifferent.length}))}));
