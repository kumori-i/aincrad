// Candidate-only comparison of two previously experienced interventions.
// Own observed information estimates and own mean elapsed commitment are
// separate. A strict Pareto improvement can motivate a new *hypothesis*
// for an experiment, not a causal action effect, reward or authority.
const no=reason=>({reason,authority:false}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),valid=x=>x&&x.reason==='own-intervention-information-estimate'&&x.authority===false&&x.uncertain===true&&typeof x.action==='string'&&x.action.length>0&&Number.isFinite(x.meanElapsedActionSeconds)&&x.meanElapsedActionSeconds>0;
const supported=x=>x&&Number.isFinite(x.p)&&x.p>=0&&x.p<=1&&Number.isSafeInteger(x.count)&&x.count>=2;
export const INTERVENTION_COMPARISON_RULES=Object.freeze({minimumOwnContext:2,maximumNearTie:1.5});
export function compareOwnInterventionInformation(base,candidate,{protectedChoice,knownUseful,nativeGap}={}){
 if(protectedChoice!==false||knownUseful!==false||!Number.isFinite(nativeGap)||nativeGap<0||nativeGap>INTERVENTION_COMPARISON_RULES.maximumNearTie)return no('preserve-native-or-body-priority');
 if(!valid(base)||!valid(candidate)||base.action===candidate.action||!same(base.context,candidate.context))return no('no-comparable-prior-own-actions');
 if(base.historySaturated||candidate.historySaturated)return no('incomplete-private-history');
 const level=supported(base.specific)&&supported(candidate.specific)?'specific':supported(base.coarse)&&supported(candidate.coarse)?'coarse':null;
 if(!level)return no('insufficient-comparable-context');
 if(!(candidate[level].p>base[level].p)||candidate.meanElapsedActionSeconds>base.meanElapsedActionSeconds)return no('no-own-information-time-dominance');
 return {reason:'candidate-own-information-dominance',authority:false,level,base:{action:base.action,estimatedWitness:base[level],meanElapsedSeconds:base.meanElapsedActionSeconds},candidate:{action:candidate.action,estimatedWitness:candidate[level],meanElapsedSeconds:candidate.meanElapsedActionSeconds},nativeGap,uncertain:true};
}
