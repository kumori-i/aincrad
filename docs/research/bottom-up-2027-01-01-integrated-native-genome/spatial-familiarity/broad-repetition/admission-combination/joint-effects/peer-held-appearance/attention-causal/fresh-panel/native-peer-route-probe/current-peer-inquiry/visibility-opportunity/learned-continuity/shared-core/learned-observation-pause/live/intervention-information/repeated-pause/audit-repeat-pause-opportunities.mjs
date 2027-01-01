import fs from 'node:fs';import a from 'node:assert/strict';import {assessLearnedObservationPause as assess} from './learned-observation-pause.mjs';
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const out=[];
for(let f of process.argv.slice(3)){const d=JSON.parse(fs.readFileSync(f));eq(d.proofDiagnostics.length,0);const gate=d.pauseChoices[0],p=d.interventionLive.find(x=>same(x.scope,gate.scope)),first=p.records.find(x=>x.horizon===300&&x.record.decisionTick===gate.t&&x.record.action==='wait')?.record;ok(first);const rows=[];
 for(const r of d.pauseAssessments.filter(x=>x.actor===gate.actor&&x.t>first.recognizedTick)){
  const q=d.peerRouteQueries.find(x=>x.actor===r.actor&&x.t===r.t);ok(q);eq(q.scope,gate.scope);eq(r.v.protected,true);eq(r.v.base,q.base);
  // Re-run the frozen gate in shadow, with the original actual native rank
  // protection recorded separately; only the lab's once-per-run flag is
  // removed from this diagnostic. No real decision authority.
  const v={...r.v,protected:q.protected},z=assess(q.scope,v,(_,x)=>x),prior=p.predictions.find(x=>x.horizon===300&&x.t===r.t);ok(prior);
  if(z.reason==='eligible-observation-pause')rows.push({t:r.t,actor:r.actor,passive:z.forecast,actionPrior:prior.wait,base:v.base,context:prior.context,firstContext:first.context});
 }
 out.push({seed:d.site.ecologySeed,actor:gate.actor,firstWaitWitness:first.eventOccurred,firstRecognized:first.recognizedTick,laterSameActorMenus:d.pauseAssessments.filter(x=>x.actor===gate.actor&&x.t>first.recognizedTick).length,eligibleWithNativeProtection:rows});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
