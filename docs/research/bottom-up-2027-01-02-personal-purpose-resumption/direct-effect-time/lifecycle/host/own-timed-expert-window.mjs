// Private developmental "learn which expectation to trust" evidence binding.
// A forecast is made from current sensed context BEFORE physical work. Only
// a matching admitted paid receipt may open a nonoverlapping observation
// window. Complete independently attested sensory coverage (including
// observed absence) matures the earlier forecasts; incomplete is unknown.
// The inherited logic has no task reward, motor choice or world semantics.
import {createOwnSensoryExpertJudgment,SENSORY_EXPERT_RULES} from './own-sensory-expert-judgment.mjs';
const K=['actor','session','epoch','scene'];
const str=x=>typeof x==='string'&&x.length>0&&x.length<=512;
const tick=x=>Number.isSafeInteger(x)&&x>=0;
const valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&tick(s.epoch);
const scoped=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const no=reason=>({reason,authority:false});
export const TIMED_EXPERT_WINDOW_RULES=Object.freeze({openForecastLimit:1,activeWindowLimit:1,maxExperts:SENSORY_EXPERT_RULES.maxExperts});
export function createOwnTimedExpertWindow(scope,horizonTicks,names,ports){
 if(!valid(scope)||!tick(horizonTicks)||horizonTicks===0||!Array.isArray(names)||names.length<2||names.length>SENSORY_EXPERT_RULES.maxExperts||!names.every(str)||new Set(names).size!==names.length||!ports||['forecast','paid','coverage'].some(k=>typeof ports[k]!=='function'))throw new TypeError('invalid private timed evidence ports');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]])));
 const order=[...names],proofs={forecast:ports.forecast,paid:ports.paid,coverage:ports.coverage};
 let authorized=null,quote=null,active=null,lastClock=-1,lastQuery=-1,closed=false;
 const model=createOwnSensoryExpertJudgment(s,horizonTicks,order,(_,x)=>authorized===x?x:null);
 const attest=(kind,r,context)=>{
  try{const supplied=structuredClone(r),checked=proofs[kind](s,supplied,context===null?null:structuredClone(context));return !!checked&&same(checked,r);}catch{return false;}
 };
 const invoke=(method,r)=>{authorized=r;try{return model[method](r);}finally{authorized=null;}};
 // One current observed query, no outcomes yet. A second query retires the
 // unconsumed quote; an existing paid window remains independent.
 function forecast(q){
  if(closed||!scoped(s,q)||q.authority!==false||q.observed!==true||!tick(q.t)||q.t<=lastQuery||q.t<lastClock||!str(q.source))return no('invalid-or-stale-forecast');
  if(!attest('forecast',q,null))return no('unattested-forecast');
  const saved=structuredClone(q),z=invoke('choose',saved);
  if(!z.selected)return z;
  quote=saved;lastQuery=saved.t;lastClock=Math.max(lastClock,saved.t);
  return structuredClone(z);
 }
 // The actual receipt is a different fact than an opportunity/forecast.
 // Overlapping windows from repeated work never create calibration samples.
 function paid(r){
  if(closed||!quote||!scoped(s,r)||r.authority!==false||r.source!==quote.source||!str(r.receipt)||r.forecastTick!==quote.t||!tick(r.startTick)||r.startTick<quote.t||r.startTick<lastClock||!Number.isFinite(r.paid)||r.paid<=0||r.admitted!==true||!tick(r.startTick+horizonTicks))return no('invalid-or-unmatched-paid-receipt');
  if(!attest('paid',r,quote))return no('unattested-paid-receipt');
  const saved=quote;quote=null;lastClock=r.startTick;
  if(active)return no('overlapping-or-unresolved-window');
  active={forecast:saved,paid:structuredClone(r),endTick:r.startTick+horizonTicks};
  return {reason:'opened-paid-observation-window',authority:false,endTick:active.endTick};
 }
 // A host must attest continuity of the individual's actual sensory
 // coverage through the full fixed horizon; loss of coverage is unknown,
 // never a negative example. Late delivery may not rewrite old choices.
 function resolve(r){
  if(closed||!active||!scoped(s,r)||r.authority!==false||r.source!==active.paid.source||r.receipt!==active.paid.receipt||r.startTick!==active.paid.startTick||r.recognizedTick!==active.endTick||!tick(r.deliveredAt)||r.deliveredAt<active.endTick||r.deliveredAt<lastClock||typeof r.complete!=='boolean'||(r.complete?typeof r.eventOccurred!=='boolean':r.eventOccurred!==null))return no('invalid-or-early-observation-window');
  if(!attest('coverage',r,active))return no('unattested-observation-window');
  lastClock=r.deliveredAt;const sample=active;active=null;
  if(!r.complete)return no('incomplete-window-unscored');
  const record={...s,source:sample.paid.receipt,startTick:sample.paid.startTick,recognizedTick:sample.endTick,forecasts:structuredClone(sample.forecast.forecasts),eventOccurred:r.eventOccurred,complete:true,observedAtStart:true,provenance:'own-completed-sensory-expert-calibration',authority:false};
  return invoke('receive',record);
 }
 return Object.freeze({forecast,paid,resolve,inspect:()=>({quote:structuredClone(quote),active:structuredClone(active),history:model.inspect(),closed}),close(){if(closed)return;closed=true;quote=null;active=null;authorized=null;model.close();}});
}
