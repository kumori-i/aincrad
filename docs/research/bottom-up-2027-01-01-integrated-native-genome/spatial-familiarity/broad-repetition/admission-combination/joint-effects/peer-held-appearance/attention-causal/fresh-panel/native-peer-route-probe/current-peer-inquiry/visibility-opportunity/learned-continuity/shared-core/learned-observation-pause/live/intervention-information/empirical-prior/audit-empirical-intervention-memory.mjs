import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createEmpiricalInterventionMemory as make} from './empirical-intervention-memory.mjs';import {estimateEmpiricalOwnIntervention as estimate,EMPIRICAL_INFORMATION_RULES as R} from './empirical-own-intervention-prior.mjs';
const out=[];let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),scopes=[];eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 for(const port of d.interventionLive)for(const horizon of [120,300]){
  const records=port.records.filter(x=>x.horizon===horizon).map(x=>x.record),queries=port.predictions.filter(x=>x.horizon===horizon),scope=port.scope;
  let prior=[],i=0,current=null,n=0,supported=0;const mem=make(scope,horizon,(_,x)=>x===current?x:null),forecasts=[];
  for(const q of queries){
   while(i<records.length&&records[i].recognizedTick<q.t){const r=records[i++];current=r;eq(mem.receive(r).reason,'retained-own-completed-intervention');current=null;prior.push(r);}
   const query={...scope,t:q.t,source:q.source,action:q.action,context:q.context,observed:true},z=mem.predict(query);
   // Native and replay acquisition use the very same previous paid receipt.
   eq(z.original,q.prediction);eq(z.empirical,estimate(scope,horizon,query,prior.slice(-R.historyLimit),(_,x)=>x));eq(z.authority,false);n++;if(z.empirical.reason==='empirical-own-comparable-estimate')supported++;
   forecasts.push({t:q.t,action:q.action,empirical:z.empirical});
  }
  while(i<records.length){const r=records[i++];current=r;eq(mem.receive(r).reason,'retained-own-completed-intervention');current=null;prior.push(r);}
  eq(mem.inspect().retainedHistory,Math.min(records.length,R.historyLimit));mem.close();eq(mem.inspect().retainedHistory,0);
  scopes.push({scope,horizon,acquired:records.length,queries:n,supported,forecastHash:hash(forecasts)});
 }
 out.push({seed:d.site.ecologySeed,arm:d.pauseArm??'ordinary-baseline',scopes});
}
const report={checks,authority:false,offlineExactReplay:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
