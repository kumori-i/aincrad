// Isolated numerical contribution of exact own failed movement to
// existing inherited control-discrepancy state. No active emotional
// state injection or route choice. Preserve actual care/priority changes
// and body feedback as separate channels.
import fs from 'node:fs';import a from 'node:assert/strict';import {ownPaidRouteAppraisal} from './own-paid-route-appraisal.mjs';import {createFunctionalAppraisal} from './functional-appraisal.mjs';
const [proof,raw,history]=process.argv.slice(3,6).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},key=JSON.stringify,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
eq(proof.seed,raw.site.ecologySeed);eq(proof.seed,history.seed);eq(raw.proofDiagnostics.length,0);
const models=new Map(),rows=[],byNeed={};
for(const r of [...proof.paymentRows].sort((a,b)=>a.startedAt-b.startedAt||a.actor.localeCompare(b.actor))){
 const s={actor:r.actor,session:'verified-native-movement-'+proof.seed,epoch:r.epoch,scene:r.scene},k=key(s);let model=models.get(k);if(!model){let permit=null;const m=createFunctionalAppraisal(s,(_,q)=>q===permit?q:null);model={m,receive(x){permit=x;try{return m.receive(x)}finally{permit=null;}}};models.set(k,model);}
 const d=raw.decisions.find(q=>q.actor===r.actor&&q.epoch===r.epoch&&q.at===r.startedAt);ok(d);eq(d.action.target,r.action.target);
 const pre=model.m.inspect(r.startedAt);ok(pre);const h=history.reports.find(x=>x.actor===r.actor&&x.event===r.eventId);ok(h);
 let update=null,r0=null;
 if(!r.ok&&['ROUTE_BLOCKED','ACTION_TIMEOUT'].includes(r.code)&&r.paidSeconds>0){
  r0={...s,event:r.eventId,startedAt:r.startedAt,endedAt:r.endedAt,paid:r.paidSeconds,result:'control-not-achieved',before:dist(r.start,r.action.target),after:dist(r.end,r.action.target)};
  // Actual observed body pose and the native action target are independent
  // of any hidden path law. Only this actual completed receipt qualifies.
  const evidence=ownPaidRouteAppraisal(s,r0,(_,q)=>q===r0?q:null);
  if(evidence){update=model.receive(evidence);ok(update);eq(update.channel,'controlDiscrepancy');}
 }
 const after=model.m.inspect(r.endedAt);ok(after);const row={actor:r.actor,need:d.need,eventId:r.eventId,at:r.startedAt,endedAt:r.endedAt,goal:r.action.target,code:r.code,paid:r.paidSeconds,priorGoalArrivals:h.forecast.priorArrivals??[],differentPlan:h.forecast.reason,pre:pre.controlDiscrepancy,after:after.controlDiscrepancy,strength:update?.strength??null,authority:false};rows.push(row);
 (byNeed[d.need]??=[]).push(row);
}
const summary={};for(const [need,rs] of Object.entries(byNeed)){const failures=rs.filter(r=>r.strength!==null);summary[need]={completed:rs.length,failedControlEvents:failures.length,maxSignal:Math.max(0,...rs.map(r=>r.after)),failedPaid:failures.reduce((s,r)=>s+r.paid,0),knownGoalFailures:failures.filter(r=>r.priorGoalArrivals.length>0).length};}
const result={checks,seed:proof.seed,authority:false,signal:'isolated existing decaying control discrepancy, not full internal state or experienced frustration',summary,rows};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:proof.seed,summary}));
