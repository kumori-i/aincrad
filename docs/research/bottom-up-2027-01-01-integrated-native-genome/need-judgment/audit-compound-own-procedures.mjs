// Actual native learned-run action lineage: paid travel, actual physical
// acquisition, exact held output sampled, independently attested bodily
// feedback. No fabricated recipe or movement success.
import fs from 'node:fs';import a from 'node:assert/strict';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const key=JSON.stringify,inc=(o,k)=>o[k]=(o[k]??0)+1;let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counts={},sequences=[],runs=new Map();
 const snaps=d.goalSnapshots.filter(x=>x.phase==='decision'&&x.need==='food'&&x.run&&x.technique);
 for(const x of snaps){const k=key([x.actor,x.epoch,x.run.techniqueId,x.run.startedAt]);if(!runs.has(k))runs.set(k,[]);runs.get(k).push(x);}
 function receipt(s){
  const requests=d.rows.filter(x=>x.actorId===s.actor&&x.t===s.t&&x.row.kind==='request'&&x.row.token.epoch===s.epoch);
  if(requests.length!==1)return null;const req=requests[0].row,rs=d.rows.filter(x=>x.actorId===s.actor&&key(x.row.token)===key(req.token));
  const dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
  if(!dis?.row.admitted||dis.row.threw||!end)return null;
  eq(dis.row.normalizedRequest,s.action);eq(end.row.request,s.action);
  return {req,done:end.row,endTick:end.t,paid:!!(end.row.result?.durationSeconds>0),event:end.row.eventId};
 }
 for(const [id,seq] of runs){
  inc(counts,'food-run-identities');const first=seq[0],steps=first.technique.steps??[],source=first.technique.sourceId;
  if(!steps.length||!steps[0]?.type||!steps.some(x=>x.type==='sample'))continue;
  const ownOrigin=d.chainReceipts.filter(x=>x.record.actor===first.actor&&x.record.epoch===first.epoch&&x.record.sourceTarget===source&&x.record.firstMotor===steps[0].type&&x.record.secondMotor==='sample'&&x.record.effect==='sustained'&&x.record.recognizedAt<first.run.startedAt).map(x=>x.record);
  if(!ownOrigin.length){inc(counts,'no-exact-prior-own-chain');continue;}
  inc(counts,'prior-own-procedure-confirmed');
  const receipts=seq.flatMap(s=>{const r=receipt(s);return r?[{s,r}]:[];});
  for(const {s,r} of receipts){
   if(!['grasp','pull','strike'].includes(s.action.type)||!r.paid||!r.done.result?.ok||s.action.targetId!==source)continue;
   const contact=d.contacts.find(c=>c.actorId===s.actor&&c.t===s.t&&c.completion.eventId===r.event&&c.completion.token.session===r.req.token.session);
   if(!contact)continue;
   const typed=classifyTypedOutcome(s.actor,contact),output=typed.ok&&(typed.effect==='material-detached'?typed.evidence.successor:typed.effect==='custody-acquired'?typed.evidence.sourceAfter:null);
   if(!output?.id||!contact.end.inventory.includes(output.id))continue;
   const travel=receipts.filter(x=>x.s.t<s.t&&['move','swim','climb'].includes(x.s.action.type)&&x.r.paid&&x.r.done.result?.ok&&x.r.done.result.code==='ARRIVED'&&Math.hypot(x.r.done.end.position.x-x.r.req.start.position.x,x.r.done.end.position.y-x.r.req.start.position.y)>1);
   // A later sample must use the exact physical output in the same run.
   const sampled=receipts.find(x=>x.s.t>=contact.endTick&&x.s.action.type==='sample'&&x.s.action.targetId===output.id&&x.r.paid&&x.r.done.result?.ok&&x.r.done.result.code==='SWALLOWED');
   if(!sampled)continue;
   const chain=d.chainReceipts.find(x=>x.record.actor===s.actor&&x.record.session===r.req.token.session&&x.record.epoch===s.epoch&&x.record.firstEvent===r.event&&x.record.secondEvent===sampled.r.event&&x.record.outputTarget===output.id&&x.record.ingestionId===sampled.r.done.result.ingestionId)?.record;
   if(!chain)continue;
   const feedback=d.authenticBodyFeedback.find(x=>x.actor===s.actor&&x.epoch===s.epoch&&x.authentic&&x.feedback.id===chain.feedbackId&&x.feedback.ingestionId===chain.ingestionId&&x.feedback.actionId===chain.secondEvent);
   if(!feedback)continue;
   eq(chain.outputCue,cue(output));eq(chain.sourceTarget,source);eq(chain.firstMotor,s.action.type);ok(chain.acquiredAt<chain.sampledAt&&chain.sampledAt<chain.recognizedAt);
   const ownBefore=ownOrigin.filter(x=>x.sourceCue===chain.sourceCue);
   const record={actor:s.actor,epoch:s.epoch,session:r.req.token.session,run:id,source,sourceCue:chain.sourceCue,output:output.id,outputCue:chain.outputCue,priorOwnEvidence:ownBefore.map(x=>({source:x.sourceTarget,output:x.outputTarget,event:x.recognitionEvent,at:x.recognizedAt})),travel:travel.map(x=>({t:x.s.t,action:x.s.action,start:x.r.req.start.position,end:x.r.done.end.position,at:x.r.done.end.at,paid:x.r.done.result.durationSeconds,event:x.r.event})),acquisition:{t:s.t,action:s.action,event:r.event,at:r.done.end.at},sample:{t:sampled.s.t,action:sampled.s.action,event:sampled.r.event,at:sampled.r.done.end.at},feedback:{id:chain.feedbackId,at:chain.recognizedAt,effect:chain.effect,hunger:chain.hunger,energy:chain.energy,thirst:chain.thirst},bodyAtStart:first.body};
   sequences.push(record);inc(counts,'actual-two-action-body-procedure');if(travel.length){inc(counts,'actual-travel-acquire-sample');if(chain.effect==='sustained')inc(counts,'actual-travel-acquire-sample-sustained');}
  }
 }
 // Different-source same-cue success is not automatically caused by
 // earlier skill. Label personal repeated procedures only.
 const repeats=[];
 for(const x of sequences.filter(x=>x.travel.length))for(const y of sequences.filter(y=>y.actor===x.actor&&y.epoch===x.epoch&&y.session===x.session&&y.source!==x.source&&y.sourceCue===x.sourceCue&&y.acquisition.action.type===x.acquisition.action.type&&y.travel.length&&y.acquisition.at>x.feedback.at))repeats.push({actor:x.actor,first:x.run,second:y.run,firstSource:x.source,secondSource:y.source,firstEffect:x.feedback.effect,secondEffect:y.feedback.effect});
 out.push({seed:d.site.ecologySeed,arm:d.needArm,counts,sequences,repeats});console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.needArm,counts,repeats:repeats.length}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
