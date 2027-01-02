// Conditional composition of individually calibrated physical segment costs.
// An unknown conditional segment stays unknown; supported exact-context
// corrections are used only where valid, otherwise preserve original cost.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createPrivateCostCalibration} from './private-cost-calibration.mjs';
const all=JSON.parse(fs.readFileSync(process.argv[3])),h=x=>createHash('sha256').update(x).digest('hex');let checks=0;const ok=v=>{a.ok(v);checks++;},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const result=[];
for(const file of process.argv.slice(4)){
 const raw=fs.readFileSync(file),d=JSON.parse(zlib.gunzipSync(raw)),prior=all.sites.find(s=>s.seed===d.seed);ok(prior);
 const handles=new Map(),key=x=>JSON.stringify([x.actor,x.session,x.epoch,x.scene]),get=e=>{const k=key(e);if(!handles.has(k)){let permit=null;const model=createPrivateCostCalibration({actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene},(_,v)=>v===permit?v:null);handles.set(k,{model,receive(e){permit=e;try{return model.receive(e);}finally{permit=null;}}});}return handles.get(k);};
 let ix=0;const ledger=prior.groupsLedger.slice().sort((a,b)=>a.completedAt-b.completedAt),rows=[];
 for(const o of d.offerProofs.slice().sort((a,b)=>a.at-b.at)){
  while(ix<ledger.length&&ledger[ix].completedAt<o.at){ok(get(ledger[ix]).receive(ledger[ix]).reason==='retained-own-forecast-outcome');ix++;}
  const q=o.query,m=get(q).model,body=o.body,safe=!['urgent','distressed'].includes(body.overall)&&!['winded','exhausted'].includes(body.stamina)&&body.energy!=='depleted'&&!['hurting','severe'].includes(body.pain)&&!body.thermal.startsWith('dangerously');
  if(!safe||o.result.reason==='preserve-recent-personal-progress')continue;
  const calibrated=q.options.map((x,i)=>{
   const p=x.observedPlan,pred=o.forecasts[i];if(!Number.isFinite(pred.estimatedPaidSeconds)||pred.estimatedPaidSeconds<=0)return null;
   const parts=[];let sum=0,rawSum=0,supported=0;for(const s of pred.segments){
    if(!Number.isFinite(s.estimatedPaidSeconds)||s.estimatedPaidSeconds<0)return null;
    const c=JSON.stringify([p.motor,s.ground,s.terrain]),v=s.estimatedPaidSeconds;rawSum+=v;
    if(v===0){parts.push({index:s.index,v,corrected:v});continue;}
    const f=m.read({actor:q.actor,epoch:q.epoch,session:q.session,scene:q.scene,at:q.at,family:c,context:c,predicted:v,horizon:12});
    if(f.costEvidence?.level===0){for(const id of f.costEvidence.events){const p0=m.inspect().find(x=>x.event===id);ok(p0&&p0.completedAt<q.at&&key(p0)===key(q)&&p0.context===c);}supported++;sum+=f.estimatedPaidSeconds;parts.push({index:s.index,v,corrected:f.estimatedPaidSeconds,evidence:f.costEvidence});}else{sum+=v;parts.push({index:s.index,v,corrected:v});}
   }ok(Math.abs(rawSum-pred.estimatedPaidSeconds)<1e-6);
   return {sum,supported,parts,raw:rawSum};
  });
  const base=calibrated[0];if(!base?.supported)continue;const pairs=[];
  for(let i=1;i<q.options.length;i++){const p=q.options[i],native=q.options[0],alt=calibrated[i];if(!same(p.action,native.action)||same(p.path[0],native.path[0])||!alt?.supported)continue;const rawBase=base.raw,rawAlt=alt.raw,calBase=base.sum,calAlt=alt.sum,rawGate=rawAlt<=12&&rawAlt/rawBase<=.75,calGate=calAlt<=12&&calAlt/calBase<=.75;
   pairs.push({i,rawBase,rawAlt,calBase,calAlt,rawGate,calGate,rawOrdered:rawAlt<rawBase,calOrdered:calAlt<calBase,baseParts:base.parts,alternateParts:alt.parts});
  }
  if(pairs.length)rows.push({actor:o.actor,t:o.t,at:o.at,pairs});
 }
 const pairs=rows.flatMap(x=>x.pairs),r={seed:d.seed,inputSha256:h(raw),menus:rows.length,pairs:pairs.length,rawGates:pairs.filter(x=>x.rawGate).length,calGates:pairs.filter(x=>x.calGate).length,changedGates:pairs.filter(x=>x.calGate!==x.rawGate).length,changedOrdering:pairs.filter(x=>x.calOrdered!==x.rawOrdered).length,rows};result.push(r);console.log(JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k])=>k!=='rows'))));
}
const total={checks,sites:result.length};for(const k of ['menus','pairs','rawGates','calGates','changedGates','changedOrdering'])total[k]=result.reduce((s,x)=>s+x[k],0);fs.writeFileSync(process.argv[2],JSON.stringify({total,results:result},null,2)+'\n');console.log(JSON.stringify(total));
