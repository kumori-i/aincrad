// Generic reconsideration of a personally pursued spatial purpose, separate
// from local route mechanics. Evidence is own paid work and actual closing
// distance to the SAME remembered intended place, never a food code, map
// truth, global reward, peer experience, or permission to override care.
export const PURPOSE_PROGRESS_RULES=Object.freeze({limit:64,window:180,minPaid:8,minAttempts:3,minDistinctWaypoints:2});
const R=PURPOSE_PROGRESS_RULES,keys=['actor','session','epoch','scene'],sameScope=(a,b)=>a&&b&&keys.every(k=>a[k]===b[k]),str=x=>typeof x==='string'&&x.length>0,pt=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y),samePt=(a,b)=>pt(a)&&pt(b)&&a.x===b.x&&a.y===b.y,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),time=x=>Number.isFinite(x)&&x>=0,samePurpose=(a,b)=>str(a)&&a===b;
export function createOwnPurposeProgress(scope,{meaningfulProgress,minimumRemaining}={},attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||!Number.isFinite(meaningfulProgress)||meaningfulProgress<=0||!Number.isFinite(minimumRemaining)||minimumRemaining<=0||typeof attest!=='function')throw TypeError('own purpose scope/config');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let records=[],lastEnd=-1,lastEvent=0,closed=false;
 function receive(evidence){
  if(closed)return null;const e=attest(s.actor,evidence);
  if(!sameScope(e,s)||!str(e.purpose)||!Number.isSafeInteger(e.event)||e.event<=lastEvent||!time(e.startedAt)||!time(e.endedAt)||e.endedAt<=e.startedAt||e.startedAt<lastEnd||!pt(e.goal)||!pt(e.waypoint)||!pt(e.before)||!pt(e.after)||typeof e.arrived!=='boolean'||!Number.isFinite(e.paid)||e.paid<=0||e.paid>e.endedAt-e.startedAt+1e-8)return null;
  const r={...s,purpose:e.purpose,event:e.event,startedAt:e.startedAt,endedAt:e.endedAt,paid:e.paid,goal:{...e.goal},waypoint:{...e.waypoint},before:{...e.before},after:{...e.after},arrived:e.arrived,closing:dist(e.before,e.goal)-dist(e.after,e.goal)};
  records.push(r);if(records.length>R.limit)records.shift();lastEnd=r.endedAt;lastEvent=r.event;return structuredClone(r);
 }
 function query(q){
  const no=(reason,fields={})=>({reason,authority:false,...fields});
  if(closed||!sameScope(q,s)||!str(q.purpose)||!time(q.at)||!pt(q.goal)||!pt(q.position))return no('scope-or-invalid');
  const distance=dist(q.position,q.goal);if(distance<=minimumRemaining)return no('near-purpose');
  const recent=records.filter(r=>samePurpose(r.purpose,q.purpose)&&samePt(r.goal,q.goal)&&r.endedAt<q.at&&q.at-r.endedAt<=R.window&&r.paid>=R.minPaid);
  if(recent.length<R.minAttempts)return no('insufficient-paid-purpose-work');
  const distinct=new Set(recent.map(r=>JSON.stringify(r.waypoint))).size;if(distinct<R.minDistinctWaypoints)return no('same-waypoint-only');
  const latest=recent.at(-1),first=recent[0],best=Math.min(...recent.map(r=>dist(r.after,q.goal))),paid=recent.reduce((n,r)=>n+r.paid,0);
  const netClosing=dist(first.before,q.goal)-distance,paidClosing=recent.reduce((n,r)=>n+r.closing,0),remainingFromBest=distance-best;
  const metrics={distance,netClosing,paidClosing,remainingFromBest,paid,distinctWaypoints:distinct,attempts:recent.length,lastClosing:latest.closing};
  // A productive most recent attempt or an improved present position takes
  // precedence; an arrived partial waypoint is not the same as goal arrival,
  // but meaningful paid progress is a reason to let the plan continue.
  if(latest.arrived||latest.closing>=meaningfulProgress||netClosing>=meaningfulProgress)return no('purpose-still-progressing',metrics);
  // Intervening care/travel may undo earlier progress. Record this as net
  // purpose stagnation, not a claim that those other movements were errors.
  return no('reconsider-purpose',{...metrics,evidence:recent.map(r=>({event:r.event,endedAt:r.endedAt,paid:r.paid,closing:r.closing,waypoint:r.waypoint})),requiresGenuineAlternative:true,guaranteedBenefit:false});
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone(records),close(){closed=true;records=[];}});
}
