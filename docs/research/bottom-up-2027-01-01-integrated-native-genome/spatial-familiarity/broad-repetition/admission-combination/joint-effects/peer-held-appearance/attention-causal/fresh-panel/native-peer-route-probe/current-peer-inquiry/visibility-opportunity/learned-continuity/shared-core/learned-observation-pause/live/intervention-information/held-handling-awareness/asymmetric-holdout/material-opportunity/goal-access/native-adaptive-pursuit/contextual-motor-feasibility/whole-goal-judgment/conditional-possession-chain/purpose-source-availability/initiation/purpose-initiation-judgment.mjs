// A new purpose can use physical experience from other goals. A learned
// effect is not a guarantee that the current route will work. Current
// host-admitted choices only, no prescribed source, reward or authority.
import {purposeNeeds} from './learned-purpose-reassessment.mjs';
const K=['actor','session','epoch','scene'],match=(s,r)=>r&&K.every(k=>r[k]===s[k]),str=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),no=(reason,extra={})=>({reason,authority:false,index:0,...extra});
export const PURPOSE_INITIATION_RULES=Object.freeze({maximumMethods:25,maximumApproachCostRatio:1});
function support(scope,at,method,records,needs){
 const xs=records.filter(r=>match(scope,r)&&r.recognizedAt<at&&r.sourceTarget===method.source&&r.sourceCue===method.sourceCue&&r.firstMotor===method.firstMotor&&r.secondMotor===method.secondMotor);
 if(xs.some(x=>x.effect==='discomfort'||x.pain!=='none'))return [];
 return needs.flatMap(need=>{const rs=xs.filter(r=>r.effect==='sustained'&&r.pain==='none'&&r[need]==='easing'&&str(r.ingestionId)&&Number.isSafeInteger(r.recognitionEvent));const n=[...new Map(rs.map(r=>[r.ingestionId,r])).values()];return n.length?[{need,events:n.map(r=>r.recognitionEvent)}]:[];});
}
export function purposeInitiationProbe(scope,{at,body,base,forecast,bodyEvidence}={}){
 if(!scope||!finite(at)||!base||!Array.isArray(bodyEvidence)||!base.initialMotor||base.kind!=='approach')return no('no-current-approach');
 const needs=purposeNeeds(body);if(!needs.length)return no('preserve-body-priority');
 const baseSupport=support(scope,at,base,bodyEvidence,needs);if(!baseSupport.length)return no('base-purpose-not-authenticated');
 if(!forecast||forecast.authority!==false||!['local-blocked','context-blocked'].includes(forecast.reason)||!finite(forecast.estimate))return no('no-own-supported-initial-blockage',{baseSupport});
 const evidence=forecast.reason==='local-blocked'?forecast.local:forecast.exact;
 if(!evidence||!Array.isArray(evidence.observations)||evidence.n<2||evidence.success/evidence.n>.2+1e-9)return no('unverified-blockage-evidence',{baseSupport});
 return {reason:'eligible-purpose-initiation-projection',authority:false,index:0,baseSupport,needs:baseSupport.map(x=>x.need),physicalWitness:evidence.observations};
}
export function rankPurposeInitiation(scope,{at,body,methods,forecasts,bodyEvidence}={}){
 if(!Array.isArray(methods)||methods.length<1||methods.length>PURPOSE_INITIATION_RULES.maximumMethods||!Array.isArray(forecasts)||forecasts.length!==methods.length)return no('invalid-observed-methods');
 const base=methods[0],p=purposeInitiationProbe(scope,{at,body,base,forecast:forecasts[0],bodyEvidence});if(p.reason!=='eligible-purpose-initiation-projection')return p;
 const candidates=[],evaluations=[];
 for(let i=1;i<methods.length;i++){
  const m=methods[i],f=forecasts[i],bodySupport=support(scope,at,m,bodyEvidence,p.needs);let reason='eligible';
  if(m.source===base.source)reason='same-source';
  else if(!bodySupport.length)reason='no-matching-own-body-consequence';
  else if(m.kind==='approach'){
   if(eq(m.initialMotor.target,base.initialMotor.target)&&m.initialMotor.motor===base.initialMotor.motor)reason='same-initial-physical-prerequisite';
   else if(!f||f.authority!==false||!['local-reached','context-reached'].includes(f.reason)||!finite(f.estimate))reason='no-previous-supported-entry';
   else if(!finite(m.cost)||m.cost>base.cost*PURPOSE_INITIATION_RULES.maximumApproachCostRatio)reason='greater-approach-cost';
  }else if(m.kind!=='local'||m.cost!==0)reason='unknown-current-method';
  evaluations.push({index:i,reason,bodySupport});
  if(reason==='eligible')candidates.push({index:i,kind:m.kind,cost:m.cost,bodySupport});
 }
 candidates.sort((a,b)=>Number(b.kind==='local')-Number(a.kind==='local')||b.bodySupport.length-a.bodySupport.length||a.cost-b.cost||a.index-b.index);
 return candidates.length?{reason:'eligible-purpose-initiation',authority:false,index:candidates[0].index,probe:p,candidates,evaluations}:no('no-supported-different-initial-means',{probe:p,evaluations});
}
