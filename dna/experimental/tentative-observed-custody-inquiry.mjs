// A newly available observed physical relation can suggest an existing
// optional action only after the observer's own earlier learned effect.
// No reward, peer motor label, hidden ownership or guaranteed access.
export const OBSERVED_CUSTODY_INQUIRY_RULES=Object.freeze({minimumProbability:.75,maximumAgeTicks:3600,maximumScoreGap:1.5,maxOptions:64});
const R=OBSERVED_CUSTODY_INQUIRY_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite,point=p=>finite(p?.x)&&finite(p?.y),same=(s,r)=>r&&K.every(k=>r[k]===s[k]),none=(reason,more={})=>({reason,authority:false,index:0,...more}),cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
export function tentativeObservedCustodyInquiry(scope,o={}){
 const {at,tick,view,choices,sequence,freeHand,bodySafe,protectedRank,observations,earlier,previousTargets,reach}=o;
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||!finite(at)||!Number.isSafeInteger(tick)||!view||view.actor!==scope.actor||view.epoch!==scope.epoch||view.scene!==scope.scene||!point(view.position)||!Array.isArray(view.inventory)||!Array.isArray(view.objects)||!Array.isArray(choices)||choices.length<2||choices.length>R.maxOptions||!Array.isArray(observations)||!Array.isArray(earlier)||!Array.isArray(previousTargets)||!finite(reach)||reach<=0)return none('invalid-optional-menu');
 if(bodySafe!==true||protectedRank!==false||sequence===0||freeHand===0)return none('protected-care-or-rank');
 const b=choices[0],base=b?.action?.targetId,motor=b?.action?.type;
 function visible(id){
  const xs=view.objects.filter(x=>x.id===id&&x.scene===scope.scene),x=xs[0];
  return xs.length===1&&!view.inventory.includes(id)&&point(x.position)&&x.motion==='still'&&finite(x.count)&&x.count>0&&cue(x)&&Math.hypot(x.position.x-view.position.x,x.position.y-view.position.y)<=reach?x:null;
 }
 if(!str(base)||!str(motor)||!finite(b.score)||!visible(base))return none('base-not-current-positive-alternative');
 const possibilities=[];
 for(let i=1;i<choices.length;i++){
  const c=choices[i],target=c?.action?.targetId,x=visible(target);
  if(i===sequence||i===freeHand||!str(target)||target===base||c?.action?.type!==motor||!finite(c.score)||b.score-c.score<0||b.score-c.score>R.maximumScoreGap||!x||previousTargets.includes(target))continue;
  const prior=observations.filter(q=>same(scope,q.observation)&&q.observation.target===target&&Number.isSafeInteger(q.observation.end)&&q.observation.end<tick).sort((a,b)=>b.observation.end-a.observation.end)[0];
  if(!prior||tick-prior.observation.end>R.maximumAgeTicks||prior.observation.subject===scope.actor||prior.reason!=='own-learned-relative-custody'||prior.authority!==false||prior.uncertain!==true||prior.supported!==true||prior.delta!==-1||prior.observation.relation!=='body-scene'||!Array.isArray(prior.probabilities)||!finite(prior.probabilities[0])||prior.probabilities[0]<R.minimumProbability||prior.probabilities[0]<=prior.base?.probabilities?.[0]||prior.observation.cue!==cue(x)||prior.local?.distinct<3)continue;
  const own=earlier.filter(r=>same(scope,r)&&r.target!==target&&r.motor===motor&&r.cue===cue(x)&&r.delta===1&&r.ok===true&&finite(r.at)&&r.at<at&&finite(r.paid)&&r.paid>0);
  if(!own.length)continue;
  possibilities.push({index:i,base:structuredClone(b.action),choice:structuredClone(c.action),priorObservation:structuredClone(prior),ownPaidCustodyExamples:structuredClone(own),scoreGap:b.score-c.score});
 }
 return possibilities.length?none('eligible-observed-custody-inquiry',possibilities[0]):none('no-novel-positive-loose-supported-alternative');
}
