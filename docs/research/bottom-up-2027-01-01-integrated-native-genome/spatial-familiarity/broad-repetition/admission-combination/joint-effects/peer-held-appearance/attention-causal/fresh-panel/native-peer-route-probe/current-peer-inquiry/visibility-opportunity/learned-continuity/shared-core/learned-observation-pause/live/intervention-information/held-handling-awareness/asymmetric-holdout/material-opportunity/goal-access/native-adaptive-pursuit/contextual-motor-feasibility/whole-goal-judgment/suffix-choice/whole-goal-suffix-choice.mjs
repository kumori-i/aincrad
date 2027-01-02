// Different paths may share a safe initial prerequisite but diverge
// later in the CURRENT genuinely available action. Do not confuse a
// shorter prefix followed by a hypothetical continuation with that
// actual divergence. This is a separate conservative comparison.
import {WHOLE_GOAL_PLAN_RULES} from './whole-goal-plan-choice.mjs';
export const WHOLE_GOAL_SUFFIX_RULES=Object.freeze({maxSharedPrefixFraction:.5});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),finite=Number.isFinite,no=(reason,extra={})=>({reason,index:0,authority:false,uncertain:true,...extra});
const normalized=p=>p?.waypoints?.map((w,index)=>({point:w.point,index})).filter((w,i,arr)=>!i||!same(w.point,arr[i-1].point))??[];
export function wholeGoalSuffixChoice({options,comparisons,bodySafe,recentNetProgress,maximumFirstSeconds,localForecast}={}){
 if(!Array.isArray(options)||options.length<2||options.length>WHOLE_GOAL_PLAN_RULES.maxOptions||!Array.isArray(comparisons)||comparisons.length!==options.length||typeof bodySafe!=='boolean'||typeof recentNetProgress!=='boolean'||!finite(maximumFirstSeconds)||maximumFirstSeconds<=0)return no('invalid-menu-or-body');
 if(!bodySafe)return no('native-needs-have-priority');if(recentNetProgress)return no('preserve-recent-personal-progress');
 if(['local-blocked','local-warning','local-conflicting'].includes(localForecast?.reason))return no('shared-prefix-local-uncertainty');
 const base=options[0],b=comparisons[0],goal=base?.continuation?.goal,basePath=normalized(base?.observedPlan);
 if(!goal||!base.initialMotor||base.continuation.kind!=='same-endpoint'||!same(goal,base.action?.target)||b?.authority!==false||b.reason!=='conditional-shared-goal-estimate'||!finite(b.estimatedTotalPaidSeconds)||b.estimatedTotalPaidSeconds<=0||basePath.length<2)return no('unknown-current-whole-plan');
 const candidates=[];
 for(let i=1;i<options.length;i++){
  const x=options[i],z=comparisons[i];if(!x?.initialMotor||!same(x.continuation?.goal,goal)||z?.authority!==false||z.reason!=='conditional-shared-goal-estimate'||!finite(z.estimatedTotalPaidSeconds)||z.estimatedTotalPaidSeconds<=0||!finite(z.prefix?.estimatedPaidSeconds)||z.prefix.estimatedPaidSeconds<=0||z.prefix.estimatedPaidSeconds>maximumFirstSeconds)continue;
  const p=base.initialMotor,q=x.initialMotor;if(!(p.motor===q.motor&&same(p.start,q.start)&&same(p.target,q.target)))continue;
  const path=normalized(x.observedPlan);let common=0;while(common<Math.min(basePath.length,path.length)&&same(basePath[common].point,path[common].point))common++;
  // Divergence must be in both actually offered paths before each one's
  // endpoint, not only in the hypothetical future graph.
  if(!common||common>=Math.min(basePath.length,path.length))continue;
  const times=[];
  for(let k=0;k<common;k++){
   const bx=b.prefix.segments.find(s=>s.index===basePath[k].index)?.estimatedPaidSeconds,ax=z.prefix.segments.find(s=>s.index===path[k].index)?.estimatedPaidSeconds;
   if(!finite(bx)||!finite(ax)||bx<0||ax<0){times.length=0;break;}times.push(Math.max(bx,ax));
  }
  if(times.length!==common)continue;
  const sharedPaid=times.reduce((v,t)=>v+t,0);if(sharedPaid>maximumFirstSeconds*WHOLE_GOAL_SUFFIX_RULES.maxSharedPrefixFraction)continue;
  const ratio=z.estimatedTotalPaidSeconds/b.estimatedTotalPaidSeconds;if(ratio>WHOLE_GOAL_PLAN_RULES.maximumTotalRatio)continue;
  candidates.push({index:i,ratio,sharedPrefixSegments:common,conditionalSharedPaid:sharedPaid,conditionalTotal:z.estimatedTotalPaidSeconds,conditionalPrefix:z.prefix.estimatedPaidSeconds,baseNext:basePath[common].point,alternateNext:path[common].point});
 }
 if(!candidates.length)return no('no-supported-actual-suffix-improvement',{conditionalBase:b.estimatedTotalPaidSeconds});
 candidates.sort((a,b)=>a.ratio-b.ratio||a.conditionalPrefix-b.conditionalPrefix||a.index-b.index);
 return no('eligible-shared-prefix-sequence-reassessment',{index:candidates[0].index,conditionalBase:b.estimatedTotalPaidSeconds,options:candidates});
}
