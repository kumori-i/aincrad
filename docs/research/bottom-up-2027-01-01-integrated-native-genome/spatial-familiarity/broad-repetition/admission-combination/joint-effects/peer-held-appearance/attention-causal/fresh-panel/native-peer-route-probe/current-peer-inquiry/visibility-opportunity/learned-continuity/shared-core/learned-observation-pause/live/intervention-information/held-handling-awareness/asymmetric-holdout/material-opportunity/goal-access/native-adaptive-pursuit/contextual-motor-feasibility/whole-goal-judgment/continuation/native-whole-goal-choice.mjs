import {wholeGoalPlanChoice} from './whole-goal-plan-choice.mjs';
export function nativeWholeGoalChoice(offer,comparisons,body,priorAccess,maximumFirstSeconds){
 const bodySafe=!!body&&!['urgent','distressed'].includes(body.overall)&&!['winded','exhausted'].includes(body.stamina)&&body.energy!=='depleted'&&!['hurting','severe'].includes(body.pain)&&!body.thermal?.startsWith('dangerously');
 return wholeGoalPlanChoice({options:offer.options,comparisons,bodySafe,recentNetProgress:priorAccess?.reason==='recent-net-progress',maximumFirstSeconds});
}
