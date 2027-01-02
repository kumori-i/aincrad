// Existing move endpoint, alternative host-projected observed route.
// Use only earlier individually learned conditional physical cost.
// Preserve recent actual goal progress and do not choose unknown
// or supposedly cheap shared blocked prefixes.
export const SAME_ENDPOINT_PLAN_RULES=Object.freeze({maximumTotalRatio:.75,maxSharedPrefixFraction:.5,maxOptions:15});
const finite=Number.isFinite,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),no=(reason,extra={})=>({reason,index:0,authority:false,uncertain:true,...extra});
const nonzero=p=>p.waypoints.map((w,index)=>({point:w.point,index})).filter((w,i,arr)=>!i||!same(w.point,arr[i-1].point));
export function sameEndpointRouteChoice({options,forecasts,bodySafe,recentNetProgress,maximumFirstSeconds,baseLocal}={}){
 if(!Array.isArray(options)||options.length<2||options.length>SAME_ENDPOINT_PLAN_RULES.maxOptions||!Array.isArray(forecasts)||forecasts.length!==options.length||typeof bodySafe!=='boolean'||typeof recentNetProgress!=='boolean'||!finite(maximumFirstSeconds)||maximumFirstSeconds<=0)return no('invalid-menu-or-body');
 if(!bodySafe)return no('native-needs-have-priority');if(recentNetProgress)return no('preserve-recent-personal-progress');
 const base=options[0],b=forecasts[0],goal=base?.action?.target;
 if(!goal||base.origin!=='native'||b?.authority!==false||!finite(b.estimatedPaidSeconds)||b.estimatedPaidSeconds<=0)return no('unknown-current-route');
 const bp=nonzero(base.observedPlan),candidates=[];
 for(let i=1;i<options.length;i++){
  const x=options[i],z=forecasts[i];if(!same(x.action,base.action)||z?.authority!==false||!finite(z.estimatedPaidSeconds)||z.estimatedPaidSeconds<=0||z.estimatedPaidSeconds>maximumFirstSeconds||same(x.path,base.path))continue;
  const cp=nonzero(x.observedPlan);let shared=0;while(shared<Math.min(bp.length,cp.length)&&same(bp[shared].point,cp[shared].point))shared++;
  if(shared>=Math.min(bp.length,cp.length))continue;
  let sharedPaid=0,known=true;
  if(shared>0){
   if(['local-warning','local-blocked','local-conflicting'].includes(baseLocal?.reason))continue;
   for(let j=0;j<shared;j++){const bx=b.segments.find(w=>w.index===bp[j].index)?.estimatedPaidSeconds,cx=z.segments.find(w=>w.index===cp[j].index)?.estimatedPaidSeconds;if(!finite(bx)||!finite(cx)||bx<0||cx<0){known=false;break;}sharedPaid+=Math.max(bx,cx);}
   if(!known||sharedPaid>maximumFirstSeconds*SAME_ENDPOINT_PLAN_RULES.maxSharedPrefixFraction)continue;
  }
  const ratio=z.estimatedPaidSeconds/b.estimatedPaidSeconds;
  if(ratio>SAME_ENDPOINT_PLAN_RULES.maximumTotalRatio)continue;
  candidates.push({index:i,ratio,predictedPaid:z.estimatedPaidSeconds,commonPrefix:shared,sharedPaid,baseNext:bp[shared].point,alternateNext:cp[shared].point,origin:x.origin});
 }
 if(!candidates.length)return no('no-supported-same-endpoint-route',{conditionalBase:b.estimatedPaidSeconds});
 candidates.sort((a,b)=>a.ratio-b.ratio||a.predictedPaid-b.predictedPaid||a.index-b.index);
 return no('eligible-same-endpoint-route-reassessment',{index:candidates[0].index,conditionalBase:b.estimatedPaidSeconds,options:candidates});
}
