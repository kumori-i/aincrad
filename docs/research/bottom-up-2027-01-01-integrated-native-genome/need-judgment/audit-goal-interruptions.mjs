// Native trajectory audit only. A continuing goal is the same individual
// technique and original startedAt, not simply another food action.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=x=>{a.ok(x);checks++};
const urgent=new Set(['water','thermal','rest','safety','survival']);
function receipt(d,s){
 const req=d.rows.filter(x=>x.t===s.t&&x.actorId===s.actor&&x.row.kind==='request'&&x.row.token.epoch===s.epoch);
 if(req.length!==1)return {reason:'request-uncertain'};
 const rs=d.rows.filter(x=>x.actorId===s.actor&&same(x.row.token,req[0].row.token)),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
 if(!dis)return {reason:'dispatch-uncertain'};
 if(dis.row.admitted)eq(dis.row.normalizedRequest,s.action);
 else if(end)eq(end.row.request,s.action);
 if(end){eq(end.row.request,s.action);ok(end.t>=s.t);}
 return {token:req[0].row.token,admitted:dis.row.admitted,completion:end?.row.result??null,event:end?.row.eventId??null,endTick:end?.t??null,endAt:end?.row.end?.at??null,paid:!!(dis.row.admitted&&end?.row.result?.durationSeconds>0)};
}
function audit(d){
 eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const snaps=d.goalSnapshots.filter(x=>x.phase==='decision');
 eq(snaps.map(x=>({t:x.t,actor:x.actor,epoch:x.epoch,at:x.at,action:x.action,need:x.need})),d.decisions);
 const counts={},runs=[],interruptions=[];
 for(const [actor,ds] of Object.entries(Object.groupBy(snaps,x=>x.actor))){
  const group=new Map(),key=s=>s.run?JSON.stringify([s.epoch,s.run.techniqueId,s.run.startedAt]):null;
  for(const x of ds){const k=key(x);if(k){if(!group.has(k))group.set(k,[]);group.get(k).push(x);}}
  for(const [k,seq] of group){
   const first=seq[0],last=seq.at(-1);inc(counts,'run-identities');
   const actual=seq.filter(x=>x.need==='food');
   const sampleDecisions=actual.filter(x=>x.action.type==='sample');
   const sampleReceipts=sampleDecisions.map(x=>({t:x.t,at:x.at,action:x.action,receipt:receipt(d,x)}));
   const paidSample=sampleReceipts.filter(x=>x.receipt.paid&&x.receipt.completion?.ok&&x.receipt.completion?.code==='SWALLOWED');
   if(paidSample.length)inc(counts,'run-paid-sample');
   runs.push({actor,epoch:first.epoch,key:k,firstAt:first.at,lastAt:last.at,technique:first.technique,foodDecisions:actual.length,waterThermalRestDecisions:seq.filter(x=>urgent.has(x.need)).length,paidSamples:paidSample.length});
  }
  for(let i=0;i<ds.length;i++){
   const prev=ds[i-1],start=ds[i],k=key(start);
   if(!prev||prev.need!=='food'||!k||key(prev)!==k||!urgent.has(start.need))continue;
   let j=i;while(j+1<ds.length&&key(ds[j+1])===k&&urgent.has(ds[j+1].need))j++;
   const last=ds[j],next=ds[j+1],resumed=!!next&&key(next)===k&&next.need==='food';
   const disrupted=ds.slice(i,j+1).map(x=>({t:x.t,at:x.at,need:x.need,action:x.action,body:x.body,run:x.run,receipt:receipt(d,x)}));
   inc(counts,'interruptions');inc(counts,'interrupt-need:'+start.need);if(resumed)inc(counts,'same-run-resumed');
   const resume=resumed?{t:next.t,at:next.at,need:next.need,action:next.action,run:next.run,body:next.body,receipt:receipt(d,next)}:null;
   if(resume?.receipt.paid)inc(counts,'resumed-paid');
   if(resume?.receipt.paid&&resume.receipt.completion?.ok)inc(counts,'resumed-successful-paid');
   const afterwards=resumed?ds.slice(j+1).filter(x=>key(x)===k&&x.need==='food'&&x.action.type==='sample').map(x=>({t:x.t,at:x.at,action:x.action,receipt:receipt(d,x)})):[];
   const firstSample=afterwards.find(x=>x.receipt.paid&&x.receipt.completion?.ok&&x.receipt.completion?.code==='SWALLOWED')??null;
   if(firstSample)inc(counts,'resumed-goal-paid-sample');
   const ingestion=firstSample?.receipt.completion?.ingestionId;
   const feedback=ingestion?d.authenticBodyFeedback.filter(x=>x.actor===actor&&x.epoch===start.epoch&&x.authentic&&x.feedback.ingestionId===ingestion&&x.feedback.actionId===firstSample.receipt.event).map(x=>({t:x.t,effect:x.feedback.effect,hunger:x.feedback.hunger,energy:x.feedback.energy,thirst:x.feedback.thirst})):[];
   if(feedback.some(x=>x.effect==='sustained'&&x.hunger==='easing'&&x.energy==='easing'))inc(counts,'resumed-goal-sustained');
   const gap=(next?.at??last.at)-start.at;
   interruptions.push({actor,epoch:start.epoch,key:k,previous:{t:prev.t,at:prev.at,action:prev.action,run:prev.run,body:prev.body,receipt:receipt(d,prev)},start:{t:start.t,at:start.at,run:start.run,body:start.body},lastAt:last.at,gap,disrupted,resumed,resume,firstSample,feedback,next:!resumed&&next?{t:next.t,at:next.at,need:next.need,run:next.run,action:next.action}:null});
   i=j;
  }
 }
 return {seed:d.site.ecologySeed,arm:d.needArm,seconds:d.seconds,counts,runs,interruptions,goalSnapshots:snaps.length,goalHash:hash(d.goalSnapshots)};
}
const out=process.argv.slice(3).map(f=>audit(JSON.parse(fs.readFileSync(f))));
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');console.log(JSON.stringify(out.map(x=>({seed:x.seed,arm:x.arm,counts:x.counts,goalSnapshots:x.goalSnapshots}))));
