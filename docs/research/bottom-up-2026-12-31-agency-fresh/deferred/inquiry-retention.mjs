// Bounded personally experienced unresolved questions, not guaranteed plans.
const str=x=>typeof x==='string'&&x.length>0;
const same=(s,r)=>r&&['actor','session','epoch','scene'].every(k=>s[k]===r[k]);
export const RETENTION_RULES=Object.freeze({limit:16,maxTicks:3600});
export function createInquiryRetention(scope,attestSignal,attestTrial){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||typeof attestSignal!=='function'||typeof attestTrial!=='function')throw TypeError('Missing trusted own inquiry ports');
 let entries=[],lastAt=-Infinity,lastId=-1,closed=false,stats={noticed:0,duplicate:0,tested:0,expired:0,consumed:0,evicted:0};
 const purge=t=>{const keep=entries.filter(e=>t-e.observedAt<=RETENTION_RULES.maxTicks);stats.expired+=entries.length-keep.length;entries=keep;};
 function notice(raw){
  if(closed)return false;const e=attestSignal(scope.actor,raw);
  if(!same(scope,e)||!Number.isSafeInteger(e.id)||!Number.isSafeInteger(e.observedAt)||e.observedAt<lastAt||e.provenance!=='own-observed-discrepancy')return false;
  if(e.id<=lastId||entries.some(x=>x.id===e.id)){stats.duplicate++;return false;}
  purge(e.observedAt);entries.push(structuredClone(e));lastAt=e.observedAt;lastId=e.id;stats.noticed++;
  if(entries.length>RETENTION_RULES.limit){entries.shift();stats.evicted++;}return true;
 }
 function tested(raw){
  if(closed)return false;const r=attestTrial(scope.actor,raw);
  if(!same(scope,r)||!Number.isSafeInteger(r.t)||r.t<lastAt||r.domain!=='locomotion'||r.paid!==true)return false;
  purge(r.t);const keep=entries.filter(e=>e.observedAt>=r.t);stats.tested+=entries.length-keep.length;entries=keep;lastAt=r.t;return true;
 }
 function pending(t){if(closed||!Number.isSafeInteger(t)||t<lastAt)return [];purge(t);lastAt=t;return structuredClone(entries.filter(e=>e.observedAt<t));}
 function consume(id,t){if(closed||!Number.isSafeInteger(t)||t<lastAt)return false;purge(t);const index=entries.findIndex(e=>e.id===id&&e.observedAt<t);if(index<0)return false;entries.splice(index,1);stats.consumed++;lastAt=t;return true;}
 return Object.freeze({notice,tested,pending,consume,stats:()=>({...stats,pending:entries.length}),close(){closed=true;entries=[];}});
}
