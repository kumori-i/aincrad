import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest,outcomes} from './native-prediction-port.mjs';import {attestRoute} from './native-route-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,CUTOFF=57600;
const fields=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','chainEnded','intentionEvents','proposals','waterEndpoints','waterFeedback','proofDiagnostics'];
let checks=0;const modes=[];
for(const mode of ['unified-active','unified-shadow']){
 const original=read('../native-opportunity-enriched/unified-'+mode+'-0.json'),long=read('unified-'+mode+'-0.json');
 a.equal(original.seconds,960);a.equal(long.seconds,1920);a.deepEqual(original.site,long.site);checks+=3;
 const prefixHashes={};
 for(const k of fields){const partial=long[k].filter(x=>x.t<=CUTOFF);a.deepEqual(partial,original[k],k);prefixHashes[k]=hash(partial);checks++;}
 a.deepEqual(long.contacts.filter(c=>c.endTick<=CUTOFF),original.contacts);a.deepEqual(long.hypotheses.filter(c=>c.q.t<=CUTOFF),original.hypotheses);checks+=2;
 const decisions=long.decisions.filter(d=>d.t>CUTOFF),needs={};for(const d of decisions)inc(needs,d.actor+':'+d.need);
 const proposals=[],counts={};
 for(const p of long.proposals.filter(p=>p.t>CUTOFF)){
  const applied=p.selected===p.proposal.index;inc(counts,'proposal:'+p.proposal.kind);if(applied)inc(counts,'activated:'+p.proposal.kind);
  let result={effect:'unknown'},c=long.contacts.find(c=>c.actorId===p.actor&&c.t===p.t);
  if(c){a.deepEqual(c.request,p.actual);checks++;const r=attest(p.actor,c);result={effect:r?.effect??'unknown-contact',code:c.completion.result.code,event:c.completion.eventId,paid:c.completion.result.durationSeconds};}
  else {
   const b=long.rows.find(x=>x.actorId===p.actor&&x.t===p.t&&x.row.kind==='request');
   if(b){const rs=long.rows.filter(x=>JSON.stringify(x.row.token)===JSON.stringify(b.row.token)),d=rs.find(x=>x.row.kind==='dispatch-return'),f=rs.find(x=>x.row.kind==='completion');
    if(d&&f){a.deepEqual(d.row.normalizedRequest,p.actual);checks++;
     if(p.actual.type==='move'){const r=attestRoute(p.actor,{begin:b.row,dispatch:d.row,completion:f.row});result={effect:r?.effect??'unknown-route',code:f.row.result.code,paid:f.row.result.durationSeconds};}
     else if(p.actual.type==='sample'&&f.row.result.code==='SWALLOWED'){a(f.row.result.ok&&d.row.admitted&&!d.row.threw&&f.row.link==='exact-active-or-synchronous-request'&&f.row.result.durationSeconds>0);checks++;result={effect:'swallowed',code:'SWALLOWED',event:f.row.eventId,feedback:long.chainReceipts.filter(x=>x.record.actor===p.actor&&x.record.secondEvent===f.row.eventId&&x.record.ingestionId===f.row.result.ingestionId).map(x=>x.record)};}
     else result={effect:'other-or-unknown',code:f.row.result.code};
    }
   }
  }
  if(applied)inc(counts,'activatedOutcome:'+result.effect);
  proposals.push({t:p.t,actor:p.actor,kind:p.proposal.kind,base:p.base.action,actual:p.actual,proposed:p.proposal.choice.action,applied,result,coeligible:p.proposal.coeligible});
 }
 const forecasts={};
 for(const f of long.forecasts.filter(f=>f.t>CUTOFF)){
  const c=long.contacts.find(c=>JSON.stringify(c.completion.token)===JSON.stringify(f.token)),r=c?attest(f.actorId,c):null;
  if(!r){inc(counts,'unknownForecast');continue;}
  const ix=outcomes.indexOf(r.effect),h=f.prediction.hierarchical.probabilities[ix],m=f.prediction.motor.probabilities[ix];a(h>0&&m>0);checks++;
  for(const key of ['all',f.actorId]){const g=forecasts[key]??(forecasts[key]={n:0,hLoss:0,motorLoss:0});g.n++;g.hLoss-=Math.log(h);g.motorLoss-=Math.log(m);}
 }
 for(const g of Object.values(forecasts)){g.hLoss/=g.n;g.motorLoss/=g.n;}
 const newBody=long.chainReceipts.filter(r=>r.t>CUTOFF),newIntent=long.intentionEvents.filter(r=>r.t>CUTOFF),newWater=long.waterFeedback.filter(r=>r.t>CUTOFF);
 const individuals=long.final.map(n=>{
  const samples=long.bodySamples.filter(b=>b.actor===n.id&&b.t>CUTOFF),seen=[...new Set(samples.map(b=>b.body.sleep))];
  return {actor:n.id,finalEpoch:n.epoch,bodyHours:n.physiology.clockHours,health:n.physiology.health,waterDeficit:n.physiology.waterDeficitMl,energy:n.physiology.availableEnergyKcal,sleepStates:seen,lifecycleStates:[...new Set(samples.map(b=>b.lifecycle))],oldBoundaryBody:long.bodySamples.find(b=>b.actor===n.id&&b.t===CUTOFF)?.body??null,finalBody:samples.at(-1)?.body??null,learner:long.learnerStats[n.id],bodyMemory:long.chainStats[n.id].stats};
 });
 modes.push({mode,prefixVerified:true,prefixHash:hash(prefixHashes),scopeTransitions:long.scopeTransitions,secondHalf:{menus:long.menus.filter(m=>m.t>CUTOFF).length,decisions:decisions.length,needs,contacts:long.contacts.filter(c=>c.t>CUTOFF).length,newBodyFeedback:newBody.length,newIntentions:newIntent.length,newWaterFeedback:newWater.length,peerMotion:long.hypotheses.filter(h=>h.q.t>CUTOFF).length,peerState:long.stateHypotheses.filter(h=>h.t>CUTOFF).length,counts,proposals,forecasts},individuals});
}
const r={checks,modes};fs.writeFileSync('long-results.json',JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({checks,modes:modes.map(m=>({mode:m.mode,prefixVerified:m.prefixVerified,scopeTransitions:m.scopeTransitions.map(x=>({t:x.t,actor:x.actor,newScope:x.newScope,priorOutcomeRecords:x.priorOutcomeRecords})),secondHalf:{...m.secondHalf,proposals:undefined},individuals:m.individuals.map(n=>({actor:n.actor,bodyHours:n.bodyHours,health:n.health,waterDeficit:n.waterDeficit,sleepStates:n.sleepStates,lifecycleStates:n.lifecycleStates,learner:n.learner,bodyMemory:n.bodyMemory}))}))},null,2));
