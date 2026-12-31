// Experience-sensitive expectation of an outcome, not a reward or prohibition.
export const ROUTE_MEMORY_RULES=Object.freeze({limit:128,maxAgeSeconds:180,contextRadius:160,minimumFailures:2});
const finite=Number.isFinite,point=x=>finite(x?.x)&&finite(x?.y),eq=(a,b)=>a.x===b.x&&a.y===b.y,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createRouteFailureMemory(actor,session,epoch,attest){
 if(typeof actor!=='string'||!actor||typeof session!=='string'||!session||!Number.isInteger(epoch)||typeof attest!=='function')throw Error('invalid scope');
 let records=[],lastSeq=0,lastAt=-Infinity,closed=false;
 const scoped=x=>x?.actor===actor&&x.session===session&&x.epoch===epoch;
 function receive(raw){
  if(closed)return null;const r=attest(actor,raw);
  if(!scoped(r)||!Number.isSafeInteger(r.sequence)||r.sequence<=lastSeq||!Number.isSafeInteger(r.event)||r.event<=0||!finite(r.at)||!finite(r.startedAt)||r.startedAt>=r.at||r.at<lastAt||!finite(r.paid)||r.paid<=0||!point(r.origin)||!point(r.target)||!['blocked','arrived'].includes(r.effect)||typeof r.scene!=='string'||typeof r.motor!=='string')return null;
  records=records.filter(x=>r.at-x.at<=ROUTE_MEMORY_RULES.maxAgeSeconds);
  records.push(structuredClone(r));if(records.length>ROUTE_MEMORY_RULES.limit)records.shift();
  lastSeq=r.sequence;lastAt=r.at;return structuredClone(r);
 }
 function expect(q){
  if(closed||!scoped(q)||!finite(q.at)||!point(q.origin)||!point(q.target)||typeof q.scene!=='string'||typeof q.motor!=='string'||!Number.isSafeInteger(q.sequence)||q.sequence<=0)return null;
  const r=records.filter(x=>x.sequence<q.sequence&&x.at<q.at&&q.at-x.at<=ROUTE_MEMORY_RULES.maxAgeSeconds&&x.scene===q.scene&&x.motor===q.motor&&eq(x.target,q.target)&&dist(x.origin,q.origin)<=ROUTE_MEMORY_RULES.contextRadius);
  const latestArrival=r.findLastIndex(x=>x.effect==='arrived'),recent=r.slice(latestArrival+1),failed=recent.filter(x=>x.effect==='blocked');
  return {warning:failed.length>=ROUTE_MEMORY_RULES.minimumFailures,reason:failed.length>=ROUTE_MEMORY_RULES.minimumFailures?'repeated-contextual-blockage':latestArrival>=0?'arrived-then-insufficient-failures':'insufficient-evidence',supports:failed.map(x=>({event:x.event,at:x.at,sequence:x.sequence,origin:x.origin})),latestArrival:latestArrival>=0?r[latestArrival].event:null,matched:r.length};
 }
 return Object.freeze({receive,expect,inspect:()=>structuredClone(records),close(){records=[];closed=true;}});
}
