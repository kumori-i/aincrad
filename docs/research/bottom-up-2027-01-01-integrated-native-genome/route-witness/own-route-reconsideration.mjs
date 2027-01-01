// Individual proprioceptive paid-route evidence. A repeated failed waypoint
// can make a current route purpose worth reconsidering, but does not tell
// the agent a safe detour, hidden terrain or which need to abandon.
export const OWN_ROUTE_RECONSIDERATION_RULES=Object.freeze({limit:64,seconds:60,minPaid:8,minFailures:2});
const R=OWN_ROUTE_RECONSIDERATION_RULES,keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,time=x=>Number.isFinite(x)&&x>=0,pt=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),eqPt=(a,b)=>pt(a)&&pt(b)&&a.x===b.x&&a.y===b.y;
export function createOwnRouteReconsideration(scope,thresholds,attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||!Number.isFinite(thresholds?.minimumClosing)||thresholds.minimumClosing<=0||!Number.isFinite(thresholds?.localRadius)||thresholds.localRadius<=0||typeof attest!=='function')throw TypeError('bad route evidence scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]]))),cfg=Object.freeze({...thresholds});let records=[],last=-1,event=0,closed=false;
 function receive(evidence){
  if(closed)return null;const r=attest(s.actor,evidence);
  if(!same(s,r)||!str(r.need)||!str(r.motor)||!Number.isSafeInteger(r.event)||r.event<=event||!time(r.startedAt)||!time(r.endedAt)||!(r.startedAt<r.endedAt&&r.endedAt>=last)||!pt(r.target)||!pt(r.before)||!pt(r.after)||
   !Number.isFinite(r.paid)||r.paid<=0||r.paid>r.endedAt-r.startedAt+1e-8||typeof r.success!=='boolean'||typeof r.timedOut!=='boolean'||r.success&&r.timedOut)return null;
  const progress=dist(r.before,r.target)-dist(r.after,r.target),stalled=r.timedOut&&!r.success&&r.paid>=R.minPaid&&progress<=cfg.minimumClosing;
  const z={...s,need:r.need,motor:r.motor,event:r.event,startedAt:r.startedAt,endedAt:r.endedAt,paid:r.paid,target:{...r.target},before:{...r.before},after:{...r.after},progress,success:r.success,timedOut:r.timedOut,stalled};
  records.push(z);if(records.length>R.limit)records.shift();last=r.endedAt;event=r.event;return structuredClone(z);
 }
 function query(q){
  const no=reason=>({reason,authority:false});
  if(closed||!same(s,q)||!str(q.need)||!str(q.motor)||!time(q.at)||!pt(q.target)||!pt(q.position))return no('scope-or-invalid');
  const prior=records.filter(r=>r.need===q.need&&r.motor===q.motor&&r.endedAt<q.at&&q.at-r.endedAt<=R.seconds&&eqPt(r.target,q.target));
  // A recent successful route interrupts a no-progress sequence.
  const recentSuccess=prior.filter(r=>r.success).at(-1),candidates=prior.filter(r=>r.stalled&&(!recentSuccess||r.event>recentSuccess.event)&&dist(r.after,q.position)<=cfg.localRadius);
  const pairs=[];for(let i=1;i<candidates.length;i++){const x=candidates[i],p=candidates.slice(0,i).findLast(y=>dist(y.before,x.before)<=cfg.localRadius&&dist(y.after,x.after)<=cfg.localRadius);if(p)pairs.push([p,x]);}
  if(!pairs.length)return no('insufficient-local-paid-stalls');
  const pair=pairs.at(-1);return {reason:'reconsider-route-purpose',authority:false,target:{...q.target},need:q.need,motor:q.motor,evidence:pair.map(x=>({event:x.event,endedAt:x.endedAt,progress:x.progress,paid:x.paid})),guaranteedAlternative:false};
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone(records),close(){closed=true;records=[];}});
}
