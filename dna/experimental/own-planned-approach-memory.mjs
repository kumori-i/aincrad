// Portable memory of completed, actually paid own planned approaches.
// A node label is an opaque host-attested personally planned waypoint,
// not a hidden world coordinate or a direction prescribed by DNA.
// Exact prior blocked segments are evidence of a past event, not a
// permanent map law. No navigation, goal abandonment or action authority.
export const PLANNED_APPROACH_RULES=Object.freeze({records:64,pathLimit:128});
const R=PLANNED_APPROACH_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,finite=Number.isFinite,same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),validScope=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&Number.isSafeInteger(s.epoch)&&s.epoch>=0,inScope=(s,r)=>r&&K.every(k=>s[k]===r[k]),validPlan=r=>r&&str(r.goal)&&str(r.start)&&Array.isArray(r.path)&&r.path.length>0&&r.path.length<=R.pathLimit&&r.path.every(str),no=reason=>({reason,authority:false,uncertain:true});
const edges=p=>p.path.map((to,i)=>({from:i?p.path[i-1]:p.start,to,initial:i===0})),sameEdge=(a,b)=>a.from===b.from&&a.to===b.to;
export function createOwnPlannedApproachMemory(scope,attestAttempt,attestCurrentPlan){
 if(!validScope(scope)||typeof attestAttempt!=='function'||typeof attestCurrentPlan!=='function')throw new TypeError('invalid approach scope');
 const s=Object.freeze(Object.fromEntries(K.map(k=>[k,scope[k]]))),records=[];let lastEvent=-1,lastEnd=-1,closed=false,evicted=0;
 function receive(e){
  if(closed)return no('closed');
  const r=attestAttempt(s,e);
  if(!inScope(s,r)||!validPlan(r)||!Number.isSafeInteger(r.event)||r.event<=lastEvent||!finite(r.startedAt)||!finite(r.endedAt)||r.startedAt<lastEnd||r.endedAt<=r.startedAt||!finite(r.paid)||r.paid<=0||r.paid>r.endedAt-r.startedAt+1e-6||!str(r.end)||!['blocked','arrived','other'].includes(r.result))return no('unattested-or-invalid');
  if(r.result==='blocked'){
   if(!Number.isSafeInteger(r.blockedIndex)||r.blockedIndex<0||r.blockedIndex>=r.path.length||!r.blockedSegment||!same(r.blockedSegment,edges(r)[r.blockedIndex]))return no('unattested-blocked-segment');
  }else if(r.blockedIndex!==null||r.blockedSegment!==null)return no('inconsistent-blocked-segment');
  const item={...s,goal:r.goal,start:r.start,end:r.end,path:[...r.path],event:r.event,startedAt:r.startedAt,endedAt:r.endedAt,paid:r.paid,result:r.result,blockedIndex:r.blockedIndex,blockedSegment:r.blockedSegment?{...r.blockedSegment}:null};
  records.push(item);if(records.length>R.records){records.shift();evicted++;}
  lastEvent=r.event;lastEnd=r.endedAt;
  return {reason:'recorded-own-paid-approach',authority:false,uncertain:true,record:structuredClone(item)};
 }
 function query(e){
  if(closed)return no('closed');
  const q=attestCurrentPlan(s,e);
  if(!inScope(s,q)||!validPlan(q)||!finite(q.at)||q.at<lastEnd||q.authority!==false)return no('unattested-current-plan');
  const prior=records.filter(r=>r.goal===q.goal&&r.endedAt<=q.at);
  if(!prior.length)return {...no('no-own-comparable-approach'),retainedPriorAttempts:0,historyIncomplete:evicted>0};
  const failed=prior.filter(r=>r.result==='blocked'),achieved=prior.filter(r=>r.result==='arrived'),samePlanFailed=failed.filter(r=>same(r.path,q.path)),samePlanArrived=achieved.filter(r=>same(r.path,q.path));
  const planEdges=edges(q),exact=failed.filter(r=>planEdges.some(e=>sameEdge(e,r.blockedSegment)));
  // An initial blockage from a changed start is not a proven identical
  // edge. Treat even matching first waypoints as uncertainty rather than
  // incorrectly inferring that a small displacement changed physical law.
  const ambiguousInitial=failed.filter(r=>r.blockedSegment.initial&&q.path[0]===r.blockedSegment.to&&q.start!==r.blockedSegment.from);
  const label=samePlanFailed.length?'previously-blocked-plan':exact.length?'different-plan-reuses-observed-blocked-segment':ambiguousInitial.length?'different-plan-initial-segment-uncertain':failed.length?'different-plan-no-exact-prior-blocked-segment':samePlanArrived.length?'previously-arrived-via-plan':'own-goal-approach-history';
  return {reason:label,authority:false,uncertain:true,historyIncomplete:evicted>0,retainedPriorAttempts:prior.length,priorFailedEvents:failed.map(r=>r.event),priorArrivals:achieved.map(r=>r.event),samePlanFailed:samePlanFailed.map(r=>r.event),samePlanArrived:samePlanArrived.map(r=>r.event),exactPreviousBlockage:exact.map(r=>r.event),ambiguousInitialBlockage:ambiguousInitial.map(r=>r.event)};
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone(records),stats:()=>({retained:records.length,evicted}),close(){closed=true;records.length=0;}});
}
