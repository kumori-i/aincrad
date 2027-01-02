// Before acting, a conditional paid-cost forecast and an independently
// learned tentative completion likelihood describe different evidence.
// This is a read-only comparison of actual available candidate pairs.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createPrivatePlanFeasibility} from './private-plan-feasibility.mjs';
const all=JSON.parse(fs.readFileSync(process.argv[3])),hash=b=>createHash('sha256').update(b).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let checks=0;const ok=v=>{a.ok(v);checks++;},results=[];
const H=12,delta=.20,minAlternative=.60;
for(const file of process.argv.slice(4)){
 const raw=fs.readFileSync(file),d=JSON.parse(file.endsWith('.gz')?zlib.gunzipSync(raw):raw),seed=d.seed??d.site.ecologySeed,prior=all.sites.find(s=>s.seed===seed);ok(prior);
 const models=new Map(),key=x=>JSON.stringify([x.actor,x.session,x.epoch,x.scene]),get=e=>{const k=key(e);if(!models.has(k)){let permit=null;const m=createPrivatePlanFeasibility({actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene},(_,v)=>v===permit?v:null);models.set(k,{m,receive(v){permit=v;try{return m.receive(v);}finally{permit=null;}}});}return models.get(k);};
 if(!(d.routeOffers??d.offerProofs).some(o=>o.forecasts.some(f=>f?.segments?.some(s=>Number.isFinite(s.estimate?.completionFraction)))))throw Error('full conditional forecast features unavailable; reconstruct raw shadow');
 const ledger=prior.rows.map(x=>x.e).sort((a,b)=>a.completedAt-b.completedAt),rows=[];let p=0;
 for(const o of (d.routeOffers??d.offerProofs).slice().sort((a,b)=>(a.at??a.query.at)-(b.at??b.query.at))){
  const at=o.at??o.query.at;
  while(p<ledger.length&&ledger[p].completedAt<at){ok(get(ledger[p]).receive(ledger[p]).reason==='retained-own-plan-outcome');p++;}
  const q=o.query,m=get(q).m,body=o.body,safe=!['urgent','distressed'].includes(body.overall)&&!['winded','exhausted'].includes(body.stamina)&&body.energy!=='depleted'&&!['hurting','severe'].includes(body.pain)&&!body.thermal.startsWith('dangerously');
  if(!safe||(o.ordinaryRouteResult??o.result).reason==='preserve-recent-personal-progress')continue;
  const probs=q.options.map((x,i)=>{const f=o.forecasts[i],s=f.segments?.filter(x=>x.length>0)??[],estimatedPaidSeconds=f.estimatedPaidSeconds;if(!Number.isFinite(estimatedPaidSeconds)||estimatedPaidSeconds<=0||!s.length||s.some(x=>!Number.isFinite(x.estimate?.completionFraction)))return null;const p=x.observedPlan,context=JSON.stringify([p.motor,p.ground,p.waypoints[0]?.terrain??null]),weakestFraction=Math.min(...s.map(x=>x.estimate.completionFraction)),z=m.read({actor:q.actor,session:q.session,epoch:q.epoch,scene:q.scene,context,at:q.at,estimatedPaidSeconds,weakestFraction,horizon:H});for(const id of z.events??[]){const e=m.inspect().find(v=>v.event===id);ok(e&&e.completedAt<q.at&&key(e)===key(q));}return {prob:z.probability,details:z,estimate:estimatedPaidSeconds,weakestFraction,context};});
  const base=probs[0];if(!Number.isFinite(base?.prob))continue;const pairs=[];
  for(let i=1;i<q.options.length;i++){const a=q.options[i],b=q.options[0],v=probs[i];if(!same(a.action,b.action)||same(a.path[0],b.path[0])||!Number.isFinite(v?.prob))continue;
   const rawGate=v.estimate<=H&&v.estimate/base.estimate<=.75,veto=rawGate&&base.prob-v.prob>=delta-1e-9,confidenceOnly=!rawGate&&v.estimate<=H&&v.prob>=minAlternative&&v.prob-base.prob>=delta-1e-9;
   pairs.push({i,base,alt:v,rawGate,veto,confidenceOnly});
  }if(pairs.length)rows.push({actor:o.actor,site:seed,t:o.t,at,pairs});
 }
 const pairs=rows.flatMap(x=>x.pairs),r={seed,inputSha256:hash(raw),menus:rows.length,pairs:pairs.length,rawGates:pairs.filter(x=>x.rawGate).length,vetoed:pairs.filter(x=>x.veto).length,confidenceOnly:pairs.filter(x=>x.confidenceOnly).length,rows};results.push(r);console.log(JSON.stringify({...r,rows:undefined}));
}
const total={checks,sites:results.length};for(const k of ['menus','pairs','rawGates','vetoed','confidenceOnly'])total[k]=results.reduce((s,x)=>s+x[k],0);fs.writeFileSync(process.argv[2],JSON.stringify({total,results},null,2)+'\n');console.log(JSON.stringify(total));
