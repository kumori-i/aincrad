// Seeing a peer-related material response may make one of the individual's
// own available experiments interesting. The observer never inherits the
// other motor, bodily effect, recipe, or reward. Existing own physical
// competence and a currently offered own action are required.
export const OBSERVED_NOVEL_OUTPUT_RULES=Object.freeze({nearTie:1.5,maxOptions:64});
const R=OBSERVED_NOVEL_OUTPUT_RULES,K=['actor','session','epoch','scene'],match=(s,x)=>x&&K.every(k=>s[k]===x[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,f=Number.isFinite,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
export function observedNovelOutputInquiry(s,{at,options,ownAppearance,peerAppearance,sourceStates,alreadyTried,ownOutputs,observations,bodySafe,protectedRank,knownBase}={}){
 if(!s||!f(at)||!Array.isArray(options)||options.length<2||options.length>R.maxOptions||![ownAppearance,peerAppearance,sourceStates,alreadyTried].every(x=>Array.isArray(x)&&x.length===options.length)||!Array.isArray(ownOutputs)||!Array.isArray(observations)||typeof bodySafe!=='boolean'||typeof protectedRank!=='boolean'||typeof knownBase!=='boolean')return no('invalid-current-menu');
 if(!bodySafe||protectedRank)return no('native-priority');if(knownBase)return no('preserve-known-base');
 const b=options[0];if(!b?.admissible||!str(b.target)||!f(b.score))return no('invalid-base');
 const own=ownOutputs.filter(x=>match(s,x)&&f(x.endedAt)&&x.endedAt<at),candidates=[];
 for(let i=1;i<options.length;i++){
  const o=options[i],p=peerAppearance[i],st=sourceStates[i],a=ownAppearance[i];if(!o?.admissible||o.target===b.target||alreadyTried[i]||!str(o.target)||!str(o.cue)||!str(o.motor)||!str(o.detail)||!f(o.score)||!(b.score>o.score&&b.score-o.score<R.nearTie)||a?.top||a?.reason==='conflicting-own-output-appearance'||!p?.socialIncrement||p.authority!==false||p.provenance!=='observed-not-experienced'||!str(p.top)||p.options?.length!==1)continue;
  if(!st?.supported||st.authority!==false||!['loose','held'].includes(st.conditionalState)||!Number.isSafeInteger(st.positiveDistinct)||st.positiveDistinct<2)continue;
  if(own.some(x=>x.outputCue===p.top))continue;
  const ids=p.options[0].events,prior=observations.filter(w=>match(s,w)&&f(w.at)&&w.at<at&&ids.includes(w.event)&&w.outputCue===p.top&&w.continuous===true&&w.provenance==='visible-cochange-not-own-experience');
  if(!prior.length||prior.some(w=>w.output===b.target))continue;
  candidates.push({index:i,target:o.target,motor:o.motor,outputCue:p.top,sourceEvents:st.positiveEvents,observedEvents:prior.map(w=>w.event),gap:b.score-o.score});
 }
 candidates.sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return candidates.length?no('eligible-observed-novel-source-inquiry',candidates[0]):no('no-supported-novel-observed-output');
}
