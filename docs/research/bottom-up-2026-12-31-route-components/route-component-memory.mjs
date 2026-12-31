export const COMPONENT_RULES=Object.freeze({limit:128,maxAgeSeconds:180,minimumFailures:2,entryRadius:40,minimumLength:6});
const p=x=>Number.isFinite(x?.x)&&Number.isFinite(x?.y),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),eq=(a,b)=>a.x===b.x&&a.y===b.y;
export function components(origin,path){
 if(!p(origin)||!Array.isArray(path)||!path.length||path.some(x=>!p(x)))return null;
 return path.flatMap((to,index)=>{const from=index?path[index-1]:origin;return dist(from,to)>COMPONENT_RULES.minimumLength?[{index,phase:index?'edge':'entry',from:structuredClone(from),to:structuredClone(to)}]:[]});
}
const sameSegment=(a,b)=>a.phase===b.phase&&eq(a.to,b.to)&&(a.phase==='entry'?dist(a.from,b.from)<=COMPONENT_RULES.entryRadius:eq(a.from,b.from));
export function createRouteComponentMemory(actor,session,epoch,attest){
 if(typeof actor!=='string'||!actor||typeof session!=='string'||!session||!Number.isInteger(epoch)||typeof attest!=='function')throw Error('invalid scope');
 let records=[],lastSeq=0,lastAt=-Infinity,closed=false;
 const scoped=x=>x?.actor===actor&&x.session===session&&x.epoch===epoch;
 function receive(raw){
  if(closed)return null;const r=attest(actor,raw);
  if(!scoped(r)||!Number.isSafeInteger(r.sequence)||r.sequence<=lastSeq||!Number.isSafeInteger(r.event)||r.event<=0||!Number.isFinite(r.at)||!Number.isFinite(r.startedAt)||r.startedAt>=r.at||r.at<lastAt||!Number.isFinite(r.paid)||r.paid<=0||typeof r.scene!=='string'||typeof r.motor!=='string'||!Array.isArray(r.components)||!r.components.length||r.components.some(x=>!Number.isInteger(x.index)||x.index<0||!['entry','edge'].includes(x.phase)||!p(x.from)||!p(x.to)||dist(x.from,x.to)<=COMPONENT_RULES.minimumLength||!['passed','blocked'].includes(x.effect)))return null;
  const indices=r.components.map(x=>x.index);if(new Set(indices).size!==indices.length||indices.some((x,i)=>i&&x<=indices[i-1])||r.components.slice(0,-1).some(x=>x.effect==='blocked'))return null;
  records=records.filter(x=>r.at-x.at<=COMPONENT_RULES.maxAgeSeconds);records.push(structuredClone(r));if(records.length>COMPONENT_RULES.limit)records.shift();lastSeq=r.sequence;lastAt=r.at;return structuredClone(r);
 }
 function expect(q){
  const segments=components(q?.origin,q?.path);
  if(closed||!scoped(q)||!segments||!Number.isFinite(q.at)||!Number.isSafeInteger(q.sequence)||q.sequence<=0||typeof q.scene!=='string'||typeof q.motor!=='string')return null;
  const earlier=records.filter(r=>r.sequence<q.sequence&&r.at<q.at&&q.at-r.at<=COMPONENT_RULES.maxAgeSeconds&&r.scene===q.scene&&r.motor===q.motor);
  const assessed=segments.map(segment=>{
   const matched=earlier.flatMap(r=>{const hits=r.components.filter(c=>sameSegment(c,segment));return hits.length===1?[{event:r.event,at:r.at,sequence:r.sequence,effect:hits[0].effect,component:hits[0]}]:[]});
   const lastPass=matched.findLastIndex(x=>x.effect==='passed'),failed=matched.slice(lastPass+1).filter(x=>x.effect==='blocked');
   return {...segment,warning:failed.length>=COMPONENT_RULES.minimumFailures,supports:structuredClone(failed),latestPass:lastPass>=0?matched[lastPass].event:null};
  });
  return {warning:assessed.some(x=>x.warning),components:assessed};
 }
 return Object.freeze({receive,expect,inspect:()=>structuredClone(records),close(){records=[];closed=true;}});
}
