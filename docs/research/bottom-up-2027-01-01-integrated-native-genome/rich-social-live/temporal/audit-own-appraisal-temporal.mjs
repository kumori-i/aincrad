// Independent chronological replay of historical observer-visible witness
// records and private authenticated own chains. Peer truth is accessed only
// AFTER inference for evaluation. No action authority.
import fs from 'node:fs';import a from 'node:assert/strict';
import {createOwnAppraisalTemporalMemory} from './own-appraisal-temporal.mjs';
const cats=new Set(['bodilyRelief','bodilyConcern']),key=JSON.stringify,inc=(o,k)=>o[k]=(o[k]??0)+1;
let checks=0;
const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const results=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),byFrames=Object.groupBy(d.frames,f=>f.actor),frames=new Map(d.frames.map(f=>[f.actor+':'+f.t,f]));
 const ownModels=new Map(),counts={},reports=[],unresolved=[],ownAccepted={};
 function scopeAt(actor,t){
  const f=byFrames[actor]?.findLast(x=>x.t<=t),end=byFrames[actor]?.find(x=>x.t>=t);
  const token=d.rows.findLast(x=>x.actorId===actor&&x.t<=t)?.row.token;
  if(!f||!end||!token||token.epoch!==f.epoch||end.epoch!==f.epoch||end.scene!==f.scene)return null;
  return {actor,session:token.session,epoch:f.epoch,scene:f.scene};
 }
 function model(s){const k=key(s);if(!ownModels.has(k)){let permit=null;const m=createOwnAppraisalTemporalMemory(s,(actor,r)=>actor===s.actor&&r===permit?r:null);
  ownModels.set(k,{m,receive(r){permit=r;try{return m.rememberOwn(r)}finally{permit=null}}});
 }return ownModels.get(k);}
 const timeline=[
  ...d.expressionWitnesses.map(x=>({kind:'witness',t:x.t,x,priority:0,actor:x.actor})),
  ...d.chainReceipts.map(x=>({kind:'own',t:x.t,x:x.record,priority:1,actor:x.record.actor})),
  ...d.expressionObservations.map(x=>({kind:'observation',t:x.t,x,priority:2,actor:x.actor}))
 ].sort((x,y)=>x.t-y.t||x.priority-y.priority);
 for(const {kind,t,x,actor} of timeline){
  const s=scopeAt(actor,t);if(!s){inc(counts,'scope-unresolved:'+kind);continue;}
  const slot=model(s);
  if(kind==='witness'){
   const r=slot.m.witness({...s,peer:x.peer,sourceTarget:x.sourceTarget,sourceCue:x.sourceCue,at:x.at});
   if(r){eq(r.peer,x.peer);eq(r.sourceTarget,x.sourceTarget);inc(counts,'witness');}else inc(counts,'witness-refused');
   continue;
  }
  if(kind==='own'){
   const categories=['hunger','thirst','energy'].some(k=>x[k]==='easing')||x.effect==='discomfort'||['aching','hurting'].includes(x.pain);
   if(!categories)continue;
   // Confirm the chain belongs to the observer's actual native paid ingestion
   // transaction, before granting the private receipt attestation.
   const fb=d.authenticBodyFeedback.find(y=>y.actor===actor&&y.epoch===s.epoch&&y.authentic&&y.feedback?.id===x.feedbackId&&y.feedback.ingestionId===x.ingestionId&&y.feedback.actionId===x.secondEvent);
   const row=d.rows.find(y=>y.actorId===actor&&y.row.kind==='completion'&&y.row.token.session===s.session&&y.row.token.epoch===s.epoch&&y.row.eventId===x.secondEvent&&y.row.result?.ok===true&&y.row.result?.ingestionId===x.ingestionId&&y.row.result?.durationSeconds>0);
   if(!fb||!row){inc(counts,'own-unverified');continue;}
   eq(x.actor,s.actor);eq(x.session,s.session);eq(x.epoch,s.epoch);eq(x.scene,s.scene);
   for(const r of slot.receive(x)){inc(ownAccepted,r.category);ok(r.recognizedAt>0&&r.delay>0);}
   continue;
  }
  const f=frames.get(actor+':'+t),before=frames.get(actor+':'+(t-15));
  if(!f||!before||f.peer?.id!==x.peer||before.peer?.id!==x.peer){inc(counts,'observer-frame-unverified');continue;}
  inc(counts,'visible-pose');
  if(x.result.reason!=='tentative-own-pose-match'||!cats.has(x.result.category))continue;
  ok(d.expressionCalibrations.some(c=>c.actor===actor&&c.t<t&&c.category===x.result.category&&c.identity===x.result.ownIdentity));
  const inference=slot.m.infer({...s,peer:x.peer,at:f.at,category:x.result.category,provenance:x.result.reason});
  eq(inference.authority,false);inc(counts,x.result.category+':'+inference.reason);
  // Post-inference held-out peer event and native chain evidence. No private
  // peer feedback is used for the candidate or learned temporal window.
  const p=frames.get(x.peer+':'+(t-15)),n=frames.get(x.peer+':'+t);
  const ev=d.appraisalEvents.filter(e=>e.actor===x.peer&&p&&n&&e.at>p.at&&e.at<=n.at);
  const actual=ev.length===1&&cats.has(ev[0].channel)?ev[0]:null;
  const chain=actual?d.chainReceipts.find(y=>y.record.actor===x.peer&&y.record.recognitionEvent===actual.proof?.recognitionEvent)?.record:null;
  const categoryCorrect=actual?actual.channel===x.result.category:null;
  // Source is the item actually sampled, not the origin from which it was
  // detached. Native recorded samples and digestion confirm identity.
  const candidate=inference.candidate;
  const truth=chain?{category:actual.channel,source:chain.outputTarget,sampledAt:chain.sampledAt,recognizedAt:chain.recognizedAt}:null;
  const sourceCorrect=candidate&&truth?categoryCorrect===true&&candidate.sourceTarget===truth.source&&Math.abs(candidate.at-truth.sampledAt)<=1:null;
  if(candidate)inc(counts,sourceCorrect===true?'validated-source':sourceCorrect===false?'contradicted-source':'unresolved-source');
  reports.push({actor,peer:x.peer,t,at:f.at,category:x.result.category,categoryCorrect,inference,priorConcernOnly:x.hypothesis??null,truth,sourceCorrect});
 }
 results.push({seed:d.site.ecologySeed,arm:d.thermalArm,counts,ownAccepted,reports});
 console.log(JSON.stringify({seed:d.site.ecologySeed,arm:d.thermalArm,counts,ownAccepted}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,results},null,2)+'\n');
