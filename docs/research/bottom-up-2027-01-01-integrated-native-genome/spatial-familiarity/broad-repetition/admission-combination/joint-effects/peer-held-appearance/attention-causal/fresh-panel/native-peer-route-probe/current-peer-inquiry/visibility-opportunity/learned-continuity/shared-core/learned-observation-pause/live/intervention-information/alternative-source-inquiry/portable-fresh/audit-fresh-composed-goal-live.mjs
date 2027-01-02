import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {classifyTypedOutcome} from './typed-outcome.mjs';import {formTentativeTransferGoal,queryTentativeTransferGoal} from './tentative-transfer-goal.mjs';
const [active,acqOnly,ownWithheld,rankWithheld,base]=process.argv.slice(3,8).map(x=>JSON.parse(fs.readFileSync(x)));let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fields=Object.keys(base),norm=(d,k)=>{if(k!=='final')return d[k];const x=structuredClone(d[k]);for(const n of x){ok(typeof n.discovery.changeMemory.worldId==='string');delete n.discovery.changeMemory.worldId;}return x;};
const arms=[active,acqOnly,ownWithheld,rankWithheld];
for(const d of arms){eq(d.site,base.site);eq(d.plannedSeconds,1800);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.alternativeOffers.length,d.alternativeDecisions.length);ok(d.alternativeOffers.length<=1);}
eq(active.alternativeArm,'active');eq(active.continuationArm,'active');eq(acqOnly.alternativeArm,'active');eq(acqOnly.continuationArm,'own-history-withheld');eq(ownWithheld.alternativeArm,'own-history-withheld');eq(rankWithheld.alternativeArm,'rank-withheld');
const controlHashes={};for(const k of fields){const b=norm(base,k);eq(norm(ownWithheld,k),b,'own history control '+k);eq(norm(rankWithheld,k),b,'rank control '+k);controlHashes[k]=hash(b);}
const prefixFields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','peerRouteQueries','appraisalEvents','spatialQueries','noveltyQueries','sampleQueries','needQueries','thermalQueries','jointChoices','peerAppearanceSelections','metabolicReceipts','authenticBodyFeedback','chainReceipts','socialPredictions','archiveForecasts','menuBodies','accepted'];
function preCompare(a,b,t){const hashes={};for(const k of prefixFields){const p=d=>d[k].filter(x=>x.t<t&&(k!=='contacts'||x.endTick<t));eq(p(a),p(b),'prefix '+k);hashes[k]=hash(p(a));}return hashes;}
function paid(d,g){
 const req=d.rows.filter(x=>x.actorId===g.actor&&x.t===g.t&&x.row.kind==='request');eq(req.length,1);const rs=d.rows.filter(x=>x.actorId===g.actor&&same(x.row.token,req[0].row.token)),dispatch=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
 ok(dispatch);eq(dispatch.row.normalizedRequest,g.actual);if(end){eq(end.row.request,g.actual);eq(end.row.token,req[0].row.token);}
 const menu=d.menus.find(x=>x.t===g.t&&x.view.actor===g.actor);ok(menu);eq(menu.actual,g.actual);eq(menu.actualMatch,true);
 return {request:req[0],dispatch,end:end??null};
}
function feedback(d,r){
 const f=d.authenticBodyFeedback.find(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.feedback.id===r.feedbackId);ok(f&&f.authentic===true);
 for(const k of ['effect','hunger','thirst','energy','pain','ingestionId'])eq(f.feedback[k],r[k]);eq(f.feedback.actionId,r.secondEvent);eq(f.feedback.objectId,r.outputTarget);ok(f.feedback.at<=r.recognizedAt);
 const sample=d.metabolicReceipts.find(x=>x.actor===r.actor&&x.event===r.secondEvent);ok(sample&&sample.receipt.result.ok&&sample.receipt.result.durationSeconds>0);eq(sample.receipt.result.code,'SWALLOWED');eq(sample.receipt.result.ingestionId,r.ingestionId);eq(sample.request.targetId,r.outputTarget);
 const contact=d.contacts.find(x=>x.actorId===r.actor&&x.completion.eventId===r.firstEvent);ok(contact);const p=classifyTypedOutcome(r.actor,contact);ok(p.ok&&['custody-acquired','material-detached'].includes(p.effect));eq(contact.request.targetId,r.sourceTarget);ok(r.acquiredAt<r.sampledAt&&r.sampledAt<r.recognizedAt);
 return {record:r,physical:f,acquire:{token:contact.completion.token,event:p.eventId,effect:p.effect},sample:{token:sample.receipt.token,result:sample.receipt.result,at:sample.receipt.end.at}};
}
const first=rankWithheld.alternativeDecisions[0];ok(first);
const acquisitionPre=preCompare(active,base,first.t);preCompare(acqOnly,base,first.t);
const continuation=active.continuationDecisions[0]??null;eq(acqOnly.continuationDecisions.length,active.continuationDecisions.length);
const out=[];let continuationPre=null;
for(const d of arms){const g=d.alternativeDecisions[0];ok(g);for(const k of ['actor','t','at','scope','z','without','body','lifecycle','trace'])eq(g[k],first[k],k);eq(g.actual,d===active||d===acqOnly?g.z.choice.action:g.z.base.action);const acquisition=paid(d,g),evidence=g.z.evidence.map(r=>feedback(base,r));ok(new Set(evidence.map(x=>x.record.ingestionId)).size>=2);
 let continuationPaid=null;
 if(d===active||d===acqOnly){
  eq(d.portableGoals,active.portableGoals);eq(d.continuationAcquisitions,active.continuationAcquisitions);
  if(continuation){const h=d.continuationDecisions[0];ok(h);for(const k of ['actor','t','at','scope','z','without','body','lifecycle','trace'])eq(h[k],continuation[k],k);eq(h.actual,d===active?h.z.choice.action:h.z.base.action);continuationPaid=paid(d,h);}
 }
 const source=g.z.source,chains=d.chainReceipts.filter(x=>x.t>g.t&&x.record.sourceTarget===source).map(x=>({t:x.t,...feedback(d,x.record)}));
 const samples=d.metabolicReceipts.filter(x=>x.t>g.t&&x.request.targetId===source).map(x=>({actor:x.actor,t:x.t,event:x.event,result:x.receipt.result,at:x.receipt.end.at}));
 const decisions=d.decisions.filter(x=>x.t>=g.t&&x.action?.targetId===source);
 const totals=d.final.map(x=>({actor:x.id,absorbedKcal:x.physiology.totals.absorbedKcal,metabolizedKcal:x.physiology.totals.metabolizedKcal,available:x.physiology.availableEnergyKcal,health:x.physiology.health,body:d.bodySamples.filter(y=>y.actor===x.id).at(-1)?.body}));
 out.push({alternativeArm:d.alternativeArm,continuationArm:d.continuationArm??null,acquisition,continuationPaid,goals:d.portableGoals??[],continuationCounts:d.continuationCounts??{},chains,samples,decisions,totals});
}
if(continuation){continuationPre=preCompare(active,acqOnly,continuation.t);eq(active.portableQueries[0],acqOnly.portableQueries[0]);}
else {for(const k of fields)eq(norm(active,k),norm(acqOnly,k),'no continuation whole '+k);}
const result={checks,seed:base.site.ecologySeed,first,continuation,acquisitionPre,continuationPre,controlHashes,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:result.seed,first:{actor:first.actor,t:first.t,source:first.z.source},continuation:continuation&&{actor:continuation.actor,t:continuation.t,choice:continuation.z.choice.action},out:out.map(x=>({arm:[x.alternativeArm,x.continuationArm],acquired:x.acquisition.end?.row.result?.code,continuation:x.continuationPaid?.end?.row.result?.code,goals:x.goals.length,chains:x.chains.map(c=>[c.record.actor,c.record.effect,c.record.recognizedAt]),samples:x.samples.length,totals:x.totals.map(y=>[y.actor,y.absorbedKcal,y.available])}))}));
