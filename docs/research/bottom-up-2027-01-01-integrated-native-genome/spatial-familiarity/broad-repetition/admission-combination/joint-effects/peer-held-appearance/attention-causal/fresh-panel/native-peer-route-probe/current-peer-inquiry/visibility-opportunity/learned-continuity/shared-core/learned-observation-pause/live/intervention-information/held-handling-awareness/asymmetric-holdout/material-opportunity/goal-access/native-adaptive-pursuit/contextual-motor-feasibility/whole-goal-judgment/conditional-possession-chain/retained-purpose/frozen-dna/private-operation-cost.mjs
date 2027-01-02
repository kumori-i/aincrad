// Individual, prior-only estimate of the elapsed paid work to a terminal receipt for current native
// actions, not whether the action succeeds or how to do it. Paid receipt
// attestation is supplied by the world adapter; no task labels.
export const OPERATION_COST_RULES=Object.freeze({historyLimit:128,recent:3,minDistinctTargets:2,minResiduals:4,residualQuantile:.9});
const R=OPERATION_COST_RULES,K=['actor','session','epoch','scene'],match=(s,e)=>e&&K.every(k=>s[k]===e[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,no=(reason,extra={})=>({reason,authority:false,uncertain:true,...extra});
const median=xs=>{const a=xs.slice().sort((a,b)=>a-b),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2};
export function createPrivateOperationCost(scope,attest){
 if(!valid(scope)||typeof attest!=='function')throw TypeError('private operation cost scope');
 const s=structuredClone(scope),records=[],seen=new Set();let closed=false;
 function receive(raw){if(closed)return no('closed');let e;try{e=attest(s,raw);}catch{return no('unattested');}
  if(!match(s,e)||!str(e.event)||!str(e.motor)||!str(e.target)||!finite(e.startedAt)||!finite(e.endedAt)||e.endedAt<=e.startedAt||!finite(e.paid)||e.paid<=0||e.paid>e.endedAt-e.startedAt+1e-6||e.completed!==true)return no('unverified-complete-cost');
  if(seen.has(e.event)||records.length&&e.endedAt<records.at(-1).endedAt)return no('duplicate-or-stale');
  records.push(structuredClone(e));seen.add(e.event);if(records.length>R.historyLimit){const x=records.shift();seen.delete(x.event);}
  return no('retained-own-complete-cost');
 }
 function read(q){if(closed||!match(s,q)||!str(q.motor)||!str(q.target)||!finite(q.at))return no('invalid-query');
  const prior=records.filter(x=>x.endedAt<q.at&&x.motor===q.motor);
  if(prior.length<R.recent||new Set(prior.map(x=>x.target)).size<R.minDistinctTargets)return no('insufficient-own-cost-evidence');
  const recent=prior.slice(-R.recent),durations=recent.map(x=>x.paid);
  const estimate=median(durations),residuals=[];
  for(let i=R.recent;i<prior.length;i++){const earlier=prior.slice(0,i);if(new Set(earlier.map(x=>x.target)).size<R.minDistinctTargets)continue;const pred=median(earlier.slice(-R.recent).map(x=>x.paid));residuals.push(Math.abs(prior[i].paid-pred)/pred);}
  const sorted=residuals.slice().sort((a,b)=>a-b),radius=sorted.length>=R.minResiduals?sorted[Math.ceil(R.residualQuantile*sorted.length)-1]:null;
  return no('own-operation-cost-estimate',{recentSeconds:estimate,historicalSeconds:median(prior.map(x=>x.paid)),recentRange:[Math.min(...durations),Math.max(...durations)],empiricalResidualBand:radius===null?null:[Math.max(0,estimate*(1-radius)),estimate*(1+radius)],residualCount:sorted.length,recentEvents:recent.map(x=>x.event),historyCount:prior.length,lastGapSeconds:q.at-recent.at(-1).endedAt});
 }
 return Object.freeze({receive,read,inspect:()=>records.map(x=>structuredClone(x)),close(){closed=true;records.length=0;seen.clear();}});
}
