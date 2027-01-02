// Compare candidate prefixes only through the same currently observed
// intermediate goal. The later plan is a hypothesis, not an executable
// action or hidden map. If any conditional state is missing, abstain.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),finite=Number.isFinite;
export function conditionalGoalContinuation(first,continuation,readPlan){
 const no=(reason,extra={})=>({reason,authority:false,uncertain:true,estimatedTotalPaidSeconds:null,...extra});
 if(!first||!Array.isArray(first.waypoints)||!first.waypoints.length||!continuation||typeof readPlan!=='function'||!same(first.waypoints.at(-1).point,continuation.start)||continuation.at!==first.at||!continuation.goal)return no('invalid-shared-goal-plan');
 const prefix=readPlan(first);if(!prefix||prefix.authority!==false)return no('unattested-prefix');
 if(continuation.kind==='same-endpoint'){
  if(!same(continuation.start,continuation.goal)||continuation.waypoints?.length!==0)return no('invalid-shared-endpoint');
  return no(prefix.estimatedPaidSeconds!==null?'conditional-shared-goal-estimate':'partial-prefix-estimate',{prefix,continuation:null,estimatedTotalPaidSeconds:prefix.estimatedPaidSeconds});
 }
 if(!['observed-base-suffix','known-graph-hypothesis'].includes(continuation.kind)||!Array.isArray(continuation.waypoints)||!continuation.waypoints.length||!same(continuation.waypoints.at(-1).point,continuation.goal)||typeof continuation.motor!=='string')return no('no-known-shared-goal-continuation',{prefix,continuation:null});
 const last=prefix.segments?.filter(s=>s.length>0).at(-1),ground=last?.nextGround??null;
 if(ground===null)return no('unknown-conditional-arrival-state',{prefix,continuation:null});
 const future=readPlan({at:first.at,start:continuation.start,motor:continuation.motor,ground,body:first.body,waypoints:continuation.waypoints});
 if(!future||future.authority!==false)return no('unattested-continuation',{prefix,continuation:null});
 const total=prefix.estimatedPaidSeconds!==null&&future.estimatedPaidSeconds!==null&&finite(prefix.estimatedPaidSeconds+future.estimatedPaidSeconds)?prefix.estimatedPaidSeconds+future.estimatedPaidSeconds:null;
 return no(total!==null?'conditional-shared-goal-estimate':'partial-shared-goal-estimate',{prefix,continuation:future,estimatedTotalPaidSeconds:total});
}
