// Portable decision read: when a personally experienced approach has
// repeatedly failed, prefer an actually available held identity that has
// previously relieved the individual's current body need. The host owns
// attestation of current custody/permission, paid access contradiction
// and bodily feedback. Need names and motor vocabulary are opaque.
export const HELD_PURPOSE_RULES=Object.freeze({minimumAccessFailures:3,maximumOptions:64});
const R=HELD_PURPOSE_RULES,K=['actor','session','epoch','scene'],match=(s,x)=>x&&K.every(k=>s[k]===x[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite,unique=xs=>Array.isArray(xs)&&xs.every(str)&&new Set(xs).size===xs.length,no=(reason,extra={})=>({reason,authority:false,index:-1,...extra});
export function ownHeldPurposeRelief(s,{at,needAxes,access,protected:protectedState,options,records}={}){
 if(!s||!finite(at)||!unique(needAxes)||!needAxes.length||typeof protectedState!=='boolean'||!Array.isArray(options)||options.length>R.maximumOptions||!Array.isArray(records))return no('invalid-current-context');
 if(protectedState)return no('preserve-current-priority');
 if(!access||access.authority!==false||!Array.isArray(access.events)||new Set(access.events).size<R.minimumAccessFailures||!finite(access.paid)||access.paid<=0||!finite(access.closure)||access.closure>0)return no('no-authenticated-repeated-access-failure');
 const prior=records.filter(r=>match(s,r)&&str(r.target)&&str(r.motor)&&str(r.receipt)&&finite(r.observedAt)&&r.observedAt<at&&unique(r.reliefAxes)&&typeof r.adverse==='boolean'),candidates=[];
 for(const [i,o] of options.entries()){
  if(!o||!str(o.target)||!str(o.motor)||o.held!==true||o.currentAdmissible!==true)continue;
  const xs=prior.filter(r=>r.target===o.target&&r.motor===o.motor);if(xs.some(r=>r.adverse))continue;
  const support=xs.filter(r=>r.reliefAxes.some(n=>needAxes.includes(n))),n=new Set(support.map(r=>r.receipt)).size;if(n)candidates.push({index:i,count:n,needs:[...new Set(support.flatMap(r=>r.reliefAxes.filter(n=>needAxes.includes(n))))],receipts:[...new Set(support.map(r=>r.receipt))]});
 }
 candidates.sort((a,b)=>b.count-a.count||b.needs.length-a.needs.length||a.index-b.index);
 return candidates.length?{reason:'eligible-own-held-relief',authority:false,index:candidates[0].index,candidates}:no('no-current-held-relevant-own-effect');
}
