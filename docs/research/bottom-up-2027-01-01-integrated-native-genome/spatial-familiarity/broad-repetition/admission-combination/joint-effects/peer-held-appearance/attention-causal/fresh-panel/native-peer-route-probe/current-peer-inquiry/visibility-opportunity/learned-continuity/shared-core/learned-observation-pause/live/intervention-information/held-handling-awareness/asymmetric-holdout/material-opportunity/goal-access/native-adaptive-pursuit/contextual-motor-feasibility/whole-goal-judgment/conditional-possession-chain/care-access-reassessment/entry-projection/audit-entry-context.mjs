import {sharedPrerequisiteInquiry} from './shared-prerequisite-inquiry.mjs';
import fs from 'node:fs';import a from 'node:assert/strict';import {createNativeMotorFeasibility,attestNativeMotor} from './native-motor-feasibility-port.mjs';
const [out,file]=process.argv.slice(2),d=JSON.parse(fs.readFileSync(file)),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),models=new Map(),history=new Map(),result=[],gateProof=[],counts={},group={};let checks=0;
const sx=(r,scene)=>({actor:r.actor,session:r.session,epoch:r.epoch,scene}),ensure=s=>{const k=JSON.stringify(s);if(!models.has(k))models.set(k,createNativeMotorFeasibility(s));return models.get(k)};
const inc=(o,k)=>o[k]=(o[k]??0)+1;
const plans=d.careOffers.map(x=>({t:x.t,kind:'query',x})),rs=d.motorReceipts.map(x=>({t:x.t,kind:'receipt',x})),events=[...plans,...rs].sort((a,b)=>a.t-b.t||(a.kind==='receipt'?-1:1));
const getrow=(token,kind)=>d.rows.find(r=>r.row.kind===kind&&same(r.row.token,token))?.row;
const goalByEvent=new Map(d.careReceipts.filter(x=>x.record).map(x=>[x.actor+'|'+x.record.event,x.record.goal]));
for(const e of events){const x=e.x;
 if(e.kind==='receipt'){
  const s=sx(x.token,x.motor.scene),begin=getrow(x.token,'request'),dispatch=getrow(x.token,'dispatch-return'),end=getrow(x.token,'completion'),payment=d.accessPayments.find(y=>y.actor===s.actor&&y.payment.event===x.motor.event)?.payment;
  const r=attestNativeMotor(s,begin,dispatch,end,x.motor,payment);const live=d.motorAccepted.find(z=>z.actor===s.actor&&z.event===x.motor.event);a.ok(live);checks++;
  const z=ensure(s).record(begin,dispatch,end,x.motor,payment);a.equal(z.reason,live.reason);checks++;
  if(r)history.set(s.actor+'|'+r.event,{r,goal:goalByEvent.get(s.actor+'|'+r.event)??null});
 }else{
  const q=x.query,s={actor:q.actor,session:q.session,epoch:q.epoch,scene:q.scene},m=ensure(s);
  const estimates=q.options.map(o=>{const p=o.observedPlan,w=p?.waypoints?.[0];return w?m.read({at:q.at,motor:p.motor,ground:p.ground,terrain:w.terrain,body:p.body,start:p.start,target:w.point}):null});
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),menu=q.options.map(o=>({initial:{motor:o.action.type,start:q.position,target:o.prefix[0]},cost:o.cost,progress:dist(q.position,o.anchor.position)-dist(o.action.target,o.anchor.position)})),prerequisite=sharedPrerequisiteInquiry({options:menu,forecasts:estimates});
  const b=estimates[0],alt=estimates.map((z,i)=>({i,reason:z?.reason??null})).filter(z=>z.i>0&&['local-reached','context-reached'].includes(z.reason));
  const localPrior=b?.local?.observations?.map(o=>({event:o.event,index:o.index,label:o.label,goal:history.get(s.actor+'|'+o.event)?.goal??null}))??[];
  const foreign=localPrior.filter(r=>r.goal&&r.goal!==q.goal&&r.label===0);
  const key=s.actor+'|'+q.goal,z=group[key]??={queries:0,base:{},priorOtherGoal:0,otherGoalBlocked:0,knownReachedAlternatives:0,prerequisite:{}};z.queries++;inc(z.prerequisite,prerequisite.reason);inc(z.base,b?.reason??'none');if(foreign.length)z.priorOtherGoal++;if(b?.reason==='local-blocked'&&foreign.length)z.otherGoalBlocked++;if(alt.length)z.knownReachedAlternatives++;
  if(b?.reason==='local-blocked'||x.result.reason==='eligible-purpose-reassessment')result.push({t:x.t,actor:x.actor,goal:q.goal,base:b,foreign,alt,decisionReason:x.result.reason,selected:x.selected,prerequisite});
  if(x.result.reason==='eligible-purpose-reassessment'){
   const referenced=x.result.signal.baseEvents.map(id=>history.get(s.actor+'|'+id));
   const strict=referenced.filter(y=>{const r=y?.r;if(!r)return false;const s=r.segments[0];return s?.index===0&&s.outcome==='blocked'&&s.paid>=.99&&same(s.context.target,q.options[0].prefix[0]);});
   gateProof.push({t:x.t,actor:x.actor,goal:q.goal,referenced:referenced.map(y=>y?.r.event??null),strict:strict.map(y=>y.r.event),base:b?.reason,alternative:estimates[x.result.index]?.reason??null,foreign,prerequisite});
  }
 }
}
const z={checks,group,result,gateProof};fs.writeFileSync(out,JSON.stringify(z,null,2)+'\n');console.log(JSON.stringify({checks,group,gateProof:gateProof.slice(0,3),gates:gateProof.length,strictGates:gateProof.filter(g=>g.strict.length>=2).length}));
