// Chronological independently attested forecasts of an actor's future
// own-inventory acquisition. Identical portable core, different world
// port: keep original strict typed outcomes separate; compare additional
// direct new-custody evidence without allowing it to change behavior.
import fs from 'node:fs';import a from 'node:assert/strict';import {fromStart} from './native-prediction-port.mjs';import {createGeneralSpecificPredictor} from './general-specific.mjs';import {attestCustodyConsequence,CUSTODY_EFFECTS} from './native-own-custody-consequence.mjs';
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),key=JSON.stringify;
const brier=(p,idx)=>p.reduce((s,x,i)=>s+(x-(i===idx?1:0))**2,0)/p.length;
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const models=new Map(),counts={},rows=[],inc=k=>counts[k]=(counts[k]??0)+1;
 const ordered=[...d.contacts].sort((a,b)=>a.endTick-b.endTick||a.t-b.t||a.actorId.localeCompare(b.actorId));
 for(const c of ordered){
  const q=fromStart({actorId:c.actorId,begin:c.begin,dispatch:c.dispatch,request:c.request,start:c.start});
  if(!q){inc('unknown-start');continue;}
  const k=key([q.actor,q.session,q.epoch]),prior=models.get(k)??{
   narrow:createGeneralSpecificPredictor(q.actor,q.session,q.epoch,CUSTODY_EFFECTS,(actor,x)=>attestCustodyConsequence(actor,x,{coarseOutput:false})),
   expanded:createGeneralSpecificPredictor(q.actor,q.session,q.epoch,CUSTODY_EFFECTS,(actor,x)=>attestCustodyConsequence(actor,x))};
  models.set(k,prior);
  const forecastN=prior.narrow.predict(q),forecastE=prior.expanded.predict(q);ok(forecastN&&forecastE);
  // Validate all forecast records are earlier own distinct source experiences.
  for(const [m,f] of [[prior.narrow,forecastN],[prior.expanded,forecastE]]){
   const retained=m.inspect();for(const id of [...f.hierarchical.specificEvents,...f.hierarchical.otherEvents]){
    const r=retained.find(r=>r.event===id);ok(r&&r.actor===q.actor&&r.session===q.session&&r.epoch===q.epoch&&r.scene===q.scene&&r.target!==q.target&&r.motor===q.motor&&r.sequence<q.sequence&&r.at<q.at);
   }
   ok(Math.abs(f.hierarchical.probabilities.reduce((s,x)=>s+x,0)-1)<1e-8);
  }
  const actual=attestCustodyConsequence(q.actor,c),strict=attestCustodyConsequence(q.actor,c,{coarseOutput:false});
  if(strict){ok(actual);eq(strict,actual);}
  const learnedN=prior.narrow.receive(c),learnedE=prior.expanded.receive(c);
  if(strict)eq(learnedN,strict);else eq(learnedN,null);
  if(actual)eq(learnedE,actual);else eq(learnedE,null);
  if(!actual){inc('unknown-outcome');continue;}
  inc(actual.effect);inc(actual.provenance);
  if(!strict)inc('expanded-only');
  const idx=CUSTODY_EFFECTS.indexOf(actual.effect);ok(idx>=0);
  rows.push({actor:q.actor,session:q.session,epoch:q.epoch,at:q.at,target:q.target,motor:q.motor,cue:q.cue,event:actual.event,effect:actual.effect,provenance:actual.provenance,output:actual.output,strictPhysicalEffect:actual.strictPhysicalEffect,
   priorStrict:forecastN.hierarchical,priorExpanded:forecastE.hierarchical,changed:!same(forecastN.hierarchical.probabilities,forecastE.hierarchical.probabilities),scores:{uniform:.25,strict:brier(forecastN.hierarchical.probabilities,idx),expanded:brier(forecastE.hierarchical.probabilities,idx)}});
 }
 const score=r=>r.length?{count:r.length,uniform:r.reduce((s,x)=>s+x.scores.uniform,0)/r.length,strict:r.reduce((s,x)=>s+x.scores.strict,0)/r.length,expanded:r.reduce((s,x)=>s+x.scores.expanded,0)/r.length}:null;
 out.push({seed:d.site.ecologySeed,arm:d.jointArm??d.noveltyArm??null,seconds:d.seconds,counts,scores:score(rows),differentForecastScores:score(rows.filter(r=>r.changed)),rows});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,endpoint:'direct own observed custody gain; not quantitative detachment or bodily benefit',out},null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({rows,...r})=>r)}));
