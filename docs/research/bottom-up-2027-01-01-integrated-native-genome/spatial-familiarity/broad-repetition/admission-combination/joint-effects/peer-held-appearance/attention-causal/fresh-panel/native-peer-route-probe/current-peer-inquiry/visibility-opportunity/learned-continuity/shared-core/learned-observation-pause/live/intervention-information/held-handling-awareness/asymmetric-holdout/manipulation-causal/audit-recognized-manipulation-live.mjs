import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const [active,rank,history,base]=process.argv.slice(3,7).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),arms=[active,rank,history];
const norm=(d,k)=>{if(k!=='final')return d[k];const x=structuredClone(d[k]);for(const y of x){ok(typeof y.discovery.changeMemory.worldId==='string');delete y.discovery.changeMemory.worldId;}return x;};
for(const d of arms){eq(d.site,base.site);eq(d.plannedSeconds,1800);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.recognizedOffers.length,d.recognizedDecisions.length);ok(d.recognizedOffers.length<=1);}
eq(active.recognizedArm,'active');eq(rank.recognizedArm,'rank-withheld');eq(history.recognizedArm,'own-history-withheld');
const controlHashes={};for(const k of Object.keys(base)){const b=norm(base,k);eq(norm(rank,k),b,'rank control '+k);eq(norm(history,k),b,'history control '+k);controlHashes[k]=hash(b);}
const g=active.recognizedDecisions[0]??null;eq(rank.recognizedDecisions.length,active.recognizedDecisions.length);eq(history.recognizedDecisions.length,active.recognizedDecisions.length);
const out=[],prefixHashes={};
const fields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','peerRouteQueries','appraisalEvents','spatialQueries','noveltyQueries','sampleQueries','needQueries','thermalQueries','jointChoices','peerAppearanceSelections','metabolicReceipts','authenticBodyFeedback','chainReceipts','socialPredictions','archiveForecasts','menuBodies','accepted','heldHandlingFrames'];
function receipt(d,t,actor,action){
 const rs=d.rows.filter(x=>x.actorId===actor&&x.t===t&&x.row.kind==='request');eq(rs.length,1);const req=rs[0],all=d.rows.filter(x=>same(x.row.token,req.row.token)),disp=all.find(x=>x.row.kind==='dispatch-return'),end=all.find(x=>x.row.kind==='completion');ok(disp);eq(disp.row.normalizedRequest,action);if(end){eq(end.row.request,action);eq(end.row.token,req.row.token);}return {request:req,dispatch:disp,completion:end??null};
}
if(g){
 for(const d of arms){const q=d.recognizedDecisions[0];for(const k of ['actor','t','at','scope','z','without','entry','learned','chains','samples','priorOwn','attempts','earlierEndpoint'])eq(q[k],g[k],k);eq(q.actual,d===active?g.z.choice.action:g.z.base.action);eq(q.evaluated,d===history?g.without:g.z);}
 eq(g.z.reason,'eligible-private-recognized-peer-manipulation');eq(g.without.reason,'no-strict-recognized-peer-gesture');
 const w=g.z.witness;eq(w.provenance,'recognized-visible-peer-gesture');eq(w.strictBoundary,true);ok(w.t<g.t&&g.t-w.t<=3600);eq(w.motor,g.z.choice.action.type);ok(w.target!==g.z.source);
 const port=base.heldGestureLive.find(x=>x.scope.actor===g.actor),peer=port.queries.find(x=>x.target===w.target&&x.end+15===w.t&&x.peer===w.peer);ok(peer);eq(peer.prediction.motor,w.motor);eq(peer.prediction.options[0].events,w.ownEvidenceEvents);
 const before=base.heldHandlingFrames.find(x=>x.actor===g.actor&&x.t===peer.start-15),after=base.heldHandlingFrames.find(x=>x.actor===g.actor&&x.t===peer.end+15),last=base.heldHandlingFrames.find(x=>x.actor===g.actor&&x.t===peer.end);ok(before&&after&&last);eq(before.peer.visibility,'still');eq(after.peer.visibility,'still');eq(last.peer.item.id,w.target);eq(cue(last.peer.item),w.cue);
 const supports=w.ownEvidenceEvents.map(e=>port.templates.find(r=>r.event===e));ok(supports.every(r=>r&&r.motor===w.motor&&r.end<peer.start));ok(new Set(supports.map(r=>r.target)).size>=2);
 for(const r of supports){const p=receipt(base,r.start,g.actor,{type:r.motor,targetId:r.target});ok(p.dispatch.row.admitted&&p.completion?.row.result.durationSeconds>0);eq(p.completion.row.eventId,r.event);}
 // Independent peer receipt is used here only after observer judgment.
 const truth=base.rows.filter(x=>x.actorId===w.peer&&x.row.kind==='completion'&&x.row.request?.targetId===w.target&&x.t>peer.end&&x.t-peer.end<=15);
 const truthProof=truth.map(x=>{const r=base.rows.find(y=>y.row.kind==='request'&&same(y.row.token,x.row.token));return r&&r.t<peer.start&&peer.start-r.t<=15?{request:r,completion:x}:null;}).filter(Boolean);
 eq(truthProof.length,1);eq(truthProof[0].completion.row.request.type,w.motor);
 for(const k of fields){const p=d=>d[k].filter(x=>x.t<g.t&&(k!=='contacts'||x.endTick<g.t));eq(p(active),p(base),'active before '+k);prefixHashes[k]=hash(p(base));}
 for(const d of arms){
  const q=d.recognizedDecisions[0],m=d.menus.find(x=>x.t===g.t&&x.view.actor===g.actor);ok(m);eq(m.actual,q.actual);eq(m.actualMatch,true);
  const p=receipt(d,g.t,g.actor,q.actual);ok(p.dispatch.row.admitted&&!p.dispatch.row.threw&&p.completion?.row.result.durationSeconds>0);
  const target=g.z.source,targetContacts=d.contacts.filter(x=>x.t>=g.t&&x.actorId===g.actor&&x.request.targetId===target).map(c=>({t:c.t,endTick:c.endTick,request:c.request,result:c.completion.result,event:c.completion.eventId,proof:classifyTypedOutcome(g.actor,c)}));
  const decisions=d.decisions.filter(x=>x.t>=g.t&&x.actor===g.actor&&x.action?.targetId===target);
  const samples=d.metabolicReceipts.filter(x=>x.t>=g.t&&x.actor===g.actor&&x.request.targetId===target).map(x=>({t:x.t,event:x.event,at:x.receipt.end.at,result:x.receipt.result}));
  const bodily=d.chainReceipts.filter(x=>x.t>=g.t&&x.record.actor===g.actor&&(x.record.sourceTarget===target||x.record.outputTarget===target)).map(x=>{const r=x.record,f=d.authenticBodyFeedback.find(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.feedback.id===r.feedbackId);ok(f&&f.authentic);eq(f.feedback.ingestionId,r.ingestionId);eq(f.feedback.actionId,r.secondEvent);return {record:r,physical:f};});
  const sampleEffects=[];
  for(const s of samples){ok(s.result.ok&&s.result.code==='SWALLOWED'&&s.result.durationSeconds>0&&s.result.ingestionId);const ev=d.authenticBodyFeedback.filter(y=>y.actor===g.actor&&y.feedback.ingestionId===s.result.ingestionId);
   for(const y of ev){ok(y.authentic===true);eq(y.feedback.actionId,s.event);eq(y.feedback.objectId,target);ok(y.feedback.at>s.at);const retained=d.final.find(x=>x.id===g.actor)?.discovery.effects.find(x=>x.id===y.feedback.id);if(retained){eq(retained.source,'experienced');eq(retained.ingestionId,s.result.ingestionId);eq(retained.actionId,s.event);eq(retained.effect,y.feedback.effect);}sampleEffects.push({sample:s,physical:y,retained:retained??null});}
  }
  const effects=d.accepted.filter(x=>x.actor===g.actor&&x.t>=g.t&&x.target===target),event=p.completion.row.eventId;
  const laterForecasts=d.forecasts.filter(x=>x.actorId===g.actor&&x.t>p.completion.t&&Object.values(x.prediction).some(r=>Array.isArray(r?.events)&&r.events.includes(event))).map(x=>({t:x.t,query:x.query,fromSpecific:x.prediction.hierarchical?.specificEvents?.includes(event)??false,fromOther:x.prediction.hierarchical?.otherEvents?.includes(event)??false,prediction:x.prediction.hierarchical}));
  const laterMatchedNew= laterForecasts.filter(x=>x.query.target!==target&&x.query.cue===g.z.cue&&x.query.motor===q.actual.type&&x.fromSpecific);
  out.push({arm:d.recognizedArm,gate:p,targetContacts,decisions,samples,bodily,sampleEffects,effects,laterForecasts,laterMatchedNew,peerTruth:truthProof[0],supports,totals:d.final.map(x=>({actor:x.id,absorbed:x.physiology.totals.absorbedKcal,available:x.physiology.availableEnergyKcal,metabolized:x.physiology.totals.metabolizedKcal}))});
 }
}
const result={checks,authority:'first genuine strict recognized held gesture inquiry only',seed:base.site.ecologySeed,gate:g,controlHashes,prefixHashes,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,gate:g&&{t:g.t,actor:g.actor,source:g.z.source,base:g.z.base.action,choice:g.z.choice.action},out:out.map(x=>({arm:x.arm,gate:x.gate.completion?.row.result,targetContacts:x.targetContacts.map(c=>[c.t,c.request.type,c.result.code]),samples:x.samples.map(y=>[y.at,y.result.code]),bodily:x.bodily.map(y=>[y.record.effect,y.record.recognizedAt]),sampleEffects:x.sampleEffects.map(y=>[y.physical.feedback.effect,y.physical.feedback.at,!!y.retained]),laterForecasts:x.laterForecasts.length,laterMatchedNew:x.laterMatchedNew.length,totals:x.totals}))}));
