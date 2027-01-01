import fs from 'node:fs';import a from 'node:assert/strict';import {assessLearnedObservationPause as assess} from './learned-observation-pause.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),inc=(o,k)=>o[k]=(o[k]??0)+1;const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f));eq(d.proofDiagnostics.length,0);eq(d.plannedSeconds,1800);eq(d.pauseChoices.length,1);
 const gate=d.pauseChoices[0],p=d.interventionLive.find(x=>same(x.scope,gate.scope)),first=p.records.find(x=>x.horizon===300&&x.record.decisionTick===gate.t&&x.record.action==='wait')?.record;ok(first);
 const rows=[],reasons={},retiredScopes=new Set();let menus=0,otherScope=0,earlierProtected=0;
 for(const r of d.pauseAssessments.filter(x=>x.actor===gate.actor&&x.t>first.recognizedTick)){
  const q=d.peerRouteQueries.find(x=>x.actor===r.actor&&x.t===r.t);ok(q);eq(r.v.scope,q.scope);eq(r.v.protected,true);eq(r.v.base,q.base);
  if(!same(q.scope,gate.scope)){otherScope++;retiredScopes.add(JSON.stringify(q.scope));continue;}
  menus++;if(q.protected)earlierProtected++;
  const v={...r.v,protected:q.protected},z=assess(q.scope,v,(_,x)=>x),prior=p.predictions.find(x=>x.horizon===300&&x.t===r.t);ok(prior);
  inc(reasons,z.reason);
  if(z.reason==='eligible-observation-pause')rows.push({t:r.t,actor:r.actor,passive:z.forecast,actionPrior:prior.wait,base:v.base,context:prior.context,firstContext:first.context,sameCoarse:prior.context.coarse===first.context.coarse});
 }
 const report={seed:d.site.ecologySeed,actor:gate.actor,firstWaitWitness:first.eventOccurred,firstRecognized:first.recognizedTick,laterSameScopeMenus:menus,earlierProtected,subsequentOtherScopeMenus:otherScope,subsequentOtherScopeCount:retiredScopes.size,reasons,eligibleWithNativeProtection:rows};
 out.push(report);
}
const report={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
