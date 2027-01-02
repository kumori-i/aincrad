import fs from 'node:fs';import a from 'node:assert/strict';import {createPrivateOperationCost} from './private-operation-cost.mjs';import {validatePaidReceipt} from './paid-receipt.mjs';
let checks=0;const ok=x=>{a.ok(x);checks++},eq=(x,y)=>{a.deepEqual(x,y);checks++};const results=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),events=[],models=new Map(),reason={};eq(d.proofDiagnostics.length,0);
 for(const c of d.contacts){
  const p=validatePaidReceipt(c.actorId,c);if(!p.ok||!p.clock||!c.request?.targetId){const k=p.reason??c.completion?.result?.code??'unpaid';reason[k]=(reason[k]??0)+1;continue;}
  const e={actor:c.actorId,session:c.begin.token.session,epoch:c.begin.token.epoch,scene:c.start.scene,event:String(c.completion.eventId),motor:c.request.type,target:c.request.targetId,startedAt:p.clock.startedAt,endedAt:p.clock.endedAt,paid:p.clock.paidSeconds,completed:true};events.push({at:e.startedAt,kind:'query',e},{at:e.endedAt,kind:'receipt',e});
 }
 const model=e=>{const s={actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene},k=JSON.stringify(s);if(!models.has(k)){let permit=null;const m=createPrivateOperationCost(s,(_,e)=>e===permit?e:null);models.set(k,{m,receive(e){permit=e;try{return m.receive(e)}finally{permit=null}}});}return models.get(k)};
 events.sort((a,b)=>a.at-b.at||(a.kind==='query'?-1:1));const rows=[];
 for(const x of events){const e=x.e,m=model(e);if(x.kind==='receipt'){eq(m.receive(e).reason,'retained-own-complete-cost');continue;}
  const q=m.m.read({...e,at:x.at});
  if(q.reason!=='own-operation-cost-estimate')continue;
  eq(q.authority,false);for(const id of q.recentEvents){const p=m.m.inspect().find(y=>y.event===id);ok(p&&p.endedAt<x.at&&p.actor===e.actor&&p.motor===e.motor);}
  rows.push({actor:e.actor,event:e.event,at:x.at,motor:e.motor,target:e.target,actual:e.paid,recent:q.recentSeconds,historical:q.historicalSeconds,range:q.recentRange,band:q.empiricalResidualBand,residualCount:q.residualCount,recency:q.lastGapSeconds,events:q.recentEvents});
 }
 const stats=rows=>({n:rows.length,absRecent:rows.reduce((s,r)=>s+Math.abs(r.actual-r.recent),0),absHistory:rows.reduce((s,r)=>s+Math.abs(r.actual-r.historical),0),percentRecent:rows.reduce((s,r)=>s+Math.abs(r.actual-r.recent)/r.actual,0),percentHistory:rows.reduce((s,r)=>s+Math.abs(r.actual-r.historical)/r.actual,0),rangeCovered:rows.filter(r=>r.range[0]<=r.actual&&r.actual<=r.range[1]).length,bandQueries:rows.filter(r=>r.band).length,bandCovered:rows.filter(r=>r.band&&r.band[0]<=r.actual&&r.actual<=r.band[1]).length,upperCovered:rows.filter(r=>r.band&&r.actual<=r.band[1]).length});
 const r={seed:d.site.ecologySeed,mode:d.mosaicArm??d.phenotypeArm,arm:d.detailArm??d.routeArm,completed:events.length/2,excluded:reason,...stats(rows),motors:Object.fromEntries([...new Set(rows.map(x=>x.motor))].map(k=>[k,stats(rows.filter(x=>x.motor===k))])),rows};results.push(r);console.log(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>k!=='rows'))));
}
const total={checks,lives:results.length};for(const k of ['completed','n','absRecent','absHistory','percentRecent','percentHistory','rangeCovered','bandQueries','bandCovered','upperCovered'])total[k]=results.reduce((z,r)=>z+r[k],0);fs.writeFileSync(process.argv[2],JSON.stringify({total,lives:results},null,2)+'\n');console.log(JSON.stringify(total));
