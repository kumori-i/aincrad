import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createNativeGoalAccessPort,attestGoalAccessTravel} from './native-goal-access-port.mjs';import {createGoalAccessMemory} from './goal-access-memory.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';
const [out,file]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(file)),h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.plannedSeconds,1800);
const S=q=>({actor:q.actor,session:q.session,epoch:q.epoch,scene:q.scene}),ports=new Map(),counts={},gates=[],receipts=[];
const model=q=>{const k=JSON.stringify(S(q));if(!ports.has(k))ports.set(k,createNativeGoalAccessPort(S(q)));return ports.get(k);};
const add=k=>counts[k]=(counts[k]??0)+1;
const ordered=[...d.accessOffers.map((x,i)=>({phase:0,i,t:x.t,x})),...d.accessReceipts.map((x,i)=>({phase:1,i,t:x.t,x}))].sort((a,b)=>a.t-b.t||a.phase-b.phase||a.i-b.i);
for(const {phase,x} of ordered){
 if(phase===0){
  const q=x.query,m=model(q),z=m.read(q);eq(z,x.result);add(z.reason);
  const g=d.accessDecisions.find(y=>y.t===x.t&&y.actor===x.actor),sub=d.accessSubstitutions.find(y=>y.t===x.t&&y.actor===x.actor);ok(!!g!==!!sub);if(sub)continue;
  eq(g.actual,q.options[x.selected].action);eq(g.need,'food');const dd=d.decisions.find(y=>y.t===x.t&&y.actor===x.actor);eq(dd.action,g.actual);eq(dd.at,q.at);eq(dd.need,'food');
  const gs=d.goalSnapshots.find(y=>y.phase==='decision'&&y.t===x.t&&y.actor===x.actor);eq(gs.technique.id,q.goal);eq(gs.technique.sourceId,q.anchor.source);eq(gs.run.cursor,0);
  if(z.reason==='eligible-reassessment'){
   eq(m.inspect(),x.prior);const opt=q.options[z.index];ok(z.index>0&&dist(q.position,q.anchor.position)>dist(opt.action.target,q.anchor.position));const witness=z.signal.events.map(e=>m.inspect().find(r=>r.event===e));ok(witness.every(r=>r&&!r.ok&&r.paid>0&&r.endAt<q.at&&r.goal===q.goal&&same(r.anchor,q.anchor)));
   const prior=d.contacts.filter(c=>c.actorId===q.actor&&c.endTick<x.t&&c.start.epoch===q.epoch&&c.start.scene===q.scene&&c.start.objects.some(o=>o.id===q.anchor.source&&same(o.position,q.anchor.position))&&c.start.elapsed<=q.anchor.seenAt+1e-8);ok(prior.length>0);
   if(x.prospective){
    if(d.accessArm==='active')eq(x.selected,z.index);else if(d.accessArm==='memory-withheld'){eq(x.selected,0);const b=createGoalAccessMemory(S(q),()=>null);eq(x.withheld,b.read(q));b.close();}else throw Error('unexpected prospective arm');
   }else eq(x.selected,0);
   gates.push({...x,decision:g,goalSnapshot:gs,priorContact:{t:prior.at(-1).t,at:prior.at(-1).start.elapsed,target:prior.at(-1).request.targetId}});
  }
 }else{
  const g=d.accessDecisions.find(y=>y.actor===x.actor&&y.t===x.decisionTick),q=g.query,m=model(q),rows=d.rows.filter(y=>y.actorId===x.actor&&same(y.row.token,x.token)).map(y=>y.row),begin=rows.find(r=>r.kind==='request'),dispatch=rows.find(r=>r.kind==='dispatch-return'),completion=rows.find(r=>r.kind==='completion');
  if(x.completion){eq(x.completion,completion);const cert=attestGoalAccessTravel(S(q),g,begin,dispatch,completion,x.payment),z=m.record(g,begin,dispatch,completion,x.payment);eq(z.reason,x.status);eq(z.record??null,x.record);eq(cert,x.record);if(x.record)ok(x.record.paid>0);
   receipts.push({t:x.t,actor:x.actor,decisionTick:x.decisionTick,record:x.record,status:x.status,completion:completion.result,payment:x.payment,begin:begin.start,dispatch:dispatch.normalizedRequest});
  }else ok(['not-admitted','censored'].includes(x.status));
 }
}
eq(Object.fromEntries([...ports].map(([k,p])=>[k,p.inspect()])),d.accessHistory);const prospective=gates.filter(x=>x.prospective);ok(prospective.length>=1);const g=gates[0];
const normalize=(k,v)=>{if(k==='final'){v=structuredClone(v);for(const n of v)delete n.discovery.changeMemory.worldId;}if(['accessOffers','accessDecisions','accessSubstitutions'].includes(k))return v.map(x=>{const {prospective,withheld,...rest}=x;return rest});return v;};
const ordinary={};for(const [k,v] of Object.entries(d))if(k!=='accessArm')ordinary[k]=h(normalize(k,v));
const prefix={};if(g)for(const [k,v] of Object.entries(d)){if(Array.isArray(v)&&v.length&&v.every(x=>Number.isFinite(x.t??x.endTick))){const prior=v.filter(x=>(x.t??x.endTick)<g.t);prefix[k]={n:prior.length,sha:h(normalize(k,prior))};}}
const immediate=g?receipts.find(x=>x.actor===g.actor&&x.decisionTick===g.t):null;
const actors=d.final.map(n=>{
 const later=d.rows.filter(x=>x.actorId===n.id&&x.row.kind==='completion'&&(!g||x.t>=g.t)),moves=later.filter(x=>['move','swim','climb'].includes(x.row.request?.type)),codes={};for(const x of moves)codes[x.row.result.code]=(codes[x.row.result.code]??0)+1;
 const detach=d.contacts.filter(x=>x.actorId===n.id&&(!g||x.endTick>=g.t)).flatMap(c=>{const p=classifyTypedOutcome(n.id,c);return p.ok&&p.effect==='material-detached'?[{event:p.eventId,at:c.end.elapsed,source:c.request.targetId,output:p.evidence.successor.id}]:[]});
 const water=d.waterEndpoints.filter(x=>x.actor===n.id&&(!g||x.t>=g.t)),waterFeedback=d.waterFeedback.filter(x=>x.actor===n.id&&(!g||x.t>=g.t)),sample=d.metabolicReceipts.filter(x=>x.actor===n.id&&x.request.type==='sample'&&(!g||x.t>=g.t)),bodyFeedback=d.authenticBodyFeedback.filter(x=>x.actor===n.id&&(!g||x.t>=g.t)),body=d.bodySamples.filter(x=>x.actor===n.id&&(!g||x.t>=g.t));
 const actualPaid=d.accessPayments.filter(x=>x.actor===n.id&&(!g||x.t>=g.t));
 return {actor:n.id,energy:n.physiology.availableEnergyKcal,waterDeficit:n.physiology.waterDeficitMl,health:n.physiology.health,absorbed:n.physiology.totals.absorbedKcal,finalBody:body.at(-1)?.body,urgentSamples:body.filter(b=>b.body.overall==='urgent').length,moveCodes:codes,totalMoves:moves.length,duration:moves.reduce((v,x)=>v+(x.row.result.durationSeconds??0),0),funded:actualPaid.reduce((v,x)=>v+x.payment.paidSeconds,0),firstMoves:moves.slice(0,12).map(x=>({t:x.t,request:x.row.request,result:x.row.result,end:x.row.end.position})),detached:detach,water:water.map(x=>({t:x.t,receipt:x.receipt.result,action:x.receipt.request,event:x.event.id})),waterFeedback,sample:sample.map(x=>({t:x.t,event:x.event,result:x.receipt.result})),bodyFeedback};
});
for(const g of gates)g.terminal=receipts.find(x=>x.actor===g.actor&&x.decisionTick===g.t)??null;const summary={checks,site:d.site,arm:d.accessArm,counts,ordinary,prefix,gates,immediate,actors};fs.writeFileSync(out,JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify({checks,arm:d.accessArm,gates:gates.length,firstGate:g?{at:g.query.at,actor:g.actor,base:g.query.options[0].action,choice:g.query.options[g.result.index].action,signal:g.result.signal,actual:g.decision.actual,immediate}:null,actors:actors.map(({actor,energy,waterDeficit,health,absorbed,urgentSamples,moveCodes,totalMoves,duration,funded,detached,water,waterFeedback,sample,bodyFeedback})=>({actor,energy,waterDeficit,health,absorbed,urgentSamples,moveCodes,totalMoves,duration,funded,detached:detached.length,water:water.length,waterFeedback:waterFeedback.length,sample:sample.length,feedback:bodyFeedback.length}))}));
