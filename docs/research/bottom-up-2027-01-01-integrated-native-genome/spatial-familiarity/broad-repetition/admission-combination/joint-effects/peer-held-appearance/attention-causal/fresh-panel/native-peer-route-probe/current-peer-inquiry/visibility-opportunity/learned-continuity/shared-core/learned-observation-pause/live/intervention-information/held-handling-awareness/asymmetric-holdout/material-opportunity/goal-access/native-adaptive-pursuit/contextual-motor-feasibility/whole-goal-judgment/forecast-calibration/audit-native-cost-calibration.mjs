import a from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';import {createHash} from 'node:crypto';import {createPrivateCostCalibration} from './private-cost-calibration.mjs';
const horizon=12,eq=(x,y)=>a.deepEqual(x,y),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);let checks=0;const check=(x,y)=>{eq(x,y);checks++;},ok=x=>{a.ok(x);checks++;};
const hash=b=>createHash('sha256').update(b).digest('hex'),all=[];
for(const file of process.argv.slice(3)){
 const bytes=fs.readFileSync(file),d=JSON.parse(zlib.gunzipSync(bytes)),rows=[],map=new Map(),entries=[];
 for(const p of d.admissionProofs){
  const predicted=p.prediction.estimatedPaidSeconds;if(!Number.isFinite(predicted)||predicted<=0)continue;
  const w=p.witness,proof=d.proof.find(x=>x.motor.event===p.laterEvent&&same(x.begin.token,p.token));if(!proof)continue;
  const {scope,motor,payment,dispatch,completion,begin}=proof;
  check(scope.actor,p.actor);check(scope.scene,w.scene);check(scope.epoch,w.epoch);check(scope.session,p.token.session);
  check(begin,p.begin);check(dispatch,p.dispatch);check(completion.token,p.token);check(completion.eventId,p.laterEvent);check(motor.event,p.laterEvent);check(motor.startedAt,w.startedAt);check(motor.observedPlan,w.observedPlan);check(motor.action,dispatch.normalizedRequest);check(motor.endAt,payment.endAt);check(payment.action,motor.action);check(payment.event,motor.event);check(payment.code,motor.result);check(payment.ok,motor.ok);ok(payment.paidSeconds>0&&payment.paidSeconds<=motor.endAt-motor.startedAt+1e-7);ok(Math.abs(motor.segments.reduce((s,x)=>s+x.paid,0)-payment.paidSeconds)<1e-6);
  const outcome=motor.result==='ARRIVED'&&motor.ok?'arrived':motor.result==='ACTION_TIMEOUT'&&payment.paidSeconds>=horizon-.05?'horizon-censored':'interrupted';
  const family=w.observedPlan.motor,context=JSON.stringify([family,w.observedPlan.ground,w.observedPlan.waypoints[0]?.terrain??null]),event=String(motor.event),e={...scope,family,context,event,predictedAt:motor.startedAt,completedAt:motor.endAt,predicted,paid:payment.paidSeconds,outcome,horizon};
  entries.push(e);rows.push({e});
 }
 const handles=new Map(),get=e=>{const k=JSON.stringify([e.actor,e.session,e.epoch,e.scene]);if(!handles.has(k)){let permit=null;const model=createPrivateCostCalibration({actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene},(_,x)=>x===permit?x:null);handles.set(k,{model,receive(e){permit=e;try{return model.receive(e)}finally{permit=null;}}});}return handles.get(k);};
 const events=rows.flatMap(r=>[{at:r.e.predictedAt,kind:'query',r},{at:r.e.completedAt,kind:'complete',r}]).sort((a,b)=>a.at-b.at||Number(a.kind==='complete')-Number(b.kind==='complete'));
 for(const step of events){const e=step.r.e,m=get(e);if(step.kind==='query'){const q={actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene,family:e.family,context:e.context,at:e.predictedAt,predicted:e.predicted,horizon};const z=m.model.read(q);for(const evidence of [z.costEvidence,z.riskEvidence].filter(Boolean)){for(const id of evidence.events){const prev=m.model.inspect().find(p=>p.event===id);ok(prev&&prev.completedAt<e.predictedAt&&prev.actor===e.actor&&prev.epoch===e.epoch&&prev.scene===e.scene&&prev.session===e.session);}}step.r.forecast=z;}else{check(m.receive(e).reason,'retained-own-forecast-outcome');}}
 const c=rows.filter(x=>x.e.outcome==='arrived'&&x.forecast.estimatedPaidSeconds!==null),risk=rows.filter(x=>x.e.outcome!=='interrupted'&&x.forecast.arrivalProbability!==null);
 const sum=(xs,f)=>xs.reduce((s,x)=>s+f(x),0),n=c.length,rc=risk.length;
 const report={seed:d.seed,inputSha256:hash(bytes),admissions:rows.length,arrivals:rows.filter(x=>x.e.outcome==='arrived').length,timeouts:rows.filter(x=>x.e.outcome==='horizon-censored').length,interrupted:rows.filter(x=>x.e.outcome==='interrupted').length,costPaired:n,costRawAbsolute:sum(c,x=>Math.abs(x.e.predicted-x.e.paid)),costCalibratedAbsolute:sum(c,x=>Math.abs(x.forecast.estimatedPaidSeconds-x.e.paid)),riskPaired:rc,riskRawBrier:sum(risk,x=>((x.e.predicted<=horizon?1:0)-(x.e.outcome==='arrived'&&x.e.paid<=horizon?1:0))**2),riskCalibratedBrier:sum(risk,x=>(x.forecast.arrivalProbability-(x.e.outcome==='arrived'&&x.e.paid<=horizon?1:0))**2),rows};
 all.push(report);console.log(JSON.stringify(Object.fromEntries(Object.entries(report).filter(([k])=>k!=='rows'))));
}
const sum=k=>all.reduce((s,d)=>s+d[k],0),total={checks,sites:all.length,admissions:sum('admissions'),arrivals:sum('arrivals'),timeouts:sum('timeouts'),interrupted:sum('interrupted'),costPaired:sum('costPaired'),costRawAbsolute:sum('costRawAbsolute'),costCalibratedAbsolute:sum('costCalibratedAbsolute'),riskPaired:sum('riskPaired'),riskRawBrier:sum('riskRawBrier'),riskCalibratedBrier:sum('riskCalibratedBrier')};
fs.writeFileSync(process.argv[2],JSON.stringify({total,sites:all},null,2)+'\n');console.log(JSON.stringify(total));
