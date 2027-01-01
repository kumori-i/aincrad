// Predict the next personally visible distance/range relation of an
// unfamiliar moving object from previous distinct visible experiences.
// No hidden velocities, actor target labels, object meaning, new action,
// task reward or claim of physical reachability. Missing vision is censored.
export const VISUAL_RANGE_RULES=Object.freeze({frameStep:15,anchorStride:60,horizonTicks:60,stillObserverTolerance:.5,trendTolerance:2,near:80,local:160,limit:256,minDistinct:3,priorAlpha:1});
const R=VISUAL_RANGE_RULES,keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,scopeOk=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,x)=>x&&keys.every(k=>x[k]===s[k]),point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),cue=o=>o?.appearance&&['shape','color','texture'].every(k=>str(o.appearance[k]))?JSON.stringify(['shape','color','texture'].map(k=>o.appearance[k])):null;
const range=d=>d<=R.near?'near':d<=R.local?'local':'far',trend=(a,b)=>b-a>R.trendTolerance?'receding':b-a< -R.trendTolerance?'closing':'stable';
const ranges=['near','local','far'],trends=['closing','stable','receding'];
const categorical=(rows,key,labels)=>{const v=Object.fromEntries(labels.map(k=>[k,R.priorAlpha]));for(const r of rows)v[r[key]]++;const denom=rows.length+labels.length*R.priorAlpha;return Object.fromEntries(labels.map(k=>[k,v[k]/denom]));};
const distribution=(key,labels)=>Object.fromEntries(labels.map(k=>[k,k===key ? .8 : .1]));
const distinct=rows=>new Set(rows.map(r=>r.target)).size;
const latestDistinct=rows=>[...new Map(rows.map(r=>[r.target,r])).values()];
const directMotion=o=>o.motion==='moving'||o.motion==='still with slow breathing';
const valid=(s,o)=>str(o?.id)&&o.scene===s.scene&&point(o.position)&&str(o.motion)&&Number.isFinite(o.count)&&o.count>=0&&cue(o);
const no=reason=>({reason,authority:false});
export function createVisualRangeMemory(scope){
 if(!scopeOk(scope))throw new TypeError('invalid private range-memory scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));
 let previous=null,lastTick=-1,pending=new Map(),records=[],closed=false;const counts={};const note=k=>counts[k]=(counts[k]??0)+1;
 function reset(reason,t){const es=[...pending.values()].map(p=>({reason,authority:false,t,target:p.target,anchor:p.t}));for(const p of pending.values())note('censored:'+reason);pending.clear();previous=null;return es;}
 function observe(f){
  if(closed||!match(s,f)||!Number.isSafeInteger(f.t)||f.t<0||!Number.isFinite(f.at)||f.at<0)return [no('scope-or-clock')];
  if(f.t<=lastTick)return [no('nonmonotone')];lastTick=f.t;
  if(!f.awake||!point(f.position)||!Array.isArray(f.objects)||!f.objects.every(o=>valid(s,o))||new Set(f.objects.map(o=>o.id)).size!==f.objects.length){const es=reset('unknown-or-malformed',f.t);return es.length?es:[no('unknown-or-malformed')];}
  const events=[],prior=previous,continuous=prior&&f.t-prior.t===R.frameStep&&f.at>prior.at;
  if(!continuous)events.push(...reset('frame-gap',f.t));
  const byId=new Map(f.objects.map(o=>[o.id,o]));
  for(const [id,p]of pending){
   const o=byId.get(id);
   if(!o||cue(o)!==p.cue||dist(f.position,p.observer)>R.stillObserverTolerance){pending.delete(id);note('censored:object-or-observer-changed');events.push({reason:'object-or-observer-changed',authority:false,target:id,t:f.t,anchor:p.t});continue;}
   if(f.t-p.t===R.horizonTicks){const endDist=dist(f.position,o.position),record={...p,endTick:f.t,endAt:f.at,endDistance:endDist,outcomeRange:range(endDist),outcomeTrend:trend(p.distance,endDist),authority:false};records.push(record);if(records.length>R.limit)records.shift();pending.delete(id);note('resolved');events.push({reason:'resolved',authority:false,record:structuredClone(record)});}
  }
  if(continuous&&f.t%R.anchorStride===0&&dist(f.position,prior.position)<=R.stillObserverTolerance){
   const before=new Map(prior.objects.map(o=>[o.id,o]));
   for(const o of f.objects){
    if(!directMotion(o)||o.count<=0||pending.has(o.id))continue;const old=before.get(o.id),k=cue(o);
    if(!old||cue(old)!==k||!(old.count>0))continue;
    const distance=dist(f.position,o.position),prev=dist(prior.position,old.position),r=range(distance),tr=trend(prev,distance);
    const priorRows=records.filter(x=>x.target!==o.id&&x.endTick<f.t&&x.range===r),earlier=latestDistinct(priorRows);
    const c=latestDistinct(priorRows.filter(x=>x.cue===k&&x.motion===o.motion&&x.priorTrend===tr));
    const forecast={range:categorical(c,'outcomeRange',ranges),trend:categorical(c,'outcomeTrend',trends)},baseline={range:categorical(earlier,'outcomeRange',ranges),trend:categorical(earlier,'outcomeTrend',trends)},persistence={range:distribution(r,ranges),trend:distribution(tr,trends)};
    const p={...s,target:o.id,cue:k,motion:o.motion,observer:{...f.position},t:f.t,at:f.at,distance,range:r,priorTrend:tr,conditionalCount:c.length,conditionalDistinct:distinct(c),baselineCount:earlier.length,baselineDistinct:distinct(earlier),forecast,baseline,persistence,supported:distinct(c)>=R.minDistinct&&distinct(earlier)>=R.minDistinct,authority:false};
    pending.set(o.id,p);note('forecast');events.push({reason:'forecast',authority:false,forecast:structuredClone(p)});
   }
  }
  previous=structuredClone(f);
  return events.length?events:[no('no-new-forecast')];
 }
 return Object.freeze({observe,inspect:()=>structuredClone(records),stats:()=>({counts:{...counts},pending:pending.size,retained:records.length}),close(){const es=reset('scope-ended',lastTick);closed=true;records=[];return es;}});
}
