// Personal activity-context state forecast. Only attested own qualitative
// sensations and activity label enter learning; no energy stocks, species,
// peer state, rewards or chosen future action. Context may be rejected.
import {createOwnBodyForecast,OWN_BODY_FORECAST_RULES as B} from './own-body-forecast.mjs';
export const OWN_ACTIVITY_FORECAST_RULES=Object.freeze({cadence:B.cadence,horizon:B.horizon,limit:B.limit,priorMass:B.priorMass,minMatched:2,minNonoverlap:4,epsilon:1e-12});
const R=OWN_ACTIVITY_FORECAST_RULES,str=x=>typeof x==='string'&&x.length>0&&x.length<128,clone=structuredClone;
const score=(states,prob,actual)=>{const i=states.includes(actual)?states.indexOf(actual):states.indexOf(null);return prob.reduce((s,x,k)=>s+(x-Number(k===i))**2,0);};
export function createOwnActivityConditionedForecast(actor,session,epoch,dimensions,attest){
 if(typeof attest!=='function')throw TypeError('invalid attestation port');
 let permit=null,last=null,records=[],pending=[],closed=false;
 const core=createOwnBodyForecast(actor,session,epoch,dimensions,(a,x)=>a===actor&&x===permit?x:null);
 const clear=()=>{last=null;records=[];pending=[];};
 function observe(evidence){
  if(closed)return null;const q=attest(actor,evidence);
  if(!q||!str(q.body?.activity))return null;
  permit=q;let b;try{b=core.observe(q);}finally{permit=null;}if(!b)return null;
  if(q.lifecycle!=='AWAKE'){clear();return {reason:'inactive-reset',baseline:b,forecast:null,resolved:[]};}
  if(last!==null&&Math.abs(q.at-last-R.cadence)>1e-8)clear();
  const activity=q.body.activity,body=Object.fromEntries(dimensions.map(d=>[d,q.body[d]])),estimates={};
  for(const d of dimensions){
   const z=b.forecast.estimates[d],matched=records.filter(r=>r.ended<q.at&&r.before[d]===body[d]&&r.activity===activity),n=matched.length;
   const p=n<R.minMatched?[...z.learned]:z.states.map((label,i)=>(matched.filter(x=>x.after[d]===label||label===null&&!z.states.includes(x.after[d])).length+R.priorMass*z.learned[i])/(n+R.priorMass));
   // Forecasts contributing to the gate are prequential and nonoverlapping
   // within this starting state/activity. A later resolution at the very
   // current instant cannot inform this decision.
   let end=-Infinity;const comparisons=[];
   for(const r of matched){const e=r.estimates[d];if(e.matchedCount<R.minMatched||r.at<end)continue;end=r.ended;comparisons.push({at:r.at,ended:r.ended,baseline:score(e.states,e.baseline,r.after[d]),context:score(e.states,e.context,r.after[d])});}
   const total=comparisons.reduce((s,x)=>({baseline:s.baseline+x.baseline,context:s.context+x.context}),{baseline:0,context:0});
   const use=n>=R.minMatched&&comparisons.length>=R.minNonoverlap&&total.context+R.epsilon<total.baseline;
   estimates[d]={states:[...z.states],baseline:[...z.learned],context:p,selected:use?p:[...z.learned],choice:use?'context':'baseline',matchedCount:n,comparisonCount:comparisons.length,priorComparison:total,contextActivity:activity};
  }
  const due=pending.filter(p=>Math.abs(q.at-p.at-R.horizon)<1e-8);if(due.length!==b.resolved.length||due.length>1)throw Error('context/baseline horizon mismatch');
  const resolved=due.map(p=>({at:p.at,ended:q.at,activity:p.activity,before:p.body,after:body,estimates:p.estimates}));
  for(const r of resolved){records.push(clone(r));if(records.length>R.limit)records.shift();}
  pending=pending.filter(p=>q.at-p.at<R.horizon-1e-8);
  pending.push({at:q.at,activity,body:clone(body),estimates:clone(estimates)});last=q.at;
  return {reason:'observed',baseline:b,forecast:{at:q.at,activity,estimates:clone(estimates)},resolved:clone(resolved)};
 }
 return Object.freeze({observe,inspect:()=>clone(records),baselineInspect:()=>core.inspect(),stats:()=>({retained:records.length,pending:pending.length}),close(){closed=true;clear();core.close();}});
}
