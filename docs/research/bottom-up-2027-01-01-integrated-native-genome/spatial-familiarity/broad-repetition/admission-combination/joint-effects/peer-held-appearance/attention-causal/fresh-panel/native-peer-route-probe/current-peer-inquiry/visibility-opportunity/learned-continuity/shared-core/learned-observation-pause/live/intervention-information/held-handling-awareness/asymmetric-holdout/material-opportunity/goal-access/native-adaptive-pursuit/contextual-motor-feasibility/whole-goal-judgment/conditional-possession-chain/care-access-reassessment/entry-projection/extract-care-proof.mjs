import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createNativePurposeAccessPort} from './native-purpose-access-port.mjs';
const [out,file,kind='entry']=process.argv.slice(2),d=JSON.parse(fs.readFileSync(file)),h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};let checks=0;
const ordinary={};const excluded=new Set(['careArm','careOffers','careDecisions','careReceipts','routeOffers','routeDecisions','routeReceipts']);for(const [k,v] of Object.entries(d)){if(excluded.has(k))continue;let x=v;if(k==='final'){x=structuredClone(v);for(const n of x)delete n.discovery.changeMemory.worldId;}if(['accessOffers','accessDecisions','accessSubstitutions'].includes(k))x=v.map(({prospective,withheld,...rest})=>rest);ordinary[k]=h(x);}
eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);
const gates=[],group={},ports=new Map(),receipts=[];
if(d.careOffers){
 const receive=new Map(d.careReceipts.map(r=>[r.decisionTick+'|'+r.actor,r]));
 const gs=d.careOffers.map(x=>({t:x.t,kind:'query',x})),rs=d.careReceipts.filter(x=>x.status==='retained').map(x=>({t:x.t,kind:'receipt',x})),events=[...gs,...rs].sort((a,b)=>a.t-b.t||(a.kind==='receipt'?-1:1));
 for(const e of events){
  const x=e.x;
  if(e.kind==='query'){
   const q=x.query,sx=Object.fromEntries(['actor','session','epoch','scene'].map(k=>[k,q[k]])),key=JSON.stringify(sx);
   if(!ports.has(key))ports.set(key,createNativePurposeAccessPort(sx));const p=ports.get(key),replay=p.read(q);eq(replay,x.result);
   const id=x.actor+'|'+q.goal,stat=group[id]??={offers:0,counts:{},receipt:{},options:{},uniqueFirst:{}};stat.offers++;stat.counts[replay.reason]=(stat.counts[replay.reason]??0)+1;
   const n=q.options.length,first=new Set(q.options.map(o=>JSON.stringify(o.prefix[0]))).size;stat.options[n]=(stat.options[n]??0)+1;stat.uniqueFirst[first]=(stat.uniqueFirst[first]??0)+1;
   const rr=receive.get(x.t+'|'+x.actor);if(rr)stat.receipt[rr.status]=(stat.receipt[rr.status]??0)+1;
   if(x.result.reason==='eligible-purpose-reassessment'){
    eq(p.inspect(),x.prior);const chosen=q.options[x.result.index];ok(x.result.index>0&&chosen&&x.prior.length);ok(x.result.signal.events.every(id=>x.prior.some(r=>r.event===id&&r.paid>0&&!r.ok&&r.endAt<q.at)));
    gates.push({...x,matched:d.careDecisions.find(y=>y.t===x.t&&y.actor===x.actor)?.matched??null,terminal:rr??null});
   }
  }else{
   const r=x.record,sx=Object.fromEntries(['actor','session','epoch','scene'].map(k=>[k,r[k]])),p=ports.get(JSON.stringify(sx)),g=d.careDecisions.find(y=>y.t===x.decisionTick&&y.actor===x.actor&&y.matched);
   ok(p&&g);const begin=d.rows.find(y=>y.row.kind==='request'&&same(y.row.token,x.completion.token)),dispatch=d.rows.find(y=>y.row.kind==='dispatch-return'&&same(y.row.token,x.completion.token));ok(begin&&dispatch);
   const motor=d.motorReceipts.find(y=>y.actor===x.actor&&y.motor.event===x.completion.eventId);
   if(kind==='entry'){ok(motor);eq(motor.motor.path,g.query.options[g.selected].path);eq(x.actualPath,motor.motor.path);}
   const z=p.record(g,begin.row,dispatch.row,x.completion,x.payment);eq(z.reason,'retained');eq(p.inspect().at(-1),r);receipts.push({actor:x.actor,t:x.t,event:r.event,paid:r.paid,ok:r.ok,goal:r.goal,source:r.option.anchor.source,action:r.option.action,prefix:r.option.prefix,start:r.start,end:r.end,startAt:r.startAt,endAt:r.endAt});
  }
 }
}
const gate=gates[0],prefix={};if(gate){for(const k of ['rows','decisions','menus','menuBodies','contacts','goalSnapshots','bodySamples','authenticBodyFeedback','metabolicReceipts','digestiveTransfers','holdingFrames','frames','chainReceipts','motorReceipts','careOffers','careReceipts']){const v=d[k];if(Array.isArray(v)){const x=v.filter(x=>Number.isFinite(x.t??x.endTick)&&(x.t??x.endTick)<gate.t);prefix[k]={n:x.length,sha:h(x)};}}}
const actors=d.final.map(n=>{const events=d.rows.filter(x=>x.actorId===n.id&&x.row.kind==='completion'&&x.row.request?.type==='move'),later=events.filter(x=>!gate||x.t>=gate.t),code={};for(const x of later)code[x.row.result.code]=(code[x.row.result.code]??0)+1;
 return {id:n.id,endEnergy:n.physiology.availableEnergyKcal,endHealth:n.physiology.health,endWaterDeficit:n.physiology.waterDeficitMl,completedMoves:later.length,moveCodes:code,paidMoveSeconds:later.reduce((sum,x)=>sum+(x.row.result.durationSeconds??0),0),fill:d.waterEndpoints.filter(x=>x.actor===n.id&&(!gate||x.t>=gate.t)),waterFeedback:d.waterFeedback.filter(x=>x.actor===n.id&&(!gate||x.t>=gate.t)),sample:d.metabolicReceipts.filter(x=>x.actor===n.id&&(!gate||x.t>=gate.t)).map(x=>({t:x.t,event:x.event,result:x.receipt.result})),bodyFeedback:d.authenticBodyFeedback.filter(x=>x.actor===n.id&&(!gate||x.t>=gate.t))};});
const result={checks,kind,site:d.site,plannedSeconds:d.plannedSeconds,arm:d.careArm??'base',ordinary,prefix,group,receipts,gates,actors};fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,kind,arm:result.arm,ordinaryFields:Object.keys(ordinary).length,group,firstGate:gate?{actor:gate.actor,t:gate.t,goal:gate.query.goal,index:gate.result.index,base:gate.query.options[0],alternative:gate.query.options[gate.result.index],terminal:gate.terminal?.status}:null,gates:gates.length,actors:actors.map(({id,endEnergy,endWaterDeficit,completedMoves,moveCodes,paidMoveSeconds,fill,waterFeedback,sample})=>({id,endEnergy,endWaterDeficit,completedMoves,moveCodes,paidMoveSeconds,fill:fill.length,relief:waterFeedback.length,sample:sample.length}))}));
