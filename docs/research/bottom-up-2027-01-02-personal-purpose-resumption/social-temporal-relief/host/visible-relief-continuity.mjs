// A source hypothesis is an invitation to investigate, not causal certainty.
// Require attested uninterrupted sampled visibility over its own learned
// possible cause window; a missing peer sample stays unknown.
const K=['actor','session','epoch','scene'],same=(s,x)=>x&&K.every(k=>s[k]===x[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite,no=(reason,extra={})=>({reason,authority:false,guaranteed:false,...extra});
export function visibleReliefWindow(q,result){
 if(!finite(q?.at)||!finite(q?.sensorUncertainty)||q.sensorUncertainty<0||!result?.candidate?.witnesses?.length)return null;
 const ranges=result.candidate.witnesses.flatMap(x=>x.axes??[]).map(x=>x.forecast).filter(f=>f?.supported&&finite(f.earliest)&&finite(f.latest)&&f.earliest>=0&&f.latest>=f.earliest);
 if(!ranges.length)return null;
 const low=Math.max(0,Math.min(...ranges.map(f=>f.earliest-q.sensorUncertainty))),high=Math.max(...ranges.map(f=>f.latest+q.sensorUncertainty));
 return {from:q.at-high,to:q.at-low};
}
export function qualifyVisibleReliefContinuity(scope,q,result,visibility,attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||!same(scope,q)||!str(q.peer)||q.peer===scope.actor||result?.reason!=='tentative-cue-delayed-visible-source'||result.authority!==false||result.guaranteed!==false||typeof attest!=='function')return no('unresolved-source-hypothesis');
 const window=visibleReliefWindow(q,result);if(!window||window.from<0||window.to>q.at||window.from>window.to)return no('invalid-visible-window');
 let r;try{r=attest(scope,visibility);}catch{return no('unverified-observer-coverage');}
 if(!same(scope,r)||r.peer!==q.peer||r.from!==window.from||r.to!==window.to||r.at!==q.at||!Number.isSafeInteger(r.expected)||r.expected<=0||!Number.isSafeInteger(r.visible)||r.visible<0||r.visible>r.expected)return no('unverified-observer-coverage');
 if(r.visible!==r.expected||r.complete!==true)return no('interrupted-sampled-peer-visibility',{window,expected:r.expected,visible:r.visible});
 return no('tentative-continuous-visible-source',{candidate:structuredClone(result.candidate),window,expected:r.expected,visible:r.visible});
}
