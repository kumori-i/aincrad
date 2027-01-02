// Learn calibration of one's own earlier predictions from completed personal
// physical receipts. Failed or interrupted plans do not have known full cost.
// This module has no motor names, tasks, rewards or action authority.
export const CALIBRATION_RULES=Object.freeze({exactMinimum:4,contextMinimum:6,globalMinimum:8,historyLimit:128,shrinkage:4,minimumScale:.5,maximumScale:2});
const R=CALIBRATION_RULES,finite=Number.isFinite,str=x=>typeof x==='string'&&x.length>0&&x.length<=160,keys=['actor','session','epoch','scene'],matched=(a,b)=>b&&keys.every(k=>a[k]===b[k]);
const valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const no=(reason,extra={})=>({reason,authority:false,uncertain:true,estimatedPaidSeconds:null,arrivalProbability:null,...extra});
function median(v){const a=[...v].sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2;}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const feature=(e,k)=>k===0?e.context===undefined?null:e.context:k===1?e.family:null;
export function createPrivateCostCalibration(scope,attest){
 if(!valid(scope)||typeof attest!=='function')throw TypeError('private forecast calibration scope');
 const s=structuredClone(scope),records=[],seen=new Set();let closed=false;
 function receive(raw){
  if(closed)return no('closed');let e;try{e=attest(s,raw);}catch{return no('unattested');}
  if(!matched(s,e)||!str(e.event)||!str(e.family)||!str(e.context)||!finite(e.predictedAt)||!finite(e.completedAt)||e.completedAt<=e.predictedAt||!finite(e.predicted)||e.predicted<=0||!finite(e.paid)||e.paid<=0||e.paid>e.completedAt-e.predictedAt+1e-6||!finite(e.horizon)||e.horizon<=0||!['arrived','horizon-censored','interrupted'].includes(e.outcome)||e.outcome==='horizon-censored'&&e.paid<e.horizon-0.05)return no('invalid-attested-forecast-outcome');
  if(seen.has(e.event))return no('duplicate-event');
  if(records.length&&e.completedAt<records.at(-1).completedAt)return no('nonchronological-completion');
  seen.add(e.event);records.push(structuredClone(e));
  if(records.length>R.historyLimit){ const gone=records.shift();seen.delete(gone.event);}
  return no('retained-own-forecast-outcome');
 }
 function read(q){
  if(closed||!matched(s,q)||!str(q.family)||!str(q.context)||!finite(q.at)||!finite(q.predicted)||q.predicted<=0||!finite(q.horizon)||q.horizon<=0)return no('invalid-query');
  const prior=records.filter(e=>e.completedAt<q.at);
  const select=(xs)=>{
   for(const [k,min] of [[0,R.exactMinimum],[1,R.contextMinimum],[2,R.globalMinimum]]){
    const group=xs.filter(e=>k===2||feature(e,k)===feature(q,k));
    if(group.length>=min)return {group,k};
   }return null;
  };
  const cost=select(prior.filter(e=>e.outcome==='arrived'));
  // Compare outcomes with similar forecast regime, horizon and sensed context.
  // Only paid horizon-censored and actual arrivals are classified. Neutral
  // interruptions do not teach that a goal is impossible.
  const risk=select(prior.filter(e=>e.outcome!=='interrupted'&&e.horizon===q.horizon&&(e.predicted<=e.horizon)===(q.predicted<=q.horizon)));
  const base={reason:cost||risk?'own-calibrated-uncertain-forecast':'insufficient-prior-outcomes',authority:false,uncertain:true,estimatedPaidSeconds:null,arrivalProbability:null};
  if(cost){const ratios=cost.group.map(e=>Math.log(e.paid/e.predicted));const m=median(ratios),n=cost.group.length,scale=clamp(Math.exp(m*n/(n+R.shrinkage)),R.minimumScale,R.maximumScale);base.estimatedPaidSeconds=q.predicted*scale;base.scale=scale;base.costEvidence={count:n,level:cost.k,events:cost.group.map(e=>e.event),medianLogRatio:m};}
  if(risk){const n=risk.group.length,success=risk.group.filter(e=>e.outcome==='arrived'&&e.paid<=q.horizon+1e-9).length;base.arrivalProbability=(success+1)/(n+2);base.riskEvidence={count:n,level:risk.k,success,events:risk.group.map(e=>e.event)};}
  return base;
 }
 return Object.freeze({receive,read,inspect:()=>records.map(e=>structuredClone(e)),close(){closed=true;records.length=0;seen.clear();}});
}
