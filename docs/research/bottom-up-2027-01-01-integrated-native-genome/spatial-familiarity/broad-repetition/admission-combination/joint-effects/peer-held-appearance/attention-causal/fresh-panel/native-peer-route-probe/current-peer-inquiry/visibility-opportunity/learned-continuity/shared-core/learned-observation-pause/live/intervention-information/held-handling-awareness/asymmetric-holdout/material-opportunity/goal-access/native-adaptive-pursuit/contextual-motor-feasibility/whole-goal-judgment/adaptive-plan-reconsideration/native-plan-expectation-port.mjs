// Native construction boundary for private, actual-experience plan models.
// Exact paid motor receipt attestation is reused. The prior observed plan
// and later contact snapshots are distinct; no hidden future geometry.
import {attestNativeMotor} from './native-motor-feasibility-port.mjs';
import {createOwnPaidEffortYield} from './own-paid-effort-yield.mjs';
import {createOwnSensoryArrivalExpectation} from './own-sensory-arrival-expectation.mjs';
import {observedPlanExpectation} from './observed-plan-expectation.mjs';
const key=x=>JSON.stringify(x),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function attestNativeSensoryArrival(scope,r,raw){
 const transitions=[];
 for(const x of raw.segments){
  if(!x.advanced||!x.context.terrain)continue;
  const next=raw.segments.find(o=>o.index===x.index+1);
  if(!next||dist(next.context.start,x.context.target)>=3||next.context.at<x.reachedAt||next.context.at-x.reachedAt>.25+1e-7)continue;
  const q={index:x.index,target:key(x.context.target),cue:x.context.terrain,from:x.context.ground,felt:next.context.ground,startAt:x.context.at,arrivedAt:x.reachedAt,feltAt:next.context.at,paid:x.paid};
  if(q.startAt<r.startedAt||q.arrivedAt<=q.startAt||q.feltAt>r.endedAt)continue;
  transitions.push(q);
 }
 return {...scope,event:r.event,startedAt:r.startedAt,endedAt:r.endedAt,transitions};
}
export function createNativePlanExpectationPort(scope){
 let py=null,qy=null,pa=null,qa=null,closed=false;
 const Y=createOwnPaidEffortYield(scope,(_,r)=>r===py?r:null,(_,q)=>q===qy?q:null),A=createOwnSensoryArrivalExpectation(scope,(_,r)=>r===pa?r:null,(_,q)=>q===qa?q:null);
 function yieldRead(c){qy={...scope,authority:false,context:c};try{return Y.query(qy)}finally{qy=null}}
 function arrivalRead(c){qa={...scope,authority:false,...c};try{return A.query(qa)}finally{qa=null}}
 function read(plan){if(closed)return null;return observedPlanExpectation(plan,yieldRead,arrivalRead);}
 function record(begin,dispatch,completion,motor,payment){
  if(closed)return {reason:'closed',authority:false};
  const r=attestNativeMotor(scope,begin,dispatch,completion,motor,payment);if(!r)return {reason:'unattested-native',authority:false};
  py=r;let y;try{y=Y.receive(r)}finally{py=null}
  const t=attestNativeSensoryArrival(scope,r,motor);pa=t;
  try{const z=A.receive(t);return {reason:'retained-current-private-physical-experience',authority:false,yieldReason:y.reason,paidEffects:y.added?.length??null,sensoryReason:z.reason,transitions:z.count??null};}finally{pa=null}
 }
 return Object.freeze({read,readEffect:yieldRead,record,inspect:()=>({yield:Y.inspect(),sensory:A.inspect()}),close(){closed=true;Y.close();A.close();}});
}
