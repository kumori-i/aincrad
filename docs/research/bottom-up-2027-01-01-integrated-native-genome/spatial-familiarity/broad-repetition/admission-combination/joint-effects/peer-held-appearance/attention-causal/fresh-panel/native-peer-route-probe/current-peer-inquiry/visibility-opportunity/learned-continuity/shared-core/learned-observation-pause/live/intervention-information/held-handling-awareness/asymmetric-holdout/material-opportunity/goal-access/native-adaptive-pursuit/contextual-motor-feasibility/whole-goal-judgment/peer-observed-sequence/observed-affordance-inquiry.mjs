// Physical agency: a peer action on a visible held item is a tentative
// candidate for a distinct personally unfamiliar experiment. It is not a
// prediction of peer intent or reward. A host supplies the actual menu,
// item cues, own attempt history, and ordinary priority protections.
const K=['actor','session','epoch','scene'],same=(s,e)=>e&&K.every(k=>s[k]===e[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=256,finite=Number.isFinite;
export const OBSERVED_AFFORDANCE_RULES=Object.freeze({maxAgeSeconds:60,nearTie:1.5,maxOptions:64});
const R=OBSERVED_AFFORDANCE_RULES,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function observedAffordanceInquiry(scope,{at,bodySafe,protectedRank,knownBase,options,observations,ownAttempts}={}){
 if(!scope||!finite(at)||typeof bodySafe!=='boolean'||typeof protectedRank!=='boolean'||typeof knownBase!=='boolean'||!Array.isArray(options)||options.length<2||options.length>R.maxOptions||![observations,ownAttempts].every(Array.isArray))return no('invalid-context');
 if(!bodySafe||protectedRank)return no('native-priority');
 if(knownBase)return no('preserve-known-base');
 const valid=o=>o&&str(o.target)&&str(o.cue)&&str(o.motor)&&finite(o.score)&&typeof o.admissible==='boolean'&&typeof o.held==='boolean';
 const base=options[0];if(!valid(base)||!base.admissible)return no('invalid-native-base');
 const ws=observations.filter(e=>same(scope,e)&&e.peer!==scope.actor&&e.continuous===true&&e.recognition==='own-pattern-tentative'&&str(e.step)&&str(e.cue)&&str(e.target)&&finite(e.recognizedAt)&&e.recognizedAt<at&&at-e.recognizedAt<=R.maxAgeSeconds);
 if(!ws.length)return no('no-recent-observed-use');
 const own=ownAttempts.filter(e=>same(scope,e)&&finite(e.at)&&e.at<at);
 const candidates=[];
 for(let i=1;i<options.length;i++){const x=options[i];if(!valid(x)||!x.admissible||!x.held||!(base.score-x.score>0&&base.score-x.score<R.nearTie))continue;
  if(own.some(e=>e.motor===x.motor&&(e.target===x.target||e.cue===x.cue||e.cue===null)))continue;
  const witnesses=ws.filter(e=>e.target!==x.target&&e.cue===x.cue&&e.step===x.motor);if(!witnesses.length)continue;
  const unique=new Map();for(const e of witnesses)unique.set(e.target,e);
  candidates.push({index:i,target:x.target,motor:x.motor,cue:x.cue,gap:base.score-x.score,support:unique.size,events:[...unique.values()].map(e=>e.event)});
 }
 if(!candidates.length)return no('no-novel-admissible-held-use');
 candidates.sort((a,b)=>b.support-a.support||a.gap-b.gap||a.index-b.index);
 return no('eligible-tentative-observed-affordance',{...candidates[0],provenance:'observed-not-experienced'});
}
