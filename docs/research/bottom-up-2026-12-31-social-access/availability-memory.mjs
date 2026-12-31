// Portable bounded individual memory for temporary physical availability.
// The host owns attestation of paid personal feedback and local sensing.
const text=x=>typeof x==='string'&&x.length>0,finite=Number.isFinite;
const keys=['actor','session','epoch','scene'];
export const ACCESS_MEMORY_RULES=Object.freeze({limit:64});
export function createAvailabilityMemory(scope,attest){
 if(!scope||!['actor','session','scene'].every(k=>text(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attest!=='function')throw new TypeError('Invalid individual availability scope');
 const s=Object.freeze({actor:scope.actor,session:scope.session,epoch:scope.epoch,scene:scope.scene});let records=[],last=-Infinity,also=-Infinity,closed=false;
 const own=r=>r&&keys.every(k=>r[k]===s[k]);
 function receive(evidence){
  if(closed)return null;const r=attest(s.actor,evidence);
  if(!own(r)||!text(r.target)||!text(r.peer)||r.peer===s.actor||!text(r.motor)||!Number.isSafeInteger(r.event)||r.event<=also||!Number.isSafeInteger(r.observedAt)||r.observedAt<last||!finite(r.at)||!finite(r.paid)||r.paid<=0)return null;
  const row={...s,event:r.event,observedAt:r.observedAt,at:r.at,target:r.target,motor:r.motor,peer:r.peer,paid:r.paid};
  last=r.observedAt;also=r.event;records.push(row);if(records.length>ACCESS_MEMORY_RULES.limit)records.shift();return structuredClone(row);
 }
 function prior(q){
  if(closed||!own(q)||!text(q.target)||!Number.isSafeInteger(q.t)||!finite(q.at))return [];
  return structuredClone(records.filter(r=>r.observedAt<q.t&&r.at<q.at&&r.target!==q.target));
 }
 return Object.freeze({receive,prior,inspect:()=>structuredClone(records),close(){closed=true;records=[];}});
}
