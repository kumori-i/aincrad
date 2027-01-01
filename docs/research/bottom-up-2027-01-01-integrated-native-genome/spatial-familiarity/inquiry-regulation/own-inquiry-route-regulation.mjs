// Functional regulation from actual own selected and paid movement
// consequences. Suppress unproductive same-approach repetition, while a
// new verified own movement to a meaningfully different starting
// position can reopen a tentative experiment. Not a reward or emotion
// claim; body safety and native admission remain host responsibilities.
export const INQUIRY_ROUTE_RULES=Object.freeze({limit:64,near:40,changedStart:80,identityLimit:128});
const R=INQUIRY_ROUTE_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),valid=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,match=(s,x)=>x&&K.every(k=>x[k]===s[k]),clamp=x=>Math.max(0,Math.min(1,x));
const no=reason=>({reason,authority:false});
export function createOwnInquiryRouteRegulation(scope,attestOutcome,attestReposition){
 if(!valid(scope)||typeof attestOutcome!=='function'||typeof attestReposition!=='function')throw new TypeError('inquiry route scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),records=[],events=new Set(),retired=new Set(),counts={};let lastAt=-1,closed=false,saturated=false;
 const inc=k=>counts[k]=(counts[k]??0)+1;
 function receive(e){
  if(closed)return no('closed');const r=attestOutcome(s,e);
  if(!match(s,r)||!str(r.identity)||!str(r.id)||!Array.isArray(r.appearance)||r.appearance.length!==3||!r.appearance.every(str)||!point(r.location)||!point(r.start)||!point(r.end)||!point(r.target)||dist(r.target,r.location)>R.near||
    !Number.isFinite(r.startedAt)||!Number.isFinite(r.endedAt)||r.endedAt<=r.startedAt||r.endedAt<=lastAt||!Number.isFinite(r.paid)||r.paid<0||r.paid>r.endedAt-r.startedAt+1e-6||typeof r.admitted!=='boolean'||typeof r.observedNear!=='boolean'||!['arrived','failed','refused','unknown'].includes(r.result))return no('unattested-or-invalid');
  if(events.has(r.identity))return no('duplicate');
  if(r.result==='failed'&&(!r.admitted||r.paid<=0)||r.result==='refused'&&(r.admitted||r.paid!==0)||r.result==='arrived'&&(!r.admitted||r.paid<=0)||r.observedNear&&dist(r.end,r.location)>R.near)return no('inconsistent-physical-evidence');
  if(records.length>=R.limit){const victim=records.shift();retired.add(victim.id);if(retired.size>=R.identityLimit)saturated=true;}
  const remainingBefore=dist(r.start,r.location),remainingAfter=dist(r.end,r.location);
  // Actual achieved approach relative to initially remaining distance.
  // Discrepancy is not positive reward and does not classify value.
  const discrepancy=r.result==='failed'&&r.admitted&&r.paid>0&&remainingBefore>R.near?clamp(remainingAfter/remainingBefore):null;
  const q={...s,identity:r.identity,id:r.id,appearance:[...r.appearance],location:{...r.location},start:{...r.start},end:{...r.end},target:{...r.target},startedAt:r.startedAt,endedAt:r.endedAt,paid:r.paid,admitted:r.admitted,result:r.result,observedNear:r.observedNear,discrepancy,authority:false};
  records.push(q);events.add(q.identity);if(events.size>R.identityLimit)saturated=true;lastAt=q.endedAt;inc(q.result);return {reason:'recorded-own-outcome',authority:false,record:structuredClone(q)};
 }
 function query(q,ownMove){
  if(closed||saturated||!match(s,q)||!str(q.id)||!Array.isArray(q.appearance)||q.appearance.length!==3||!q.appearance.every(str)||!point(q.location)||!point(q.position)||!point(q.target)||dist(q.target,q.location)>R.near||!Number.isFinite(q.at)||q.at<=lastAt)return no('scope-or-invalid');
  if(retired.has(q.id))return no('retired-uncertainty');
  const prior=records.filter(r=>r.id===q.id);
  if(!prior.length)return no('no-own-attempt');
  if(prior.some(r=>!same(r.appearance,q.appearance)||!same(r.location,q.location)))return no('ambiguous-identity');
  const last=prior.at(-1);if(last.observedNear||dist(last.end,last.location)<=R.near||last.result==='arrived')return no('encountered-or-arrival-unresolved');
  if(last.result!=='failed'||!last.admitted||last.paid<=0)return no('no-paid-setback');
  // No identical or near-identical starting approach repeated. Different
  // observed position and a new real paid movement certificate required.
  if(prior.some(r=>dist(r.start,q.position)<R.changedStart))return no('repeated-approach');
  const m=attestReposition(s,ownMove);
  if(!match(s,m)||!str(m.identity)||!point(m.endpoint)||!same(m.endpoint,q.position)||!Number.isFinite(m.startedAt)||!Number.isFinite(m.endedAt)||m.startedAt<last.endedAt||m.endedAt<=m.startedAt||m.endedAt>=q.at||!Number.isFinite(m.paid)||m.paid<=0||m.paid>m.endedAt-m.startedAt+1e-6||m.result!=='arrived')return no('no-new-own-reposition');
  return {reason:'tentative-new-approach',authority:false,prior:structuredClone(last),reposition:{identity:m.identity,endpoint:{...m.endpoint},paid:m.paid,endedAt:m.endedAt},choice:{id:q.id,location:{...q.location},target:{...q.target},start:{...q.position}}};
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone(records),stats:()=>({counts:{...counts},retained:records.length,retired:retired.size,saturated}),close(){closed=true;records.length=0;events.clear();retired.clear();}});
}
