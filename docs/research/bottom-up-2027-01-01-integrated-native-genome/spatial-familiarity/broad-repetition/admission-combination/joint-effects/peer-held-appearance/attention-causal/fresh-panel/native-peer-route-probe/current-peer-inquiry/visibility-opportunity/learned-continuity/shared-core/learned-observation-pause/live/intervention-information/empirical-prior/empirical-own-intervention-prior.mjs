// Pooled private history prior, never a reward, action rank, or causal claim.
const K=['actor','session','epoch','scene'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),no=reason=>({reason,authority:false});
export const EMPIRICAL_INFORMATION_RULES=Object.freeze({historyLimit:64,priorMass:3});
const R=EMPIRICAL_INFORMATION_RULES,cnt=x=>({count:x.length,event:x.filter(y=>y.eventOccurred).length}),mean=x=>(x.event+1)/(x.count+2),shr=(x,p)=>(x.event+R.priorMass*p)/(x.count+R.priorMass);
const ctx=x=>x&&str(x.coarse)&&str(x.fine),fine=(a,b)=>a.coarse===b.coarse&&a.fine===b.fine;
export function estimateEmpiricalOwnIntervention(scope,horizon,q,history,attest){
 if(!valid(scope)||!stamp(horizon)||horizon===0||!match(scope,q)||!stamp(q.t)||!str(q.source)||!str(q.action)||q.observed!==true||!ctx(q.context)||typeof attest!=='function'||!Array.isArray(history)||history.length>R.historyLimit)return no('invalid-private-comparable-history');
 const p=attest(scope,history);if(!p||!same(p,history))return no('unattested-private-history');
 let last=-1;const ids=new Set();for(const x of p){
   if(!match(scope,x)||x.authority!==false||x.provenance!=='own-completed-information-intervention'||!str(x.id)||!str(x.action)||!str(x.source)||!stamp(x.decisionTick)||x.windowEndTick!==x.decisionTick+horizon||!stamp(x.completionTick)||x.completionTick<x.windowEndTick||x.recognizedTick!==x.completionTick||x.recognizedTick<=last||x.decisionTick<last||x.recognizedTick>=q.t||x.admitted!==true||x.completed!==true||x.completeWindow!==true||x.observedAtStart!==true||typeof x.eventOccurred!=='boolean'||!Number.isFinite(x.elapsedActionSeconds)||x.elapsedActionSeconds<=0||!ctx(x.context)||ids.has(x.id))return no('unverified-overlap-stale-or-foreign-history');
   ids.add(x.id);last=x.recognizedTick;
 }
 const own=p.filter(x=>x.action===q.action),other=p.filter(x=>x.action!==q.action),pooled=cnt(p);
 if(!own.length)return no('no-comparable-prior-own-action');
 const a=cnt(own),o=cnt(other),c=cnt(own.filter(x=>x.context.coarse===q.context.coarse)),co=cnt(own.filter(x=>x.context.coarse!==q.context.coarse)),f=cnt(own.filter(x=>fine(x.context,q.context))),fo=cnt(own.filter(x=>x.context.coarse===q.context.coarse&&!fine(x.context,q.context)));
 const g=o.count?shr(a,mean(o)):mean(a),parentC=co.count?(o.count?shr(co,mean(o)):mean(co)):o.count?mean(o):.5,cp=c.count?shr(c,parentC):g,parentF=fo.count?shr(fo,parentC):parentC,fp=f.count?shr(f,parentF):cp;
 return {reason:'empirical-own-comparable-estimate',authority:false,uncertain:true,pooled:{p:mean(pooled),count:pooled.count},other:{p:mean(o),count:o.count},general:{p:g,count:a.count},coarse:{p:cp,count:c.count},specific:{p:fp,count:f.count},context:{...q.context}};
}
