import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {classifyTypedOutcome} from './typed-outcome.mjs';import {formTentativeTransferGoal,queryTentativeTransferGoal} from './tentative-transfer-goal.mjs';import {cue,bodyAllows} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let checks=0;const ok=(x,k)=>{a.ok(x,k);checks++},eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},norm=(d,k)=>{if(k!=='final')return d[k];const x=structuredClone(d[k]);for(const n of x){ok(typeof n.discovery.changeMemory.worldId==='string');delete n.discovery.changeMemory.worldId;}return x;};
const prefixFields=['decisions','rows','frames','menus','forecasts','contacts','bodySamples','peerRouteQueries','appraisalEvents','spatialQueries','noveltyQueries','sampleQueries','needQueries','thermalQueries','jointChoices','peerAppearanceSelections','metabolicReceipts','authenticBodyFeedback','chainReceipts','socialPredictions','archiveForecasts','menuBodies','accepted'];
const out=[];
function formationAudit(d){
 const rows=[];
 for(const x of d.naturalFormations){
  const {offer,receipt,goal}=x,scope={actor:offer.actor,session:offer.session,epoch:offer.epoch,scene:offer.scene};
  const m=d.menus.find(q=>q.t===offer.tick&&q.view.actor===offer.actor),c=d.contacts.find(q=>q.t===offer.tick&&q.actorId===offer.actor);ok(m&&c);eq(m.trace.selected,0);eq(m.actual,offer.action);eq(m.actualMatch,true);
  const p=classifyTypedOutcome(offer.actor,c);ok(p.ok&&['custody-acquired','material-detached'].includes(p.effect));eq(p.eventId,receipt.event);eq(p.clock.endedAt,receipt.at);
  eq(formTentativeTransferGoal(scope,offer,receipt,offer.prior),goal);
  const future=d.menus.filter(q=>q.view.actor===offer.actor&&q.t>receipt.endTick&&q.at<=receipt.at+60&&q.view.epoch===scope.epoch&&q.view.scene===scope.scene);
  let natural=null;
  for(const q of future){
   const b=d.menuBodies.find(y=>y.actor===offer.actor&&y.t===q.t),o=q.view.objects.find(y=>y.id===goal.output);if(!b||!o)continue;
   const earlier=d.chainReceipts.map(x=>x.record).filter(r=>r.actor===scope.actor&&r.session===scope.session&&r.epoch===scope.epoch&&r.scene===scope.scene&&r.recognizedAt<q.at).slice(-64);
   const observation={...scope,at:q.at,tick:q.t,output:goal.output,outputCue:cue(o),outputHeld:q.view.inventory.includes(goal.output),protected:q.need!=='understanding'||!q.actualMatch||q.trace.sequence===0||q.trace.freeHand===0||q.trace.selected!==0||!bodyAllows(b.body,b.lifecycle),needs:relevantNeeds(b.body).filter(x=>['hunger','energy'].includes(x))};
   const z=queryTentativeTransferGoal(scope,goal,observation,earlier,d.decisions);
   if(z.reason==='tentative-continuation-supported'&&q.actual.type===z.motor&&q.actual.targetId===z.target){
    const sample=d.metabolicReceipts.find(y=>y.actor===scope.actor&&y.request.type===z.motor&&y.request.targetId===z.target&&y.receipt.end.at>q.at),r=sample&&d.chainReceipts.find(y=>y.record.actor===scope.actor&&y.record.firstEvent===receipt.event&&y.record.secondEvent===sample.event&&y.record.effect==='sustained');
    if(sample){const request=d.rows.find(x=>x.actorId===scope.actor&&x.t===q.t&&x.row.kind==='request'&&same(x.row.token,sample.receipt.token));ok(request&&sample.receipt.result.ok&&sample.receipt.result.durationSeconds>0);eq(sample.receipt.result.code,'SWALLOWED');if(r){const fx=d.authenticBodyFeedback.find(y=>y.actor===scope.actor&&y.epoch===scope.epoch&&y.feedback.id===r.record.feedbackId);ok(fx&&fx.authentic===true);eq(fx.feedback.ingestionId,sample.receipt.result.ingestionId);eq(fx.feedback.actionId,sample.event);eq(fx.feedback.effect,r.record.effect);eq(fx.feedback.energy,r.record.energy);eq(fx.feedback.hunger,r.record.hunger);}}
    natural={at:q.at,t:q.t,actual:q.actual,sample:sample?{event:sample.event,result:sample.receipt.result,at:sample.receipt.end.at}:null,relief:r?.record??null};break;
   }
  }
  rows.push({scope,goal,offerAt:offer.at,receipt,natural});
 }
 return rows;
}
for(let i=3;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),b=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(d.site,b.site);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.naturalQueries.length,d.naturalDecisions.length);ok(d.naturalQueries.length<=1);
 const g=d.naturalDecisions[0]??null,hashes={};
 if(d.naturalArm!=='active'||!g){for(const k of Object.keys(b)){const y=norm(b,k);eq(norm(d,k),y,k);hashes[k]=hash(y);}}
 else for(const k of prefixFields){const p=x=>x[k].filter(y=>y.t<g.t&&(k!=='contacts'||y.endTick<g.t));eq(p(d),p(b),'prefix '+k);hashes[k]=hash(p(b));}
 let outcome=null;
 if(g){
  eq(g.result.without.reason,'private-evidence-revised');eq(g.actual,d.naturalArm==='active'?g.result.choice.action:g.result.base.action);
  const req=d.rows.find(x=>x.t===g.t&&x.actorId===g.actor&&x.row.kind==='request');ok(req);const rows=d.rows.filter(x=>same(x.row.token,req.row.token)),dispatch=rows.find(x=>x.row.kind==='dispatch-return'),end=rows.find(x=>x.row.kind==='completion');ok(dispatch);eq(dispatch.row.normalizedRequest,g.actual);if(end){eq(end.row.request,g.actual);eq(end.row.token,req.row.token);}
  const source=g.result.goal.source,output=g.result.goal.output;
  const chains=d.chainReceipts.filter(x=>x.t>g.t&&x.record.sourceTarget===source&&x.record.outputTarget===output).map(y=>{const r=y.record,f=d.authenticBodyFeedback.find(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.feedback.id===r.feedbackId),s=d.metabolicReceipts.find(x=>x.actor===r.actor&&x.event===r.secondEvent);ok(f&&f.authentic===true&&s);eq(f.feedback.ingestionId,r.ingestionId);eq(s.receipt.result.ingestionId,r.ingestionId);eq(s.request.targetId,r.outputTarget);ok(s.receipt.result.ok&&s.receipt.result.durationSeconds>0);return {record:r,physical:f,sample:{event:s.event,result:s.receipt.result,at:s.receipt.end.at}};});
  const actualDecisions=d.decisions.filter(x=>x.t>=g.t&&x.action?.targetId===output),totals=d.final.map(x=>({actor:x.id,absorbed:x.physiology.totals.absorbedKcal,available:x.physiology.availableEnergyKcal,metabolized:x.physiology.totals.metabolizedKcal}));
  outcome={request:req,dispatch,end:end??null,chains,actualDecisions,totals};
 }
 out.push({seed:d.site.ecologySeed,seconds:d.plannedSeconds,arm:d.naturalArm,hashes,counters:d.naturalCounts,formations:formationAudit(d),gate:g,outcome});
}
const result={checks,authority:'only optional continuation in active arm',out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,arm:x.arm,formations:x.formations.length,ordinaryCompletions:x.formations.filter(y=>y.natural).length,gate:x.gate&&[x.gate.t,x.gate.actor,x.gate.actual],outcome:x.outcome&&{code:x.outcome.end?.row.result.code,chains:x.outcome.chains.map(c=>[c.record.actor,c.record.effect,c.record.recognizedAt]),totals:x.outcome.totals}}))}));
