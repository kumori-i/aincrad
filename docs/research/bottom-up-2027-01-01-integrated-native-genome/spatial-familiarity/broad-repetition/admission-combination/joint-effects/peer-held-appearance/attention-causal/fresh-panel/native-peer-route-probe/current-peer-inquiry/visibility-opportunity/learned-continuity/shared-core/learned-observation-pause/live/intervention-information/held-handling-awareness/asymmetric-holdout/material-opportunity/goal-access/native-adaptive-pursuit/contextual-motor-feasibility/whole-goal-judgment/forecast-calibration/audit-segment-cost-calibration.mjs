// Aggregate one completed paid receipt per actual action/context. Multiple
// adjacent segment samples of a single action cannot inflate case counts.
// Use only reached segments whose conditional ground/terrain was realized.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createPrivateCostCalibration} from './private-cost-calibration.mjs';
const horizon=12,hash=b=>createHash('sha256').update(b).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let checks=0;const ok=x=>{a.ok(x);checks++;},eq=(x,y)=>{a.deepEqual(x,y);checks++;};
const context=(motor,ground,terrain)=>JSON.stringify([motor,ground,terrain]),all=[];
for(const file of process.argv.slice(3)){
 const bytes=fs.readFileSync(file),d=JSON.parse(zlib.gunzipSync(bytes)),rows=[],groups=[];
 for(const p of d.admissionProofs){
  const w=p.witness,proof=d.proof.find(x=>x.motor.event===p.laterEvent&&same(x.begin.token,p.token));if(!proof)continue;
  const {scope,motor,payment,dispatch,completion,begin}=proof;eq(scope.actor,p.actor);eq(scope.scene,w.scene);eq(scope.epoch,w.epoch);eq(scope.session,p.token.session);eq(begin,p.begin);eq(dispatch,p.dispatch);eq(completion.token,p.token);eq(completion.eventId,p.laterEvent);eq(motor.event,p.laterEvent);eq(motor.startedAt,w.startedAt);eq(motor.observedPlan,w.observedPlan);eq(motor.action,dispatch.normalizedRequest);eq(motor.endAt,payment.endAt);eq(payment.action,motor.action);eq(payment.event,motor.event);ok(Math.abs(motor.segments.reduce((s,x)=>s+x.paid,0)-payment.paidSeconds)<1e-6);
  const grouped=new Map(),current=[];
  for(const s of motor.segments){const z=p.prediction.segments?.find(x=>x.index===s.index);
   if(!z||!Number.isFinite(z.estimatedPaidSeconds)||z.estimatedPaidSeconds<=0||!s.advanced||!Number.isFinite(s.reachedAt)||!Number.isFinite(s.paid)||s.paid<=0)continue;
   eq(z.target,s.context.target);eq(z.target,motor.path[s.index]);ok(s.reachedAt<=motor.endAt+1e-7&&s.firstAt>=motor.startedAt);
   // Actual realized condition must match forecast condition for calibration.
   if(z.ground!==s.context.ground||z.terrain!==s.context.terrain||s.context.motor!==w.observedPlan.motor)continue;
   const c=context(s.context.motor,s.context.ground,s.context.terrain);if(!grouped.has(c))grouped.set(c,{predicted:0,paid:0,indices:[]});
   const g=grouped.get(c);g.predicted+=z.estimatedPaidSeconds;g.paid+=s.paid;g.indices.push(s.index);current.push({context:c,index:s.index,predicted:z.estimatedPaidSeconds,paid:s.paid});
  }
  const receiptGroups=[...grouped.entries()].map(([c,g])=>({...scope,event:String(motor.event)+':'+c,family:c,context:c,predictedAt:motor.startedAt,completedAt:motor.endAt,predicted:g.predicted,paid:g.paid,outcome:'arrived',horizon,indices:g.indices}));
  groups.push(...receiptGroups);
  if(current.length)rows.push({scope,at:motor.startedAt,event:motor.event,completedAt:motor.endAt,actualArrived:motor.ok&&motor.result==='ARRIVED',rawEntire:p.prediction.estimatedPaidSeconds,wholePaid:payment.paidSeconds,segments:current,predictedSegments:p.prediction.segments??[]});
 }
 const handles=new Map(),key=e=>JSON.stringify([e.actor,e.session,e.epoch,e.scene]),get=e=>{const k=key(e);if(!handles.has(k)){let permit=null;const m=createPrivateCostCalibration({actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene},(_,x)=>x===permit?x:null);handles.set(k,{m,receive(e){permit=e;try{return m.receive(e)}finally{permit=null;}}});}return handles.get(k);};
 groups.sort((a,b)=>a.completedAt-b.completedAt);rows.sort((a,b)=>a.at-b.at);let ix=0;
 for(const r of rows){while(ix<groups.length&&groups[ix].completedAt<r.at){eq(get(groups[ix]).receive(groups[ix]).reason,'retained-own-forecast-outcome');ix++;}const m=get(r.scope).m;
  for(const s of r.segments){const f=m.read({...r.scope,at:r.at,family:s.context,context:s.context,predicted:s.predicted,horizon});if(f.costEvidence?.level!==0){s.calibrated=null;continue;}for(const id of f.costEvidence.events){const e=m.inspect().find(x=>x.event===id);ok(e&&e.completedAt<r.at&&e.context===s.context&&key(e)===key(r.scope));}ok(new Set(f.costEvidence.events.map(x=>x.split(':')[0])).size===f.costEvidence.count);s.calibrated=f.estimatedPaidSeconds;s.evidence=f.costEvidence;}
 }
 const pairs=rows.flatMap(r=>r.segments).filter(s=>s.calibrated!==null),sum=f=>pairs.reduce((s,x)=>s+f(x),0);
 const result={seed:d.seed,inputSha256:hash(bytes),groups:groups.length,rows:rows.length,segments:rows.flatMap(x=>x.segments).length,paired:pairs.length,rawAbsolute:sum(x=>Math.abs(x.predicted-x.paid)),calibratedAbsolute:sum(x=>Math.abs(x.calibrated-x.paid)),groupsLedger:groups,proofRows:rows};all.push(result);console.log(JSON.stringify(Object.fromEntries(Object.entries(result).filter(([k])=>!['groupsLedger','proofRows'].includes(k)))));
}
const total={checks,sites:all.length};for(const k of ['groups','rows','segments','paired','rawAbsolute','calibratedAbsolute'])total[k]=all.reduce((s,x)=>s+x[k],0);
fs.writeFileSync(process.argv[2],JSON.stringify({total,sites:all},null,2)+'\n');console.log(JSON.stringify(total));
