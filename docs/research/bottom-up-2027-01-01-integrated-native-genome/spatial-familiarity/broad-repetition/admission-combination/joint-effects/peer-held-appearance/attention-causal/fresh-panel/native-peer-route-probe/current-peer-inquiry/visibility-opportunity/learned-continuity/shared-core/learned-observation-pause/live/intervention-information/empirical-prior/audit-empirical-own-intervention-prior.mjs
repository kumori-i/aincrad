import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {estimateEmpiricalOwnIntervention as estimate,EMPIRICAL_INFORMATION_RULES as R} from './empirical-own-intervention-prior.mjs';
const out=[];let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),keys=['oldGeneral','oldCoarse','oldSpecific','empiricalGeneral','empiricalCoarse','empiricalSpecific','personalPooled','noWitness'];
const aggregate={120:{evaluated:0,witnessed:0,errors:Object.fromEntries(keys.map(k=>[k,0]))},300:{evaluated:0,witnessed:0,errors:Object.fromEntries(keys.map(k=>[k,0]))}};
for(let i=3;i<process.argv.length;i+=2){const d=JSON.parse(fs.readFileSync(process.argv[i])),proof=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(d.site.ecologySeed,proof.seed);ok(proof.identicalExistingSensoryMemories);eq(d.proofDiagnostics.length,0);const scopes=[];
 for(const port of d.interventionLive)for(const horizon of [120,300]){
  const rows=port.records.filter(x=>x.horizon===horizon).map(x=>x.record),qs=port.predictions.filter(x=>x.horizon===horizon),counts={complete:rows.length,abstain:0,evaluated:0,witnessed:0,newContext:0,historyTruncations:0,missingQuery:0},errors=Object.fromEntries(keys.map(k=>[k,0])),forecasts=[];
  const saved=proof.scopes.find(x=>x.scope.actor===port.scope.actor&&x.horizon===horizon);
  ok(saved);eq(saved.counts.complete,rows.length);
  for(const r of rows){const q=qs.find(x=>x.t===r.decisionTick&&x.action===r.action);if(!q){counts.missingQuery++;continue;}eq(q.context,r.context);eq(q.source,r.source);const earlier=rows.filter(x=>x.recognizedTick<q.t),h=earlier.slice(-R.historyLimit);if(h.length<earlier.length)counts.historyTruncations++;
   const z=estimate(port.scope,horizon,{...port.scope,t:q.t,action:q.action,source:q.source,context:q.context,observed:true},h,(_,x)=>x);
   if(z.reason==='no-comparable-prior-own-action'){counts.abstain++;continue;}
   eq(z.reason,'empirical-own-comparable-estimate');eq(z.authority,false);ok(h.length>0);ok(h.every(x=>x.recognizedTick<q.t));
   eq(q.prediction.reason,'own-intervention-information-estimate');ok(q.prediction.actionSupport>=z.general.count);
   const y=Number(r.eventOccurred),p={oldGeneral:q.prediction.general.p,oldCoarse:q.prediction.coarse.p,oldSpecific:q.prediction.specific.p,empiricalGeneral:z.general.p,empiricalCoarse:z.coarse.p,empiricalSpecific:z.specific.p,personalPooled:z.pooled.p,noWitness:0};
   counts.evaluated++;counts.witnessed+=y;if(z.coarse.count===0)counts.newContext++;
   for(const k of keys){ok(Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1);errors[k]+=(p[k]-y)**2;}
   forecasts.push({t:q.t,recognition:r.recognizedTick,action:q.action,source:q.source,context:q.context,witnessed:r.eventOccurred,earlier:earlier.length,own:z.general.count,other:z.other.count,p});
  }
  eq(counts.missingQuery,0);eq(counts.evaluated+counts.abstain,counts.complete);
  const brier=Object.fromEntries(keys.map(k=>[k,counts.evaluated?errors[k]/counts.evaluated:null]));
  const g=aggregate[horizon];g.evaluated+=counts.evaluated;g.witnessed+=counts.witnessed;for(const k of keys)g.errors[k]+=errors[k];
  scopes.push({actor:port.scope.actor,horizon,counts,brier,forecastHash:hash(forecasts),forecasts});
 }
 out.push({seed:d.site.ecologySeed,arm:d.pauseArm??'ordinary-baseline',scopes});
}
for(const g of Object.values(aggregate))g.brier=Object.fromEntries(keys.map(k=>[k,g.evaluated?g.errors[k]/g.evaluated:null]));
const report={checks,authority:false,analysisOnly:true,out,aggregate};fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({checks,aggregate,sites:out.map(x=>({seed:x.seed,scopes:x.scopes.map(y=>({actor:y.actor,horizon:y.horizon,counts:y.counts,brier:y.brier}))}))}));
