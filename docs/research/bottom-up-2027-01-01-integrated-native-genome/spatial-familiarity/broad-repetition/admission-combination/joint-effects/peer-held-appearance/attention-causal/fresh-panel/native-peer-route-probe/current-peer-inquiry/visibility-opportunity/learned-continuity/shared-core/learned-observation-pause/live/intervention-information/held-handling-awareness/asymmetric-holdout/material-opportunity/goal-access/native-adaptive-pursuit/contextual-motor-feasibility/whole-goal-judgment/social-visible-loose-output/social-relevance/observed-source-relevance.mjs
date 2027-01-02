// Combine a tentative observed source-output relation with an individual's
// own earlier bodily experience of that output appearance. Candidate
// primitive must be familiar through own physical work and actually offered.
// No peer body labels, inherited object value, or goal-specific reward.
export const OBSERVED_SOURCE_RELEVANCE_RULES=Object.freeze({nearTie:1.5,maxOptions:64});
const R=OBSERVED_SOURCE_RELEVANCE_RULES,K=['actor','session','epoch','scene'],match=(s,x)=>x&&K.every(k=>s[k]===x[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite;
const no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function observedSourceRelevance(scope,{at,bodySafe,protectedRank,knownBase,needs,options,ownForecasts,observedForecasts,bodyEvidence,alreadyTried}={}){
 if(!scope||!finite(at)||typeof bodySafe!=='boolean'||typeof protectedRank!=='boolean'||typeof knownBase!=='boolean'||!Array.isArray(needs)||!needs.every(str)||!Array.isArray(options)||options.length<2||options.length>R.maxOptions||![ownForecasts,observedForecasts,alreadyTried].every(x=>Array.isArray(x)&&x.length===options.length)||!Array.isArray(bodyEvidence))return no('invalid-current-menu');
 if(!bodySafe||protectedRank)return no('native-priority');if(knownBase)return no('preserve-known-base');if(!needs.length)return no('no-current-personal-need');
 const valid=o=>o&&str(o.target)&&str(o.cue)&&str(o.motor)&&finite(o.score)&&typeof o.admissible==='boolean';
 const base=options[0];if(!valid(base)||!base.admissible)return no('invalid-native-base');
 const candidates=[];
 for(let i=1;i<options.length;i++){const x=options[i],own=ownForecasts[i],peer=observedForecasts[i],gap=base.score-x?.score;
  if(!valid(x)||!x.admissible||alreadyTried[i]||x.target===base.target||!(gap>0&&gap<R.nearTie)||own?.authority!==false||own.unseenVisibleDetail!==true||!own.basic?.count||peer?.authority!==false||peer.reason!=='tentative-observed-source-output'||!str(peer.top))continue;
  const earlier=bodyEvidence.filter(r=>match(scope,r)&&r.cue===peer.top&&finite(r.at)&&r.at<at&&r.target!==x.target);
  if(earlier.some(r=>r.adverse===true))continue;
  const relevant=earlier.filter(r=>r.adverse===false&&Array.isArray(r.eases)&&r.eases.some(n=>needs.includes(n)));
  if(!relevant.length)continue;const unique=new Map();for(const r of relevant)unique.set(r.target,r);
  candidates.push({index:i,target:x.target,motor:x.motor,outputCue:peer.top,gap,support:unique.size,bodyEvents:[...unique.values()].map(r=>r.event),needs:[...new Set(relevant.flatMap(r=>r.eases.filter(x=>needs.includes(x))))]});
 }
 candidates.sort((a,b)=>b.support-a.support||a.gap-b.gap||a.index-b.index);
 return candidates.length?no('eligible-tentative-social-relevance',candidates[0]):no('no-novel-observed-need-relevant-source');
}
