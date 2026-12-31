import {createFunctionalAppraisal} from './functional-appraisal.mjs';
import {attest,outcomes} from './native-prediction-port.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=t=>JSON.stringify(t);
export function createNativeAppraisalPort(scope){
 if(!scope||typeof scope.actor!=='string'||typeof scope.session!=='string'||!Number.isSafeInteger(scope.epoch))throw TypeError('Missing native appraisal scope');
 const scopes=new Map(),pending=new Map(),queue=[];let closed=false;
 const stats={forecasts:0,unknown:0,body:0,accepted:0,duplicates:0,scopeRejected:0,pendingPeak:0};
 const own=r=>r?.actor===scope.actor&&r.session===scope.session&&r.epoch===scope.epoch&&typeof r.scene==='string';
 const sc=r=>({actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene});
 function forecast(f,token){
  if(closed||!own(f?.query)||token?.actor!==scope.actor||token.session!==scope.session||token.epoch!==scope.epoch||f.query.sequence!==token.sequence||!Array.isArray(f.prediction?.hierarchical?.probabilities)){stats.scopeRejected++;return false;}
  const k=key(token);if(pending.has(k)||pending.size>=16)return false;
  pending.set(k,structuredClone(f));stats.forecasts++;stats.pendingPeak=Math.max(stats.pendingPeak,pending.size);return true;
 }
 function contact(c){
  const token=c?.completion?.token;if(closed||token?.actor!==scope.actor||token.session!==scope.session||token.epoch!==scope.epoch){stats.scopeRejected++;return false;}
  const k=key(token),f=pending.get(k);if(!f)return false;pending.delete(k);
  const r=attest(scope.actor,c);if(!own(r)){stats.unknown++;return false;}
  if(r.startedAt!==f.query.at||r.target!==f.query.target||r.at<=f.query.at||r.event<=0){stats.scopeRejected++;return false;}
  const i=outcomes.indexOf(r.effect),p=f.prediction.hierarchical.probabilities[i];
  if(i<0||!Number.isFinite(p)||p<=0||p>1){stats.unknown++;return false;}
  queue.push({...sc(r),at:r.at,channel:'predictionSurprise',identity:'contact:'+r.event,strength:1-p,proof:{event:r.event,predictionAt:f.query.at,effect:r.effect,probability:p}});return true;
 }
 function censored(token){if(token?.actor!==scope.actor||token.session!==scope.session||token.epoch!==scope.epoch)return false;const k=key(token);if(pending.delete(k)){stats.unknown++;return true;}return false;}
 function body(r){
  // This adapter receives only records emitted by the existing trusted live
  // body collector, never an arbitrary payload from another agent.
  if(closed||!own(r)||!Number.isSafeInteger(r.recognitionEvent)||!Number.isSafeInteger(r.secondEvent)||typeof r.ingestionId!=='string'||!(r.recognitionEvent>r.secondEvent&&r.recognizedAt>r.sampledAt)){stats.scopeRejected++;return false;}
  stats.body++;const identity='ingestion:'+r.ingestionId,proof={ingestion:r.ingestionId,recognitionEvent:r.recognitionEvent,effect:r.effect,pain:r.pain};
  if(['hunger','thirst','energy'].some(k=>r[k]==='easing'))queue.push({...sc(r),at:r.recognizedAt,channel:'bodilyRelief',identity,strength:1,proof});
  if(r.effect==='discomfort'||['aching','hurting'].includes(r.pain))queue.push({...sc(r),at:r.recognizedAt,channel:'bodilyConcern',identity,strength:1,proof});return true;
 }
 function flush(){
  if(closed)return [];
  queue.sort((a,b)=>a.at-b.at||a.channel.localeCompare(b.channel)||a.identity.localeCompare(b.identity));const out=[];
  for(const r of queue.splice(0)){
   if(!own(r)){stats.scopeRejected++;continue;}
   const k=r.scene;if(!scopes.has(k)){let permit=null;const model=createFunctionalAppraisal(sc(r),(actor,x)=>actor===scope.actor&&permit===x?x:null);scopes.set(k,{model,apply(x){permit=x;try{return model.receive(x)}finally{permit=null}}});}
   const m=scopes.get(k),z=m.apply(r);if(!z){stats.duplicates++;continue;}stats.accepted++;
   out.push({actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,event:r.identity,at:r.at,channel:r.channel,proof:structuredClone(r.proof),after:z.after});
  }
  return out;
 }
 return Object.freeze({forecast,contact,censored,body,flush,stats:()=>({...stats,pending:pending.size,scenes:scopes.size}),close(){if(closed)return;closed=true;for(const m of scopes.values())m.model.close();scopes.clear();pending.clear();queue.length=0;}});
}
