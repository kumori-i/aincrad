// Optional, reversible inquiry choice under uncertainty, not a declaration
// of peer intent or permanent absence. Only real existing local options.
export const TENTATIVE_RESOURCE_ALTERNATIVE_RULES=Object.freeze({minimumProbability:.8,maximumScoreGap:1.5,maxOptions:64});
const K=['actor','session','epoch','scene'],R=TENTATIVE_RESOURCE_ALTERNATIVE_RULES,str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite,point=p=>p&&finite(p.x)&&finite(p.y),same=(s,r)=>r&&K.every(k=>s[k]===r[k]),no=(reason,extra={})=>({reason,authority:false,index:0,...extra});
const cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
export function tentativePeerResourceAlternative(scope,{at,tick,view,choices,sequence,freeHand,bodySafe,protectedRank,belief,earlier,reach}={}){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||!finite(at)||!Number.isSafeInteger(tick)||!view||view.actor!==scope.actor||view.epoch!==scope.epoch||view.scene!==scope.scene||!point(view.position)||!Array.isArray(view.objects)||!Array.isArray(view.inventory)||!Array.isArray(choices)||choices.length<2||choices.length>R.maxOptions||!finite(reach)||reach<=0||!Array.isArray(earlier))return no('invalid-actual-optional-menu');
 if(!bodySafe||protectedRank||sequence===0||freeHand===0)return no('protected-body-or-rank');
 const base=choices[0],id=base?.action?.targetId,verb=base?.action?.type;
 if(!str(id)||!str(verb)||!finite(base.score)||view.inventory.includes(id)||view.objects.some(o=>o.id===id&&o.scene===scope.scene))return no('base-identity-positively-present-or-unknown');
 if(!same(scope,belief)||belief.target!==id||belief.authority!==false||belief.uncertain!==true||belief.reopened!==false||!Number.isSafeInteger(belief.end)||belief.end>=tick||belief.selection?.reason!=='earlier-own-paired-reliability-selected'||belief.selection?.supported!==true||!finite(belief.selection.probability)||belief.selection.probability<R.minimumProbability)return no('no-earlier-calibrated-social-expectation');
 for(let i=1;i<choices.length;i++){
  const c=choices[i],target=c?.action?.targetId;if(i===sequence||i===freeHand||c?.action?.type!==verb||!str(target)||target===id||!finite(c.score)||base.score-c.score<0||base.score-c.score>R.maximumScoreGap||view.inventory.includes(target))continue;
  const matches=view.objects.filter(o=>o.id===target&&o.scene===scope.scene),o=matches[0],k=cue(o);
  if(matches.length!==1||!point(o.position)||o.motion!=='still'||!finite(o.count)||o.count<=0||!k||Math.hypot(o.position.x-view.position.x,o.position.y-view.position.y)>reach)continue;
  const evidence=earlier.filter(e=>same(scope,e)&&e.target!==target&&e.verb===verb&&e.cue===k&&e.ok===true&&finite(e.at)&&e.at<at&&finite(e.paid)&&e.paid>0);
  if(!evidence.length)continue;
  return no('eligible-tentative-social-alternative',{index:i,base:structuredClone(base.action),choice:structuredClone(c.action),priorPeerObservation:structuredClone(belief),ownPhysicalExamples:structuredClone(evidence),scoreGap:base.score-c.score});
 }
 return no('no-own-supported-visible-alternative');
}
