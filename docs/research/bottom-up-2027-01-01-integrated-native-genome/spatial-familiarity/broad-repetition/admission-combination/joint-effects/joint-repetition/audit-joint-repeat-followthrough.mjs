// Separate actual goal/physical/body consequences from the first matched
// decision. Later divergent effects are descriptive. A new held item
// does not itself establish nourishment, food, or useful depletion.
import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {attestOwnProducedOutput} from './attest-own-produced-output.mjs';
const [proof,...ds]=process.argv.slice(3,6).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),count=xs=>{const out={};for(const x of xs)out[x]=(out[x]??0)+1;return out;};
eq(ds.length,2);eq(ds[0].site,ds[1].site);eq(ds[0].site.ecologySeed,proof.seed);eq(ds.map(d=>d.jointArm),['multi','single']);
const horizon=Math.min(...ds.map(d=>d.seconds)),summaries=[];
for(const d of ds){
 eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const body=d.final.map(f=>{const samples=d.bodySamples.filter(x=>x.actor===f.id&&x.t/60<=horizon+1e-6),phys={};for(const k of ['health','availableEnergyKcal','storedEnergyKcal','waterDeficitMl','stamina','fatigue','hoursSinceMeal']){const v=samples.map(x=>x.physiology[k]);ok(v.every(Number.isFinite));if(v.length)phys[k]={min:Math.min(...v),max:Math.max(...v),last:v.at(-1)};}
  const bodily=d.authenticBodyFeedback.filter(x=>x.actor===f.id&&x.authentic&&x.t/60<=horizon+1e-6),contacts=d.contacts.filter(x=>x.actorId===f.id&&x.endTick/60<=horizon+1e-6&&x.completion.result.durationSeconds>0),typed=contacts.map(c=>classifyTypedOutcome(f.id,c)).filter(x=>x.ok);
  return {actor:f.id,samples:samples.length,bodyStates:count(samples.map(x=>x.body.overall)),hunger:count(samples.map(x=>x.body.hunger)),thirst:count(samples.map(x=>x.body.thirst)),phys,paidContacts:contacts.length,typedEffects:count(typed.map(x=>x.effect)),authenticBodyFeedback:count(bodily.map(x=>x.feedback.effect))};});
 const result={arm:d.jointArm,horizon,body,secondGate:null};
 const g=d.jointChoices[1];if(g){
  ok(proof.secondMatched);eq(g.t,proof.secondMatched.multi.t);eq(g.actor,proof.secondMatched.multi.actor);const req=d.rows.find(x=>x.actorId===g.actor&&x.t===g.t&&x.row.kind==='request');ok(req);
  const end=d.rows.find(x=>x.actorId===g.actor&&x.row.kind==='completion'&&same(x.row.token,req.row.token)),contact=end?d.contacts.find(c=>c.actorId===g.actor&&same(c.completion.token,end.row.token)&&c.completion.eventId===end.row.eventId):null,typed=contact?classifyTypedOutcome(g.actor,contact):null,claim=contact?attestOwnProducedOutput(g.actor,contact):null;
  const distOutput=claim?.ok?claim.output.id:null,existingOutput=typed?.ok&&typed.effect==='custody-acquired'?typed.heldTarget:null,output=distOutput??existingOutput;
  const samples=[];
  if(output)for(const e of d.rows.filter(x=>x.actorId===g.actor&&x.row.kind==='completion'&&x.row.token?.session===req.row.token.session&&x.row.token?.epoch===req.row.token.epoch&&x.row.request.type==='sample'&&x.row.request.targetId===output&&x.row.result.ok&&x.row.result.code==='SWALLOWED'&&x.row.end.at>end.row.end.at&&x.row.end.at<=horizon)){
   const rr=d.rows.filter(x=>x.actorId===g.actor&&same(x.row.token,e.row.token)),rq=rr.find(x=>x.row.kind==='request'),dis=rr.find(x=>x.row.kind==='dispatch-return');ok(rq&&dis?.row.admitted&&!dis.row.threw&&e.row.result.durationSeconds>0);eq(dis.row.normalizedRequest,e.row.request);
   const tr=d.digestiveTransfers.filter(x=>x.t===e.t&&x.event.actorId===g.actor&&x.event.target===output&&x.event.ingestion?.ingestionId===e.row.result.ingestionId&&x.event.ingestion.ok&&x.event.portion.massGrams>0);eq(tr.length,1);
   const bodily=d.authenticBodyFeedback.filter(x=>x.actor===g.actor&&x.epoch===req.row.token.epoch&&x.authentic&&x.feedback.ingestionId===e.row.result.ingestionId&&x.feedback.actionId===e.row.eventId&&x.feedback.at<=horizon);ok(bodily.every(x=>x.feedback.at>e.row.end.at));
   samples.push({event:e.row.eventId,at:e.row.end.at,paid:e.row.result.durationSeconds,massGrams:tr[0].event.portion.massGrams,ingestion:e.row.result.ingestionId,bodily:bodily.map(x=>x.feedback)});
  }
  result.secondGate={actor:g.actor,at:g.at,action:end?.row.request??null,code:end?.row.result.code??null,strictTyped:typed?.ok?typed.effect:null,ownVisibleOutput:output,sourceCountDelta:claim?.ok?claim.visibleCountDelta:null,samples};
 }
 summaries.push(result);
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,seed:proof.seed,horizon,authority:false,interpretation:'descriptive full-life bodily outcomes and independently observed follow-through, not matched causal efficiency after divergent actions',summaries},null,2)+'\n');console.log(JSON.stringify({checks,seed:proof.seed,horizon,arms:summaries.map(x=>({arm:x.arm,body:x.body.map(b=>({actor:b.actor,bodyStates:b.bodyStates,paidContacts:b.paidContacts,authenticBodyFeedback:b.authenticBodyFeedback})),secondGate:x.secondGate}))}));
