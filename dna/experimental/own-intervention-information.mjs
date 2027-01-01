// A private association between an ACTUALLY executed own action, its
// complete comparable sensory exposure and a witnessed change. Reuse the
// shared observed-window mechanism, but keep action-specific memories
// separate from passive forecasts and withhold learning until the actual
// paid completion has been observed. This predicts information availability,
// not causal action benefit, reward, intention or a decision.
import {createOwnObservedWindowPredictor} from './own-observed-window-predictor.mjs';
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>=0,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&stamp(s.epoch),match=(s,x)=>valid(s)&&x&&K.every(k=>s[k]===x[k]),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),no=reason=>({reason,authority:false});
export const INTERVENTION_INFORMATION_RULES=Object.freeze({actionLimit:32,historyLimit:64});
const R=INTERVENTION_INFORMATION_RULES,ctx=x=>x&&str(x.coarse)&&str(x.fine)?{coarse:x.coarse,fine:x.fine}:null;
export function createOwnInterventionInformationMemory(scope,horizonTicks,attest){
 if(!valid(scope)||!stamp(horizonTicks)||!horizonTicks||typeof attest!=='function')throw new TypeError('invalid private intervention scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),actions=new Map(),history=[];let lastRecognized=-1,lastCompletion=-1,closed=false,saturated=false;
 function receive(r){
  if(closed)return no('closed');const x=attest(s,r);
  if(!x||!same(x,r)||!match(s,x)||x.authority!==false||x.provenance!=='own-completed-information-intervention'||!str(x.id)||!str(x.action)||!str(x.source)||!str(x.completionCode)||!stamp(x.decisionTick)||!stamp(x.windowEndTick)||!stamp(x.completionTick)||!stamp(x.recognizedTick)||x.windowEndTick!==x.decisionTick+horizonTicks||x.completionTick<x.windowEndTick||x.recognizedTick!==x.completionTick||x.recognizedTick<=lastRecognized||x.admitted!==true||x.completed!==true||x.observedAtStart!==true||x.completeWindow!==true||typeof x.eventOccurred!=='boolean'||!Number.isFinite(x.elapsedActionSeconds)||x.elapsedActionSeconds<=0)return no('unverified-or-incomparable-intervention');
  if(x.decisionTick<lastCompletion||history.some(z=>z.id===x.id))return no('overlapping-or-reused-intervention');
  const context=ctx(x.context);if(!context)return no('invalid-own-context');
  if(!actions.has(x.action)&&actions.size>=R.actionLimit){saturated=true;return no('action-capacity');}
  let slot=actions.get(x.action);
  if(!slot){let permit=null;const core=createOwnObservedWindowPredictor(s,horizonTicks,(_,v)=>v===permit?v:null);slot={core,record(v){permit=v;try{return core.receive(v);}finally{permit=null;}},complete:0,witnessed:0,elapsedSeconds:0};actions.set(x.action,slot);}
  // Generic core's coordinate is the fixed sensory-window end. It is not
  // exposed as knowledge time: only the wrapper receives after actual
  // completion and every query enforces actual lastRecognized below.
  const observation={...s,source:x.source,startTick:x.decisionTick,recognizedTick:x.windowEndTick,observedAtStart:true,complete:true,eventOccurred:x.eventOccurred,context,provenance:'own-observed-window',authority:false};
  const accepted=slot.record(observation);if(accepted.reason!=='retained-own-observed-window')return no('core-'+accepted.reason);
  lastRecognized=x.recognizedTick;lastCompletion=x.completionTick;slot.complete++;if(x.eventOccurred)slot.witnessed++;slot.elapsedSeconds+=x.elapsedActionSeconds;
  const record={id:x.id,action:x.action,source:x.source,context,decisionTick:x.decisionTick,windowEndTick:x.windowEndTick,completionTick:x.completionTick,recognizedTick:x.recognizedTick,eventOccurred:x.eventOccurred,completionCode:x.completionCode,elapsedActionSeconds:x.elapsedActionSeconds};history.push(record);if(history.length>R.historyLimit)history.shift();
  return {reason:'retained-own-completed-intervention',authority:false,record:structuredClone(record),actionSupport:slot.complete};
 }
 function predict(q){
  if(closed||!match(s,q)||!str(q.action)||!str(q.source)||!stamp(q.t)||q.t<=lastRecognized||q.observed!==true)return no('scope-stale-or-unobserved');
  const context=ctx(q.context);if(!context)return no('invalid-own-context');
  const slot=actions.get(q.action);if(!slot)return {reason:'no-prior-comparable-own-action',authority:false,uncertain:true,action:q.action,general:null,coarse:null,specific:null,meanElapsedActionSeconds:null};
  const p=slot.core.predict({...s,source:q.source,t:q.t,observed:true,context});if(p.reason!=='own-observed-window-estimate')return no(p.reason);
  return {reason:'own-intervention-information-estimate',authority:false,uncertain:true,action:q.action,context,general:p.general,coarse:p.coarse,specific:p.specific,meanElapsedActionSeconds:slot.elapsedSeconds/slot.complete,actionSupport:slot.complete,historySaturated:saturated||p.historySaturated};
 }
 return Object.freeze({receive,predict,inspect:()=>structuredClone({scope:s,horizonTicks,lastRecognized,actions:[...actions].map(([k,x])=>({action:k,complete:x.complete,witnessed:x.witnessed,elapsedSeconds:x.elapsedSeconds,core:x.core.inspect()})),history,saturated}),close(){closed=true;for(const x of actions.values())x.core.close();actions.clear();history.length=0;}});
}
