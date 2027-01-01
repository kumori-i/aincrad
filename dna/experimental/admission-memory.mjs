// Learn whether a motor can begin work, separately from its physical effect.
// Host attestation supplies exact owned admission receipts, not refusal codes.
export const ADMISSION_RULES=Object.freeze({recordLimit:128,minimumDeniedTargets:2});
const str=x=>typeof x==='string'&&x.length>0;
const keys=['actor','session','epoch','scene'],scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,same=(s,r)=>r&&keys.every(k=>r[k]===s[k]);
const group=(r,q)=>r.cue===q.cue&&r.motion===q.motion&&r.motor===q.motor;
export function createAdmissionMemory(scope,attest){
 if(!scopeOk(scope)||typeof attest!=='function')throw TypeError('Missing private admission scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let records=[],lastSequence=0,lastAt=-Infinity,evictions=0,closed=false;
 function receive(evidence){
  if(closed)return null;
  const r=attest(s.actor,evidence);
  if(!same(s,r)||!str(r.target)||!str(r.cue)||!str(r.motion)||!str(r.motor)||!['admitted','no-work-refused'].includes(r.effect)||!Number.isSafeInteger(r.sequence)||r.sequence<=lastSequence||!Number.isFinite(r.at)||r.at<lastAt||r.at<0)return null;
  const q={...s,target:r.target,cue:r.cue,motion:r.motion,motor:r.motor,sequence:r.sequence,at:r.at,effect:r.effect};
  lastSequence=q.sequence;lastAt=q.at;
  // A temporary refusal cannot erase an earlier observed possibility.
  // Keep the latest receipt of each kind for a distinct sensory context.
  records=records.filter(x=>!(x.target===q.target&&group(x,q)&&x.effect===q.effect));records.push(q);
  if(records.length>ADMISSION_RULES.recordLimit){records.shift();evictions++;}
  return structuredClone(q);
 }
 function predict(q){
  if(closed||!same(s,q)||!str(q.target)||!str(q.cue)||!str(q.motion)||!str(q.motor)||!Number.isFinite(q.at)||q.at<lastAt||!Number.isSafeInteger(q.sequence)||q.sequence<=lastSequence)return null;
  const evidence=records.filter(r=>r.target!==q.target&&group(r,q)&&r.at<q.at&&r.sequence<q.sequence),admitted=evidence.filter(r=>r.effect==='admitted'),denied=evidence.filter(r=>r.effect==='no-work-refused');
  return {admitted:admitted.length,denied:denied.length,evidence:structuredClone(evidence),defer:!admitted.length&&denied.length>=ADMISSION_RULES.minimumDeniedTargets};
 }
 return Object.freeze({receive,predict,inspect:()=>structuredClone(records),stats:()=>({records:records.length,evictions,lastSequence}),close(){closed=true;records=[];lastSequence=0;lastAt=-Infinity;}});
}
