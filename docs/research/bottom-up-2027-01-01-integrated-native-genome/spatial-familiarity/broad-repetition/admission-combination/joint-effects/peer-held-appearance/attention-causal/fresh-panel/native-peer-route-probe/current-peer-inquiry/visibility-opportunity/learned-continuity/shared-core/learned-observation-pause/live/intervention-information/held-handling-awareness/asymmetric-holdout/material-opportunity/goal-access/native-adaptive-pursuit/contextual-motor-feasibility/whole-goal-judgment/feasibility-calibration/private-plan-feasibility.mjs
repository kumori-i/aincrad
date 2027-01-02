// Private empirical calibration of whether a conditionally predicted
// plan actually completes. A separately observed paid noncompletion
// is never treated as full completion cost or hidden world knowledge.
export const PLAN_FEASIBILITY_RULES=Object.freeze({exactMinimum:4,regimeMinimum:6,historyLimit:128,lowFraction:.5,highFraction:.9});
const R=PLAN_FEASIBILITY_RULES,finite=Number.isFinite,str=x=>typeof x==='string'&&x.length>0&&x.length<=256,keys=['actor','session','epoch','scene'],match=(s,e)=>e&&keys.every(k=>s[k]===e[k]),valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0;
const no=(reason,extra={})=>({reason,authority:false,uncertain:true,probability:null,...extra});
const regime=e=>JSON.stringify([e.estimatedPaidSeconds<=e.horizon?0:1,e.weakestFraction<R.lowFraction?0:e.weakestFraction<R.highFraction?1:2]);
function predictionValid(e){return e&&str(e.context)&&finite(e.estimatedPaidSeconds)&&e.estimatedPaidSeconds>0&&finite(e.horizon)&&e.horizon>0&&finite(e.weakestFraction)&&e.weakestFraction>=-1&&e.weakestFraction<=1;}
export function createPrivatePlanFeasibility(scope,attest){
 if(!valid(scope)||typeof attest!=='function')throw TypeError('private plan feasibility scope');
 const s=structuredClone(scope),records=[],seen=new Set();let closed=false;
 function receive(raw){if(closed)return no('closed');let e;try{e=attest(s,raw);}catch{return no('unattested');}
  if(!match(s,e)||!predictionValid(e)||!str(e.event)||!finite(e.predictedAt)||!finite(e.completedAt)||e.completedAt<=e.predictedAt||!finite(e.paid)||e.paid<=0||e.paid>e.completedAt-e.predictedAt+1e-6||!['completed','paid-noncompletion','neutral-interruption'].includes(e.outcome))return no('unverified-prediction-outcome');
  if(seen.has(e.event)||records.length&&e.completedAt<records.at(-1).completedAt)return no('duplicate-or-stale');
  seen.add(e.event);records.push(structuredClone(e));if(records.length>R.historyLimit){const x=records.shift();seen.delete(x.event);}return no('retained-own-plan-outcome');
 }
 function read(q){if(closed||!match(s,q)||!predictionValid(q)||!finite(q.at))return no('invalid-query');
  const prior=records.filter(e=>e.completedAt<q.at&&e.outcome!=='neutral-interruption'&&e.horizon===q.horizon&&regime(e)===regime(q));
  const specific=prior.filter(e=>e.context===q.context),xs=specific.length>=R.exactMinimum?specific:prior.length>=R.regimeMinimum?prior:null;
  if(!xs)return no('insufficient-comparable-plan-outcomes',{count:prior.length,specific:specific.length});
  const n=xs.length,completed=xs.filter(e=>e.outcome==='completed').length;
  return no('tentative-own-plan-feasibility',{probability:(completed+1)/(n+2),count:n,completed,level:xs===specific?'context':'regime',events:xs.map(e=>e.event)});
 }
 return Object.freeze({receive,read,inspect:()=>records.map(e=>structuredClone(e)),close(){closed=true;records.length=0;seen.clear();}});
}
