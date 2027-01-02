// No task-specific goal or ownership inference. A generic optional motor
// alternative may bypass a personally learned immediate access risk; fresh
// positive scene sight always defeats the risk. It never blocks bodily care.
import {SOCIAL_ACCESS_RULES} from './own-social-access-expectation.mjs';
export const SOCIAL_ACCESS_ALTERNATIVE_RULES=Object.freeze({maxScoreGap:1.5,maxOptions:64,minProbability:SOCIAL_ACCESS_RULES.highRefusal});
const R=SOCIAL_ACCESS_ALTERNATIVE_RULES,K=['actor','session','epoch','scene'],finite=Number.isFinite,str=x=>typeof x==='string'&&x.length>0,point=x=>finite(x?.x)&&finite(x?.y),same=(s,r)=>r&&K.every(k=>r[k]===s[k]),none=(reason,extra={})=>({reason,index:0,authority:false,...extra}),cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
export function tentativeSocialAccessAlternative(scope,o={}){
 const {at,tick,view,choices,sequence,freeHand,bodySafe,protectedRank,risk,earlier,reach}=o;
 if(!scope||!str(scope.actor)||!str(scope.session)||!str(scope.scene)||!Number.isSafeInteger(scope.epoch)||!finite(at)||!Number.isSafeInteger(tick)||!view||view.actor!==scope.actor||view.scene!==scope.scene||view.epoch!==scope.epoch||!point(view.position)||!Array.isArray(view.inventory)||!Array.isArray(view.objects)||!Array.isArray(choices)||choices.length<2||choices.length>R.maxOptions||!Array.isArray(earlier)||!finite(reach)||reach<=0)return none('invalid-optional-access-menu');
 if(bodySafe!==true||protectedRank!==false||sequence===0||freeHand===0)return none('protected-rank-or-care');
 const b=choices[0],target=b?.action?.targetId,motor=b?.action?.type;
 if(!str(target)||!str(motor)||!finite(b.score)||view.inventory.includes(target)||view.objects.some(x=>x.id===target&&x.scene===scope.scene))return none('positive-own-current-source-or-invalid-target');
 if(!same(scope,risk)||risk.target!==target||risk.motor!==motor||risk.tick!==tick)return none('risk-not-bound-to-current-own-choice');
 const prediction=risk.prediction;
 if(!prediction||prediction.reason!=='own-learned-visual-access'||prediction.authority!==false||prediction.uncertain!==true||prediction.supported!==true||!['peer-contact','recent-peer-contact'].includes(prediction.context?.kind)||!Number.isSafeInteger(prediction.context.frameTick)||prediction.context.frameTick>=tick||tick-prediction.context.frameTick>SOCIAL_ACCESS_RULES.maxFrameAge||!finite(prediction.probability)||prediction.probability<R.minProbability||prediction.probability<=prediction.base?.probability)return none('no-calibrated-earlier-own-access-risk');
 if(!Array.isArray(prediction.local?.examples)||prediction.local.examples.length<SOCIAL_ACCESS_RULES.minimumDistinct||prediction.local.examples.some(x=>x.target===target))return none('nonindependent-own-evidence');
 for(let i=1;i<choices.length;i++){
  const c=choices[i],id=c?.action?.targetId;if(i===sequence||i===freeHand||!str(id)||id===target||c?.action?.type!==motor||!finite(c.score)||b.score-c.score<0||b.score-c.score>R.maxScoreGap||view.inventory.includes(id))continue;
  const candidates=view.objects.filter(x=>x.id===id&&x.scene===scope.scene),v=candidates[0],k=cue(v);
  if(candidates.length!==1||!k||!point(v.position)||v.motion!=='still'||!finite(v.count)||v.count<=0||Math.hypot(v.position.x-view.position.x,v.position.y-view.position.y)>reach)continue;
  const own=earlier.filter(x=>same(scope,x)&&x.target!==id&&x.verb===motor&&x.cue===k&&x.ok===true&&finite(x.at)&&x.at<at&&finite(x.paid)&&x.paid>0);
  if(!own.length)continue;
  return none('eligible-learned-social-access-alternative',{index:i,base:structuredClone(b.action),choice:structuredClone(c.action),priorAccess:structuredClone(prediction),ownPaidExamples:structuredClone(own),scoreGap:b.score-c.score});
 }
 return none('no-feasible-supported-alternative');
}
