// Optional comparative estimator attached to precisely the same verified
// private action-memory acquisition path. No new decision authority.
import {createOwnInterventionInformationMemory} from './own-intervention-information.mjs';
import {estimateEmpiricalOwnIntervention,EMPIRICAL_INFORMATION_RULES as R} from './empirical-own-intervention-prior.mjs';
const no=reason=>({reason,authority:false}),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),K=['actor','session','epoch','scene'];
export function createEmpiricalInterventionMemory(scope,horizonTicks,attest){
 if(typeof attest!=='function')throw new TypeError('missing trusted own intervention attestation');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope?.[k]]))),history=[];let permit=null,closed=false;
 const base=createOwnInterventionInformationMemory(s,horizonTicks,(_,x)=>permit===x?permit:null);
 function receive(r){
  if(closed)return no('closed');
  const verified=attest(s,r);if(!verified||!same(verified,r))return no('unattested-own-intervention');
  permit=verified;try{const z=base.receive(verified);if(z.reason==='retained-own-completed-intervention'){history.push(structuredClone(verified));if(history.length>R.historyLimit)history.shift();}return z;}finally{permit=null;}
 }
 function predict(q){if(closed)return {original:no('closed'),empirical:no('closed'),authority:false};return {original:base.predict(q),empirical:estimateEmpiricalOwnIntervention(s,horizonTicks,q,history,(_,x)=>x===history?history:null),authority:false};}
 return Object.freeze({receive,predict,inspect:()=>({retainedHistory:history.length,base:base.inspect(),authority:false}),close(){closed=true;history.length=0;base.close();}});
}
