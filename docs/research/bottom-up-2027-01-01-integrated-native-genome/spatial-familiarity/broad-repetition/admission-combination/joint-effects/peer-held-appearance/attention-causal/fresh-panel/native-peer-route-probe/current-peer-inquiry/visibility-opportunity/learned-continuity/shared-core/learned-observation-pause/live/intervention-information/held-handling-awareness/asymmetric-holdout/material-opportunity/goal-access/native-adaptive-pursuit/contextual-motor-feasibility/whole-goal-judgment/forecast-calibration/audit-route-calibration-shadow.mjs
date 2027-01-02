// Replay archived *observed* route menus, never actual alternate outcomes.
// Compare only distinct initial physical prerequisites; no live policy.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createPrivateCostCalibration} from './private-cost-calibration.mjs';
const all=JSON.parse(fs.readFileSync(process.argv[3])),h=x=>createHash('sha256').update(x).digest('hex');let checks=0;const ok=v=>{a.ok(v);checks++;},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pointKey=p=>JSON.stringify(p);
const results=[];
for(const file of process.argv.slice(4)){
 const raw=fs.readFileSync(file),d=JSON.parse(zlib.gunzipSync(raw)),prior=all.sites.find(s=>s.seed===d.seed);ok(prior);
 const handles=new Map(),key=x=>JSON.stringify([x.actor,x.session,x.epoch,x.scene]),get=e=>{const k=key(e);if(!handles.has(k)){let permit=null;const model=createPrivateCostCalibration({actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene},(_,v)=>v===permit?v:null);handles.set(k,{model,receive(e){permit=e;try{return model.receive(e);}finally{permit=null;}}});}return handles.get(k);};
 let ix=0;const ledger=prior.rows.map(x=>x.e).sort((a,b)=>a.completedAt-b.completedAt),rows=[];
 for(const o of d.offerProofs.slice().sort((a,b)=>a.at-b.at)){
  while(ix<ledger.length&&ledger[ix].completedAt<o.at){ok(get(ledger[ix]).receive(ledger[ix]).reason==='retained-own-forecast-outcome');ix++;}
  const q=o.query,m=get(q).model;
  const body=o.body,safe=!['urgent','distressed'].includes(body.overall)&&!['winded','exhausted'].includes(body.stamina)&&body.energy!=='depleted'&&!['hurting','severe'].includes(body.pain)&&!body.thermal.startsWith('dangerously');
  if(!safe||o.result.reason==='preserve-recent-personal-progress')continue;
  const calibrated=q.options.map((x,i)=>{const p=x.observedPlan,predicted=o.forecasts[i].estimatedPaidSeconds;if(!Number.isFinite(predicted)||predicted<=0)return null;const m1=m.read({actor:q.actor,epoch:q.epoch,session:q.session,scene:q.scene,at:q.at,family:p.motor,context:JSON.stringify([p.motor,p.ground,p.waypoints[0]?.terrain??null]),predicted,horizon:12});for(const id of m1.costEvidence?.events??[]){const p0=m.inspect().find(x=>x.event===id);ok(p0&&p0.completedAt<q.at&&key(p0)===key(q));}return m1;});
  const base=calibrated[0];if(!Number.isFinite(base?.estimatedPaidSeconds))continue;
  const pairs=[];
  for(let i=1;i<q.options.length;i++){
   const p=q.options[i],native=q.options[0];if(!same(p.action,native.action)||same(p.path[0],native.path[0])||!Number.isFinite(calibrated[i]?.estimatedPaidSeconds))continue;
   const rawBase=o.forecasts[0].estimatedPaidSeconds,rawAlt=o.forecasts[i].estimatedPaidSeconds,alt=calibrated[i].estimatedPaidSeconds,cb=base.estimatedPaidSeconds;
   const rawGate=rawAlt<=12&&rawAlt/rawBase<=.75,calGate=alt<=12&&alt/cb<=.75;
   pairs.push({i,rawBase,rawAlt,calBase:cb,calAlt:alt,rawGate,calGate,rawOrdered:rawAlt<rawBase,calOrdered:alt<cb,baseEvidence:base.costEvidence,altEvidence:calibrated[i].costEvidence});
  }
  if(pairs.length)rows.push({actor:o.actor,t:o.t,at:o.at,pairs});
 }
 const pairs=rows.flatMap(x=>x.pairs),r={seed:d.seed,inputSha256:h(raw),menus:rows.length,pairs:pairs.length,rawGates:pairs.filter(x=>x.rawGate).length,calGates:pairs.filter(x=>x.calGate).length,changedGates:pairs.filter(x=>x.calGate!==x.rawGate).length,changedOrdering:pairs.filter(x=>x.calOrdered!==x.rawOrdered).length,rows};results.push(r);console.log(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>k!=='rows'))));
}
const total={checks,sites:results.length};for(const k of ['menus','pairs','rawGates','calGates','changedGates','changedOrdering'])total[k]=results.reduce((s,x)=>s+x[k],0);fs.writeFileSync(process.argv[2],JSON.stringify({total,results},null,2)+'\n');console.log(JSON.stringify(total));
