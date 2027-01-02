// A personally verified completed consumption is an availability event for
// THAT identity, not a negative food reward or a permanent category rule.
// A later actual sight reopens belief. Absence alone is never evidence.
export const RESOURCE_AVAILABILITY_RULES=Object.freeze({limit:128});
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite,valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,r)=>r&&K.every(k=>s[k]===r[k]),no=(reason,extra={})=>({reason,authority:false,unavailable:false,...extra});
export function createOwnResourceAvailability(scope,attestFinish,attestSight){
 if(!valid(scope)||typeof attestFinish!=='function'||typeof attestSight!=='function')throw TypeError('invalid availability scope/ports');
 const s=structuredClone(scope),rows=new Map();let lastEvent=0,lastFinish=-Infinity,closed=false;
 function receive(e){if(closed)return no('closed');let r;try{r=attestFinish(s,e)}catch{return no('unattested')};
  if(!match(s,r)||r.kind!=='own-completed-consumption'||!str(r.target)||!str(r.ingestion)||!Number.isSafeInteger(r.event)||r.event<=lastEvent||!finite(r.at)||r.at<lastFinish||!finite(r.paid)||r.paid<=0||r.finished!==true||r.heldBefore!==true||r.heldAfter!==false)return no('unattested-or-stale-consumption');
  lastEvent=r.event;lastFinish=r.at;rows.delete(r.target);rows.set(r.target,{...structuredClone(r),laterSeen:null});if(rows.size>RESOURCE_AVAILABILITY_RULES.limit)rows.delete(rows.keys().next().value);
  return no('retained-own-completed-consumption',{target:r.target,event:r.event});
 }
 function observe(e){if(closed)return no('closed');let r;try{r=attestSight(s,e)}catch{return no('unattested')};const x=r&&rows.get(r.target);
  if(!match(s,r)||!x||r.kind!=='own-direct-sight'||!finite(r.at)||r.at<=x.at||x.laterSeen!==null&&r.at<=x.laterSeen)return no('no-newer-own-sight');
  x.laterSeen=r.at;return no('reopened-by-own-sight',{target:r.target,event:x.event,seenAt:r.at});
 }
 function read(q){if(closed||!match(s,q)||!str(q.target)||!finite(q.at)||typeof q.currentHeld!=='boolean')return no('invalid-current-query');const r=rows.get(q.target);if(!r||r.at>=q.at)return no('no-own-completed-consumption');if(q.currentHeld||r.laterSeen!==null&&r.laterSeen<=q.at)return no('newer-physical-evidence',{event:r.event,consumedAt:r.at,laterSeen:r.laterSeen});return {reason:'own-exact-resource-consumed',authority:false,unavailable:true,event:r.event,consumedAt:r.at,ingestion:r.ingestion,uncertain:true};}
 return Object.freeze({receive,observe,read,inspect:()=>structuredClone([...rows.values()]),close(){closed=true;rows.clear();}});
}
