// A learned positive release relation can suggest an existing optional
// native approach, not a route planner, shortcut, food goal or instruction.
export const OBSERVED_CUSTODY_APPROACH_RULES=Object.freeze({minimumProbability:.75,maximumAgeTicks:3600,maximumScoreGap:1.5,minimumProgress:20,maxOptions:64});
const R=OBSERVED_CUSTODY_APPROACH_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite,point=p=>finite(p?.x)&&finite(p?.y),same=(s,r)=>r&&K.every(k=>r[k]===s[k]),posSame=(p,q)=>point(p)&&point(q)&&p.x===q.x&&p.y===q.y,dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),no=(reason,more={})=>({reason,index:0,authority:false,...more}),cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
export function tentativeObservedCustodyApproach(scope,o={}){
 const {at,tick,view,choices,sequence,freeHand,bodySafe,protectedRank,observations,earlier,previousTargets,reach}=o;
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||!finite(at)||!Number.isSafeInteger(tick)||!view||view.actor!==scope.actor||view.scene!==scope.scene||view.epoch!==scope.epoch||!point(view.position)||!Array.isArray(view.objects)||!Array.isArray(view.inventory)||!Array.isArray(choices)||choices.length<2||choices.length>R.maxOptions||!Array.isArray(observations)||!Array.isArray(earlier)||!Array.isArray(previousTargets)||!finite(reach)||reach<=0)return no('invalid-native-route-menu');
 if(bodySafe!==true||protectedRank!==false||sequence===0||freeHand===0)return no('protected-care-or-rank');
 function route(c){const o=c?.origin,id=o?.objectId;if(c?.action?.type!=='move'||!point(c.action.target)||!str(id)||o.scene!==scope.scene||!point(o.position)||!finite(o.observedAt)||o.observedAt>at||view.inventory.includes(id)||!finite(c.score))return null;
  const xs=view.objects.filter(x=>x.id===id&&x.scene===scope.scene),x=xs[0];if(xs.length!==1||!point(x.position)||!posSame(o.position,x.position)||x.motion!=='still'||!finite(x.count)||x.count<=0||!cue(x))return null;
  const left=dist(view.position,x.position),end=dist(c.action.target,x.position),progress=left-end;
  return left>reach&&end<=reach&&progress>R.minimumProgress?{id,x,left,end,progress}:null;
 }
 const b=choices[0],base=route(b);if(!base)return no('base-not-positive-closing-route');
 for(let i=1;i<choices.length;i++){
  const c=choices[i],z=route(c);if(i===sequence||i===freeHand||!z||z.id===base.id||posSame(c.action.target,b.action.target)||b.score-c.score<0||b.score-c.score>R.maximumScoreGap||previousTargets.includes(z.id))continue;
  const prior=observations.filter(q=>same(scope,q.observation)&&q.observation.target===z.id&&Number.isSafeInteger(q.observation.end)&&q.observation.end<tick).sort((a,b)=>b.observation.end-a.observation.end)[0];
  if(!prior||tick-prior.observation.end>R.maximumAgeTicks||prior.observation.subject===scope.actor||prior.reason!=='own-learned-relative-custody'||prior.authority!==false||prior.uncertain!==true||prior.supported!==true||prior.delta!==-1||prior.observation.relation!=='body-scene'||!finite(prior.probabilities?.[0])||prior.probabilities[0]<R.minimumProbability||prior.probabilities[0]<=prior.base?.probabilities?.[0]||prior.observation.cue!==cue(z.x)||prior.local?.distinct<3)continue;
  const own=earlier.filter(r=>same(scope,r)&&r.target!==z.id&&str(r.motor)&&r.cue===cue(z.x)&&r.delta===1&&r.ok===true&&finite(r.at)&&r.at<at&&finite(r.paid)&&r.paid>0);
  if(!own.length)continue;
  return no('eligible-observed-custody-approach',{index:i,base:structuredClone(b),choice:structuredClone(c),source:z,priorObservation:structuredClone(prior),ownPaidCustodyExamples:structuredClone(own),scoreGap:b.score-c.score});
 }
 return no('no-novel-supported-observed-route');
}
