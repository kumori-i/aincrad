import {createFunctionalAppraisal} from './functional-appraisal.mjs';
// Live adapter over actual own selected/admitted/completed requests and
// the same observer's witnessed sensory windows. The observer exposure
// is frozen at each horizon, and only a later exact own completion
// admits the record. Neither prediction nor receipt changes behavior.
import {createOwnInterventionInformationMemory} from './own-intervention-information.mjs';
const Hs=[120,300],K=['actor','epoch','scene'],same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),scopeMatch=(s,x)=>x&&K.every(k=>s[k]===x[k]),key=x=>JSON.stringify(x),no=reason=>({reason,authority:false});
export function createNativeInterventionInformationPort(scope){
 const s=Object.freeze({...scope}),slots=new Map(),stats={queries:0,actualChoices:0,ignoredMenus:0,rejected:0},records=[],predictions=[],exclusions=[];
 for(const h of Hs){let allowed=null;const model=createOwnInterventionInformationMemory(s,h,(_,x)=>x===allowed?x:null);slots.set(h,{h,model,receive(r){allowed=r;try{return model.receive(r);}finally{allowed=null;}}});}
 let candidate=null,pending=null,closed=false;
 const surpriseEvents=[],surpriseQueries=[];let appraisalPermit=null;const appraisal=createFunctionalAppraisal(s,(_,x)=>x===appraisalPermit?x:null);
 function query(q,learned){
  if(closed||!same(q.scope,s)||q.t!==learned?.t||q.actor!==s.actor||!q.peer?.id||!learned?.context){stats.rejected++;return no('unqualified-query');}
  if(candidate)throw Error('previous native intervention query unresolved');
  stats.queries++;candidate={t:q.t,at:q.at,actor:q.actor,source:q.peer.id,position:structuredClone(q.position),context:structuredClone(learned.context),passive:structuredClone(learned.prediction)};
  return no('observed-query');
 }
 function decision(d,actualMatch){
  const c=candidate;candidate=null;if(!c)return;
  if(d.t!==c.t||d.actor!==s.actor||!actualMatch||d.need!=='understanding'){stats.ignoredMenus++;return;}
  if(pending)throw Error('prior actual intervention unresolved at next choice');
  stats.actualChoices++;surpriseQueries.push({t:c.t,at:c.at,value:appraisal.inspect(c.t/60)});
  const windows=new Map();
  for(const [h,slot] of slots){const q={...s,t:c.t,observed:true,source:c.source,context:c.context,action:d.action.type},p=slot.model.predict(q),w=slot.model.predict({...q,action:'wait'});predictions.push({t:c.t,action:d.action.type,source:c.source,horizon:h,context:c.context,prediction:p,wait:w,passive:c.passive});windows.set(h,{frames:[],witnesses:[]});}
  pending={...c,action:structuredClone(d.action),windows,request:null,dispatch:null,completion:null,censored:false};
 }
 function capture(t,row){
  const p=pending;if(!p)return;
  if(row.kind==='request'&&t===p.t){if(p.request)throw Error('multiple own request receipts at intervention');if(row.token.actor!==s.actor||row.token.session!==s.session||row.token.epoch!==s.epoch||row.start.scene!==s.scene||row.start.at!==p.at||!same(row.start.position,p.position)){stats.rejected++;return;}p.request=structuredClone(row);return;}
  if(!p.request||!same(row.token,p.request.token))return;
  if(row.kind==='dispatch-return'){p.dispatch=structuredClone(row);return;}
  if(row.kind==='completion'){p.completion={t,row:structuredClone(row)};return;}
  if(row.kind==='censored'){p.censored=true;}
 }
 function frame(f,witnesses=[]){
  const p=pending;if(!p||f.t<=p.t)return;
  if(!scopeMatch(s,f)||!Array.isArray(witnesses)){stats.rejected++;return;}
  for(const [h,win] of p.windows){if(f.t>p.t+h)continue;win.frames.push({t:f.t,awake:f.awake===true});for(const w of witnesses)if(w.source===p.source&&w.begin>=p.t&&w.end<=p.t+h)win.witnesses.push(structuredClone(w));}
 }
 function reject(p,reason){for(const h of Hs)exclusions.push({t:p.t,action:p.action.type,horizon:h,reason});pending=null;}
 function flush(t){
  const p=pending;if(!p)return;
  if(!p.request||!p.dispatch){if(t>=p.t)reject(p,'ambiguous-request');return;}
  if(!p.dispatch.admitted||p.dispatch.threw){reject(p,'not-admitted');return;}
  if(!same(p.dispatch.normalizedRequest,p.action))throw Error('intervention dispatch mismatch');
  if(p.censored){reject(p,'no-completed-receipt');return;}
  if(!p.completion)return;
  const {row:end,t:ended}=p.completion;if(!same(end.request,p.action)||end.link!=='exact-active-or-synchronous-request'||end.end.scene!==s.scene||end.end.epoch!==s.epoch||!(p.request.recordSequence<p.dispatch.recordSequence&&p.dispatch.recordSequence<end.recordSequence))throw Error('intervention completion provenance mismatch');
  for(const [h,slot] of slots){
   const win=p.windows.get(h);
   if(ended<p.t+h||!Number.isFinite(end.result.durationSeconds)||end.result.durationSeconds<=0){exclusions.push({t:p.t,action:p.action.type,horizon:h,reason:'short-paid-exposure'});continue;}
   const complete=win.frames.length===h/15&&win.frames[0].t-p.t<=15&&win.frames.every((f,i)=>f.awake&&(!i||f.t-win.frames[i-1].t===15));
   if(!complete){exclusions.push({t:p.t,action:p.action.type,horizon:h,reason:'incomplete-own-observation'});continue;}
   const r={...s,id:key(p.request.token),action:p.action.type,source:p.source,completionCode:end.result.code,decisionTick:p.t,windowEndTick:p.t+h,completionTick:ended,recognizedTick:ended,admitted:true,completed:true,observedAtStart:true,completeWindow:true,eventOccurred:win.witnesses.length>0,context:p.context,elapsedActionSeconds:end.result.durationSeconds,authority:false,provenance:'own-completed-information-intervention'};
   const accepted=slot.receive(r);if(accepted.reason!=='retained-own-completed-intervention')throw Error('attested intervention rejected: '+accepted.reason);records.push({horizon:h,record:r});
   // Primary comparative model is separate. For this secondary 2s
   // functional signal use an earlier supported actual same-action
   // forecast; never double-count the 5s overlapping exposure.
   if(h===120){const p0=predictions.find(x=>x.horizon===h&&x.t===r.decisionTick&&x.action===r.action)?.prediction;
    if(p0?.reason==='own-intervention-information-estimate'&&p0.general.count>=2){
     const chosen=p0.coarse.count>=2?p0.coarse:p0.general,probability=r.eventOccurred?chosen.p:1-chosen.p,ev={...s,channel:'predictionSurprise',identity:'own-information-window:'+r.id,at:r.recognizedTick/60,strength:1-probability};
     appraisalPermit=ev;const a=appraisal.receive(ev);appraisalPermit=null;if(!a)throw Error('own information surprise rejected');surpriseEvents.push({decisionTick:r.decisionTick,recognizedTick:r.recognizedTick,action:r.action,earlierCount:chosen.count,predictedWitness:chosen.p,witnessed:r.eventOccurred,appraisal:a,authority:false});
    }
   }
  }
  pending=null;
 }
 function finish(){if(!closed){if(candidate){stats.ignoredMenus++;candidate=null;}if(pending)reject(pending,'no-completed-receipt');closed=true;}return {scope:s,stats:structuredClone(stats),records:structuredClone(records),predictions:structuredClone(predictions),exclusions:structuredClone(exclusions),memories:[...slots.values()].map(x=>({horizon:x.h,memory:x.model.inspect()})),informationSurprise:{horizon:120,events:structuredClone(surpriseEvents),queries:structuredClone(surpriseQueries),stats:appraisal.stats()}};}
 return Object.freeze({query,decision,capture,frame,flush,finish});
}
