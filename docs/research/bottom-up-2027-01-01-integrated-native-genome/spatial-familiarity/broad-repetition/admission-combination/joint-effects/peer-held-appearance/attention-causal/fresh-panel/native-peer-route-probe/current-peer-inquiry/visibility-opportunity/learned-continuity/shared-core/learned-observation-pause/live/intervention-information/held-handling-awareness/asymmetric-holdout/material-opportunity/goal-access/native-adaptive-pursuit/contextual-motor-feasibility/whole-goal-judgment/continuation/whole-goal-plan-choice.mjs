// Conditional comparison of currently offered native actions, each with
// a hypothetical observed continuation to a common intermediate goal.
// Learned forecasts are not promises; recent firsthand progress protects
// the existing choice, and unknown continuation is not treated as cheap.
export const WHOLE_GOAL_PLAN_RULES=Object.freeze({maximumTotalRatio:.75,maxOptions:25});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),finite=Number.isFinite,no=(reason,extra={})=>({reason,index:0,authority:false,uncertain:true,...extra});
export function wholeGoalPlanChoice({options,comparisons,bodySafe,recentNetProgress,maximumFirstSeconds}={}){
 if(!Array.isArray(options)||options.length<2||options.length>WHOLE_GOAL_PLAN_RULES.maxOptions||!Array.isArray(comparisons)||comparisons.length!==options.length||typeof bodySafe!=='boolean'||typeof recentNetProgress!=='boolean'||!finite(maximumFirstSeconds)||maximumFirstSeconds<=0)return no('invalid-menu-or-body');
 if(!bodySafe)return no('native-needs-have-priority');if(recentNetProgress)return no('preserve-recent-personal-progress');
 const base=options[0],b=comparisons[0],goal=base?.continuation?.goal;
 if(!goal||!base.initialMotor||base.continuation.kind!=='same-endpoint'||!same(goal,base.action?.target)||b?.authority!==false||b.reason!=='conditional-shared-goal-estimate'||!finite(b.estimatedTotalPaidSeconds)||b.estimatedTotalPaidSeconds<=0)return no('unknown-current-whole-plan');
 const optionsFound=[];
 for(let i=1;i<options.length;i++){
  const x=options[i],z=comparisons[i];if(!x?.initialMotor||!same(x.continuation?.goal,goal)||z?.authority!==false||z.reason!=='conditional-shared-goal-estimate'||!finite(z.estimatedTotalPaidSeconds)||z.estimatedTotalPaidSeconds<=0||!finite(z.prefix?.estimatedPaidSeconds)||z.prefix.estimatedPaidSeconds<=0||z.prefix.estimatedPaidSeconds>maximumFirstSeconds)continue;
  // Do not call a relabeled route with an identical first operation
  // a new initial experiment at a blocked physical prerequisite.
  const p=base.initialMotor,q=x.initialMotor;if(p.motor===q.motor&&same(p.start,q.start)&&same(p.target,q.target))continue;
  const ratio=z.estimatedTotalPaidSeconds/b.estimatedTotalPaidSeconds;
  if(ratio>WHOLE_GOAL_PLAN_RULES.maximumTotalRatio)continue;
  optionsFound.push({index:i,ratio,conditionalTotal:z.estimatedTotalPaidSeconds,conditionalPrefix:z.prefix.estimatedPaidSeconds,continuationKind:x.continuation.kind});
 }
 if(!optionsFound.length)return no('no-supported-whole-goal-improvement',{conditionalBase:b.estimatedTotalPaidSeconds});
 optionsFound.sort((a,b)=>a.ratio-b.ratio||a.conditionalPrefix-b.conditionalPrefix||a.index-b.index);
 return no('eligible-conditional-whole-goal-reassessment',{index:optionsFound[0].index,conditionalBase:b.estimatedTotalPaidSeconds,options:optionsFound});
}
