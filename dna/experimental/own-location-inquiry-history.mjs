// A bounded per-individual history of personally selected spatial inquiry
// attempts, not proof of movement, visit or benefit. Host attests the exact
// ordinary native selection. Until a future independently tested retry
// mechanism, do not re-offer the same retained location within this scope.
export const LOCATION_INQUIRY_RULES=Object.freeze({limit:128});
const K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),match=(s,x)=>x&&K.every(k=>s[k]===x[k]),valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const no=reason=>({reason,authority:false});
export function createOwnLocationInquiryHistory(scope,attestOwnSelection){
 if(!valid(scope)||typeof attestOwnSelection!=='function')throw new TypeError('invalid own location inquiry scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),records=new Map(),counts={};let last=-1,closed=false,saturated=false;
 const inc=k=>counts[k]=(counts[k]??0)+1;
 function available(q){
  if(closed||!match(s,q)||!str(q.id)||!point(q.position)||!Number.isSafeInteger(q.t)||q.t<0||q.t<=last||!Number.isFinite(q.at)||q.at<0)return no('scope-or-clock');
  if(saturated||records.size>=LOCATION_INQUIRY_RULES.limit)return no('retained-limit');
  if(records.has(q.id))return no(same(records.get(q.id).position,q.position)?'personally-selected-earlier':'ambiguous-location-identity');
  return {reason:'not-selected-in-retained-history',authority:false};
 }
 function receive(e){
  if(closed)return no('closed');
  const a=attestOwnSelection(s,e);
  if(!match(s,a)||a?.provenance!=='own-native-selected-spatial-inquiry'||!str(a.id)||!point(a.position)||!Number.isSafeInteger(a.t)||!Number.isFinite(a.at)||a.action?.type!=='move'||!point(a.action.target)||!same(a.action,a.actual)||Math.hypot(a.action.target.x-a.position.x,a.action.target.y-a.position.y)>40)return no('unattested-selection');
  const v=available(a);if(v.reason!=='not-selected-in-retained-history'){inc(v.reason);if(v.reason==='retained-limit')saturated=true;return v;}
  const r={...s,id:a.id,position:{...a.position},t:a.t,at:a.at,action:{type:'move',target:{...a.action.target}},provenance:'own-native-selected-spatial-inquiry',outcome:'unestablished',authority:false};
  last=a.t;records.set(a.id,r);inc('own-selection');return {reason:'own-selection',authority:false,record:structuredClone(r)};
 }
 return Object.freeze({available,receive,inspect:()=>structuredClone([...records.values()]),stats:()=>({...counts,retained:records.size,saturated,authority:false}),close(){closed=true;records.clear();}});
}
