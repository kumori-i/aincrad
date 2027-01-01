// Experimental read-only observation of actual native funded propulsion.
// Registered actors only. No policy, save, RNG or movement authority.
const states=new WeakMap();
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const xy=p=>({x:p.x,y:p.y});
const same=(a,b)=>point(a)&&point(b)&&a.x===b.x&&a.y===b.y;
const type=t=>['move','swim','climb'].includes(t);
const planned=a=>Array.isArray(a?.route)&&a.route.length>0&&a.route.length<=128&&a.route.every(point)?a.route.map(xy):null;
const stablePlan=(o,a)=>o.plan&&a?.route===o.planRef&&a.route.length===o.plan.length&&a.route.every((p,i)=>same(p,o.plan[i]));
const valid=(n,a,o)=>o.active===a&&o.actor===n&&n.id===o.id&&n.epoch===o.epoch&&n.scene===o.scene&&n.memory===o.memory&&n.discovery===o.discovery&&n.physiology===o.physiology&&a?.request?.type===o.type&&same(a.request.target,o.target)&&a.startedAt===o.startedAt;
const fail=(s,reason)=>{s.invalid[reason]=(s.invalid[reason]??0)+1;s.current=null;};
export function enableResearchPaidMovement(n,{capacity=4096}={}){
 if(states.has(n)||!Number.isSafeInteger(capacity)||capacity<1||capacity>8192||n.active)throw new Error('invalid or late movement observation registration');
 states.set(n,{capacity,rows:[],current:null,invalid:{},dropped:0,started:0,finished:0});
}
export function beginResearchPaidMovement(n,a,e,world){
 const s=states.get(n);if(!s)return;
 try{
  if(s.current)fail(s,'replaced-before-completion');
  if(!a||n.active!==a||world?.fundedAdvance!==true||n.active.request!==a.request||!type(a.request?.type)||!point(a.request?.target)||!same(a.startPosition,n.position)||!Number.isFinite(a.startedAt)||a.startedAt!==n.elapsed||n.mode!=='discovery'||typeof n.id!=='string'||!Number.isSafeInteger(n.epoch)||typeof n.scene!=='string')return;
  s.started++;
  s.current={actor:n,id:n.id,epoch:n.epoch,scene:n.scene,memory:n.memory,discovery:n.discovery,physiology:n.physiology,active:a,environment:e,ecology:e.ecology,world,type:a.request.type,target:xy(a.request.target),start:xy(a.startPosition),startedAt:a.startedAt,paid:0,attempts:0,propelled:0,netMotion:0,lastAt:a.startedAt,plan:planned(a),planRef:a.route,planChanged:false};
 }catch{fail(s,'start-error');}
}
export function noteResearchPaidMovement(n,a,e,world,funded,motion,before,duration){
 const s=states.get(n),o=s?.current;if(!o)return;
 try{
  if(!valid(n,a,o)||n.active!==a||e!==o.environment||e.ecology!==o.ecology||world!==o.world||
   !Number.isFinite(n.elapsed)||n.elapsed<=o.lastAt||!Number.isFinite(duration)||duration<=0||
   !Number.isFinite(funded)||funded<0||funded>duration+1e-8||!Number.isFinite(motion?.paidSeconds)||Math.abs(funded-motion.paidSeconds)>1e-8||
   !Number.isFinite(motion.inputDx)||!Number.isFinite(motion.inputDy)||!point(before)||!point(n.position)||
   funded===0&&Math.hypot(motion.inputDx,motion.inputDy)>1e-8){fail(s,'invalid-funded-step');return;}
  if(o.planRef!==a.route)o.planChanged=true;
  o.paid+=funded;o.attempts++;o.propelled+=Math.hypot(motion.inputDx,motion.inputDy);
  // Net displacement during the funded call may include drift. Never call this propulsion.
  o.netMotion+=Math.hypot(n.position.x-before.x,n.position.y-before.y);o.lastAt=n.elapsed;
 }catch{fail(s,'step-error');}
}
export function finishResearchPaidMovement(n,a,request,result,event,world){
 const s=states.get(n),o=s?.current;if(!o)return;
 try{
  if(!valid(n,a,o)||request!==a.request||o.environment.ecology!==o.ecology||world!==o.world||!point(n.position)||!Number.isFinite(n.elapsed)||n.elapsed<o.lastAt||
   o.paid>n.elapsed-o.startedAt+1e-6||!Number.isFinite(o.paid)||!Number.isFinite(o.propelled)||!Number.isFinite(o.netMotion)||
   typeof result?.ok!=='boolean'||typeof result.code!=='string'||!Number.isSafeInteger(event?.id)||event.id<0){fail(s,'invalid-completion');return;}
  s.current=null;s.finished++;
  const row={actor:o.id,epoch:o.epoch,scene:o.scene,eventId:event.id,action:{type:o.type,target:xy(o.target)},start:xy(o.start),end:xy(n.position),startedAt:o.startedAt,endedAt:n.elapsed,paidSeconds:o.paid,fundedCalls:o.attempts,propelledDistance:o.propelled,netDuringFundedDistance:o.netMotion,ok:result.ok,code:result.code};
  // Record only the actor's actual admitted bounded native planner route;
  // not the world map, not a speculative or repaired route. Keep route
  // uncertainty distinct from the exact payment summary.
  const stable=!!(!o.planChanged&&stablePlan(o,a)),index=Number.isSafeInteger(a.index)?a.index:null;
  const blocked=stable&&result.code==='ROUTE_BLOCKED'&&index!==null&&index>=0&&index<o.plan.length&&same(result.blockedTarget,o.plan[index]);
  row.routeWitness={status:stable?'stable-admitted-plan':'unavailable-or-changed',waypoints:stable?o.plan:null,index:stable?index:null,blockedSegment:blocked?{from:index>0?o.plan[index-1]:o.start,to:o.plan[index]}:null};

  // Exact zero paid is not a paid experience; all rows are observations only.
  if(s.rows.length<s.capacity)s.rows.push(row);else s.dropped++;
 }catch{fail(s,'completion-error');}
}
export function drainResearchPaidMovement(n){
 const s=states.get(n);if(!s)return null;
 if(s.current&&(!valid(n,s.current.active,s.current)||n.active!==s.current.active))fail(s,'uncaptured-active-change');
 return {rows:s.rows.splice(0),stats:{started:s.started,finished:s.finished,invalid:{...s.invalid},dropped:s.dropped,pending:!!s.current}};
}
