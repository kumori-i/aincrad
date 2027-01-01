// Domain-neutral inherited appraisal from explicitly observed own effects.
// An item may serve one need and not another. Missing evidence is not a
// negative. No supplied object values, task labels or reward.
export const OWN_NEED_MISMATCH_RULES=Object.freeze({minDistinct:2,limit:64});
const R=OWN_NEED_MISMATCH_RULES,keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,time=x=>Number.isFinite(x)&&x>=0;
export function deriveOwnNeedMismatch(scope,q,records){
 const no=reason=>({reason,authority:false,held:[]});
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||!same(scope,q)||!time(q.at)||!Array.isArray(records)||
 !Array.isArray(q.needs)||!q.needs.length||!q.needs.every(str)||new Set(q.needs).size!==q.needs.length||
 !Array.isArray(q.protect)||!q.protect.every(str)||!q.needs.every(n=>q.protect.includes(n))||
 !Array.isArray(q.held)||q.held.length<2||q.held.some(x=>!str(x.id)||!str(x.cue))||new Set(q.held.map(x=>x.id)).size!==q.held.length)return no('invalid');
 const prior=records.filter(r=>same(scope,r)&&str(r.target)&&str(r.cue)&&Number.isSafeInteger(r.event)&&r.event>0&&time(r.at)&&r.at<q.at&&r.effects&&typeof r.effects==='object').slice(-R.limit),out=[];
 for(const item of q.held){
  const own=prior.filter(r=>r.cue===item.cue);
  if(own.some(r=>r.adverse===true||q.protect.some(n=>r.effects[n]==='easing')))return no('protected-benefit-or-adverse');
  const support={};for(const n of q.needs){const matched=own.filter(r=>r.effects[n]==='unchanged'&&r.adverse===false);
   if(new Set(matched.map(r=>r.target)).size<R.minDistinct)return no('insufficient-explicit-own-mismatch');
   support[n]=matched.map(r=>({target:r.target,event:r.event,at:r.at,observed:r.effects[n]}));}
  out.push({id:item.id,cue:item.cue,support,redundant:q.held.filter(x=>x.cue===item.cue).length>=2});
 }
 return {reason:'tentative-current-need-mismatch',authority:false,held:out,needs:[...q.needs],protect:[...q.protect]};
}
