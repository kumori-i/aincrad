import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {forecastHierarchicalAccess as forecast} from './hierarchical-access.mjs';
const [out,...files]=process.argv.slice(2),lives=[],read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),peer=k=>k==='peer-contact'||k==='recent-peer-contact';
const score=(xs,k)=>({n:xs.length,brier:xs.reduce((n,x)=>n+(x[k]-Number(x.refused))**2,0),high:xs.filter(x=>x[k]>=.8).length,highRefused:xs.filter(x=>x[k]>=.8&&x.refused).length});
for(const f of files){
 const d=read(f).lives[0],actors=[];
 for(const p of d.actors){
  const earlier=[],validation=[],estimates=[];
  for(const x of p.results.sort((a,b)=>a.end-b.end||a.audit.completionRecord-b.audit.completionRecord)){
   const s={...p.scope,scene:x.scene};
   // Use query time, not completion time, to prevent knowledge gained
   // during the motor interval. Exact earlier evidence is scope-checked.
   const q={...s,target:x.target,motor:x.motor,start:x.start,context:x.context},z=forecast(s,q,earlier,validation);
   a.deepEqual(z,forecast(s,{...q,refused:!x.refused},earlier,validation));a.equal(z.old,x.prediction.probability,'existing narrow predictor parity');
   for(const o of Object.values(z.options))a.ok(o.examples.every(g=>g.target!==q.target&&g.events.every(id=>earlier.some(r=>r.event===id&&r.end<q.start&&r.actor===s.actor&&r.scene===s.scene))));
   const e={...s,target:x.target,motor:x.motor,start:x.start,end:x.end,event:x.event,context:x.context,refused:x.refused,paid:x.paid,old:z.old,candidate:z.candidate,probability:z.probability,selected:z.selectedProbability,calibrated:z.calibrated,details:z};
   estimates.push(e);validation.push(e);const {prediction,audit,...own}=x;earlier.push(own);
  }
  actors.push({scope:p.scope,estimates});
 }
 const xs=actors.flatMap(x=>x.estimates),ps=xs.filter(x=>peer(x.context.kind)),changed=ps.filter(x=>x.candidate&&x.candidate!=='motorRelation'),cal=changed.filter(x=>x.calibrated),m={peer:{old:score(ps,'old'),hierarchy:score(ps,'probability'),calibrated:score(ps,'selected')},broadened:{old:score(changed,'old'),hierarchy:score(changed,'probability'),calibrated:score(changed,'selected')},selectedCount:cal.length,groups:Object.fromEntries([...new Set(ps.map(x=>x.candidate??'none'))].map(k=>[k,ps.filter(x=>(x.candidate??'none')===k).length])),auditedReceipts:xs.length};
 lives.push({seed:d.seed,seconds:d.seconds,actors,metrics:m});console.log(JSON.stringify({seed:d.seed,metrics:m}));
}
fs.writeFileSync(out,zlib.gzipSync(JSON.stringify({lives}),{level:9}));
