// Shared learning genome: compare current admissible plans for the same
// retained goal using individually learned conditional paid effort. The
// host supplies local prerequisite identity and attestable estimates.
// No coordinates, motor labels, object types, goal rewards or dispatch.
export const OBSERVED_PLAN_ARBITRATION_RULES=Object.freeze({maximumTotalRatio:.75,maxSharedPrefixFraction:.5,maxOptions:15,maxPrerequisites:128});
const R=OBSERVED_PLAN_ARBITRATION_RULES,finite=Number.isFinite,str=x=>typeof x==='string'&&x.length>0&&x.length<=256;
const no=(reason,extra={})=>({reason,index:0,authority:false,uncertain:true,...extra});
const valid=o=>o&&str(o.goal)&&Array.isArray(o.steps)&&o.steps.length>0&&o.steps.length<=R.maxPrerequisites&&o.steps.every(s=>s&&str(s.key))&&typeof o.baseline==='boolean'&&typeof o.attested==='boolean';
export function arbitrateObservedPlans({options,bodySafe,recentNetProgress,maximumFirstSeconds,basePrefixConflict}={}){
 if(!Array.isArray(options)||options.length<2||options.length>R.maxOptions||typeof bodySafe!=='boolean'||typeof recentNetProgress!=='boolean'||!finite(maximumFirstSeconds)||maximumFirstSeconds<=0||typeof basePrefixConflict!=='boolean')return no('invalid-menu-or-body');
 if(!bodySafe)return no('native-needs-have-priority');if(recentNetProgress)return no('preserve-recent-personal-progress');
 const base=options[0];if(!valid(base)||!base.baseline||!base.attested||!finite(base.estimatedPaidSeconds)||base.estimatedPaidSeconds<=0)return no('unknown-current-plan');
 const bp=base.steps,candidates=[];
 for(let i=1;i<options.length;i++){
  const x=options[i];if(!valid(x)||x.goal!==base.goal||!x.attested||!finite(x.estimatedPaidSeconds)||x.estimatedPaidSeconds<=0||x.estimatedPaidSeconds>maximumFirstSeconds)continue;
  let shared=0;while(shared<Math.min(bp.length,x.steps.length)&&bp[shared].key===x.steps[shared].key)shared++;
  if(shared>=Math.min(bp.length,x.steps.length))continue;
  let sharedPaid=0,known=true;
  if(shared>0){if(basePrefixConflict)continue;for(let j=0;j<shared;j++){const b=bp[j].paid,c=x.steps[j].paid;if(!finite(b)||!finite(c)||b<0||c<0){known=false;break;}sharedPaid+=Math.max(b,c);}if(!known||sharedPaid>maximumFirstSeconds*R.maxSharedPrefixFraction)continue;}
  const ratio=x.estimatedPaidSeconds/base.estimatedPaidSeconds;if(ratio>R.maximumTotalRatio)continue;
  candidates.push({index:i,ratio,predictedPaid:x.estimatedPaidSeconds,commonPrefix:shared,sharedPaid,baseNext:bp[shared].key,alternateNext:x.steps[shared].key});
 }
 if(!candidates.length)return no('no-supported-same-goal-plan',{conditionalBase:base.estimatedPaidSeconds});
 candidates.sort((a,b)=>a.ratio-b.ratio||a.predictedPaid-b.predictedPaid||a.index-b.index);
 return no('eligible-same-goal-reassessment',{index:candidates[0].index,conditionalBase:base.estimatedPaidSeconds,options:candidates});
}
