// Convert an observed physical output relation into a candidate information
// inquiry of a currently visible existing output. Does not teach the action
// that produced it, assert food value, or require recreating the result.
export const OBSERVED_OUTPUT_INQUIRY_RULES=Object.freeze({maxAgeSeconds:60,nearTie:1.5,maxOptions:64});
const R=OBSERVED_OUTPUT_INQUIRY_RULES,K=['actor','session','epoch','scene'],match=(s,e)=>e&&K.every(k=>s[k]===e[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function observedOutputInquiry(scope,{at,bodySafe,protectedRank,knownBase,options,observations,ownAttempts}={}){
 if(!scope||!finite(at)||typeof bodySafe!=='boolean'||typeof protectedRank!=='boolean'||typeof knownBase!=='boolean'||!Array.isArray(options)||options.length<2||options.length>R.maxOptions||![observations,ownAttempts].every(Array.isArray))return no('invalid-current-menu');
 if(!bodySafe||protectedRank)return no('native-priority');if(knownBase)return no('preserve-known-base');
 const valid=x=>x&&str(x.target)&&str(x.cue)&&finite(x.score)&&typeof x.admissible==='boolean'&&typeof x.informationAction==='boolean';
 const b=options[0];if(!valid(b)||!b.admissible)return no('invalid-native-base');
 const prior=observations.filter(o=>match(scope,o)&&o.peer!==scope.actor&&o.continuous===true&&o.provenance==='visible-cochange-not-own-experience'&&str(o.output)&&str(o.outputCue)&&finite(o.at)&&o.at<at&&at-o.at<=R.maxAgeSeconds);
 if(!prior.length)return no('no-recent-visible-output-relation');
 const own=ownAttempts.filter(x=>match(scope,x)&&finite(x.at)&&x.at<at);
 if(prior.some(w=>w.output===b.target))return no('ordinary-already-investigates-output');
 const candidates=[];
 for(let i=1;i<options.length;i++){const o=options[i],gap=b.score-o?.score;if(!valid(o)||!o.admissible||!o.informationAction||o.target===b.target||!(gap>0&&gap<R.nearTie))continue;
  if(own.some(x=>x.target===o.target||x.cue===o.cue))continue;
  const w=prior.findLast(x=>x.output===o.target&&x.outputCue===o.cue);if(w)candidates.push({index:i,target:o.target,cue:o.cue,gap,witness:w.event,observedSource:w.source});
 }
 candidates.sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return candidates.length?no('eligible-observed-output-inquiry',candidates[0]):no('no-novel-native-output-inquiry');
}
