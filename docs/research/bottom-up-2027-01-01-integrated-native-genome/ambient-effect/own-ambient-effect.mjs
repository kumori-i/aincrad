// Individually retained experience of actual paid stationary bodily change.
// This records conditional evidence, not a semantic label for an object,
// a hidden host temperature, a generic task reward, or choice authority.
export const AMBIENT_EFFECT_RULES=Object.freeze({limit:64,minimumDistinctFeatures:2,epsilon:1e-9});
const keys=['actor','session','epoch','scene'],scope=(a,b)=>a&&b&&keys.every(k=>a[k]===b[k]),str=x=>typeof x==='string'&&x.length>0,vec=x=>Array.isArray(x)&&x.length===3&&x.every(str),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pt=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),time=x=>Number.isFinite(x)&&x>=0,no=reason=>({reason,authority:false});
export function createOwnAmbientEffectMemory(scopeKey,{nearRadius=40,stationaryTolerance=3}={},attest){
 if(!scopeKey||!['actor','session','scene'].every(k=>str(scopeKey[k]))||!Number.isSafeInteger(scopeKey.epoch)||scopeKey.epoch<0||!Number.isFinite(nearRadius)||nearRadius<=0||!time(stationaryTolerance)||typeof attest!=='function')throw TypeError('own ambient effect scope/config');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scopeKey[k]])));let rows=[],lastEvent=0,lastEnd=-1,closed=false;
 function receive(raw){
  if(closed)return null;const r=attest(s.actor,raw);
  if(!scope(s,r)||!str(r.cueId)||!vec(r.appearance)||!vec(r.ambient)||!vec(r.afterAmbient)||!same(r.ambient,r.afterAmbient)||!['cold','hot'].includes(r.mode)||!str(r.bodyBefore)||!str(r.bodyAfter)||
     !Number.isSafeInteger(r.event)||r.event<=lastEvent||!time(r.startedAt)||!time(r.endedAt)||r.startedAt<lastEnd||r.endedAt<=r.startedAt||!time(r.observedAt)||r.observedAt<r.endedAt||r.observedAt-r.endedAt>.35||
     r.action!=='wait'||r.code!=='WAITED'||!time(r.paid)||r.paid<=0||r.paid>r.endedAt-r.startedAt+1e-7||!time(r.startingStrain)||!time(r.endingStrain)||!pt(r.position)||!pt(r.afterPosition)||!pt(r.cuePoint)||dist(r.position,r.afterPosition)>stationaryTolerance||dist(r.position,r.cuePoint)>nearRadius||dist(r.afterPosition,r.cuePoint)>nearRadius)return null;
  const z={...s,cueId:r.cueId,appearance:[...r.appearance],ambient:[...r.ambient],mode:r.mode,bodyBefore:r.bodyBefore,bodyAfter:r.bodyAfter,event:r.event,startedAt:r.startedAt,endedAt:r.endedAt,observedAt:r.observedAt,paid:r.paid,startingStrain:r.startingStrain,endingStrain:r.endingStrain,easing:r.startingStrain-r.endingStrain};
  rows.push(z);if(rows.length>AMBIENT_EFFECT_RULES.limit)rows.shift();lastEvent=r.event;lastEnd=r.endedAt;return structuredClone(z);
 }
 function recall(q){
  if(closed||!scope(s,q)||!time(q.at)||!str(q.cueId)||!vec(q.appearance)||!vec(q.ambient)||!['cold','hot'].includes(q.mode)||!str(q.bodyBefore)||!time(q.seconds)||q.seconds<=0)return no('scope-or-invalid');
  const compatible=rows.filter(r=>r.observedAt<q.at&&same(r.appearance,q.appearance)&&same(r.ambient,q.ambient)&&r.mode===q.mode&&r.bodyBefore===q.bodyBefore);
  const exact=compatible.filter(r=>r.cueId===q.cueId),distinct=new Set(compatible.filter(r=>r.cueId!==q.cueId).map(r=>r.cueId)),pool=exact.length?exact:compatible;
  if(!exact.length&&distinct.size<AMBIENT_EFFECT_RULES.minimumDistinctFeatures)return no('insufficient-distinct-features');
  const direction=x=>x>AMBIENT_EFFECT_RULES.epsilon?'easing':x<-AMBIENT_EFFECT_RULES.epsilon?'worsening':'unchanged',directions=new Set(pool.map(r=>direction(r.easing)));
  if(directions.size!==1)return no('contradictory-own-effects');
  const total=pool.reduce((s,r)=>s+r.paid,0),rate=pool.reduce((s,r)=>s+r.easing,0)/total;
  return {reason:'forecast',authority:false,level:exact.length?'exact-feature':'observed-feature-generalization',direction:direction(rate),rate,expectedEasing:rate*q.seconds,support:pool.length,distinctFeatures:new Set(pool.map(r=>r.cueId)).size,events:pool.map(r=>r.event)};
 }
 return Object.freeze({receive,recall,inspect:()=>structuredClone(rows),close(){closed=true;rows=[];}});
}
