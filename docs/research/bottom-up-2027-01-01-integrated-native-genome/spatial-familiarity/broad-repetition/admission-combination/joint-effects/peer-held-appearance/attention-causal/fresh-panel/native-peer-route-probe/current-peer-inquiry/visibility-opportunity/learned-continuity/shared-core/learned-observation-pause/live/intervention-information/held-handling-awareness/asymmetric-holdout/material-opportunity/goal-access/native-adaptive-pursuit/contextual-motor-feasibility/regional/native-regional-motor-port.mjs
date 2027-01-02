import {createOwnRegionalMotorFeasibility as createOwnMotorFeasibility} from './own-motor-feasibility-regional.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),finite=Number.isFinite,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),movement=x=>['move','swim','climb'].includes(x);
export function attestNativeMotor(scope,begin,dispatch,completion,motor,payment){
 const t=completion?.token,r=completion?.result,c=completion?.route,p=motor;
 if(!t||t.actor!==scope.actor||t.epoch!==scope.epoch||t.session!==scope.session||!same(begin?.token,t)||!same(dispatch?.token,t)||begin?.kind!=='request'||dispatch?.kind!=='dispatch-return'||completion?.kind!=='completion'||!(begin.recordSequence<dispatch.recordSequence&&dispatch.recordSequence<completion.recordSequence)||dispatch.admitted!==true||dispatch.threw!==false||completion.link!=='exact-active-or-synchronous-request'||!p||p.actor!==scope.actor||p.epoch!==scope.epoch||p.scene!==scope.scene||begin.start.epoch!==scope.epoch||begin.start.scene!==scope.scene||completion.end.epoch!==scope.epoch||completion.end.scene!==scope.scene||p.event!==completion.eventId||p.startedAt!==begin.start.at||p.endAt!==completion.end.at||!same(p.start,begin.start.position)||!same(p.end,completion.end.position)||!same(p.action,dispatch.normalizedRequest)||!same(p.action,completion.request)||!movement(p.action.type)||p.ok!==r.ok||p.result!==r.code||!Array.isArray(p.path)||!p.path.length||p.path.length!==dispatch.route?.length||p.path.length!==c?.length||p.routeIndex!==c.index||!same(p.path.at(-1),dispatch.route.endpoint)||!same(p.path.at(-1),c.endpoint)||!Array.isArray(p.segments)||!p.segments.length||!payment||payment.event!==p.event||!same(payment.action,p.action)||!same(payment.start,p.start)||!same(payment.end,p.end)||payment.startAt!==p.startedAt||payment.endAt!==p.endAt||Math.abs(payment.paidSeconds-p.segments.reduce((v,s)=>v+s.paid,0))>1e-6||p.recovery)return null;
 const records=[];
 for(const s of p.segments){
  if(!Number.isSafeInteger(s.index)||s.index<0||s.index>=p.path.length||s.index>p.routeIndex||!same(s.context.target,p.path[s.index])||s.context.motor!==p.action.type||!same(s.context.start,s.start)||s.context.at!==s.firstAt||s.firstAt<p.startedAt||s.lastAt>p.endAt||s.lastAt<s.firstAt||s.steps<1||!finite(s.paid)||s.paid<=0||!finite(s.propulsion)||Math.hypot(s.dx,s.dy)>s.propulsion+1e-6)return null;
  let outcome='unresolved',end=s.end;
  if(s.advanced){
   if(s.index>=p.routeIndex||!(s.reachedAt>=s.lastAt&&s.reachedAt<=p.endAt)||dist(s.reached,s.context.target)>=3+1e-7)return null;
   outcome='reached';end=s.reached;
  } else if(s.index<p.routeIndex)return null;
  else if(r.code==='ROUTE_BLOCKED'&&s.index===p.routeIndex)outcome='blocked';
  records.push({index:s.index,context:s.context,start:s.start,end,paid:s.paid,propulsion:s.propulsion,signed:s.signed,outcome});
 }
 return {...scope,event:p.event,motor:p.action.type,startedAt:p.startedAt,endedAt:p.endAt,terminal:r.code==='ROUTE_BLOCKED'?'blocked':r.code==='ARRIVED'?'arrived':'other',terminalIndex:p.routeIndex,segments:records};
}
export function createNativeMotorFeasibility(scope){
 let permit=null,query=null;
 const memory=createOwnMotorFeasibility(scope,(_,e)=>permit===e?e:null,(_,q)=>query===q?q:null);
 return Object.freeze({
  record(begin,dispatch,end,motor,payment){const r=attestNativeMotor(scope,begin,dispatch,end,motor,payment);if(!r)return {reason:'unattested-native',authority:false,record:null};permit=r;try{return {...memory.receive(r),record:r};}finally{permit=null;}},
  read(context){const r={...scope,authority:false,context};query=r;try{return memory.query(r);}finally{query=null;}},
  inspect:()=>memory.inspect(),close:()=>memory.close()
 });
}
