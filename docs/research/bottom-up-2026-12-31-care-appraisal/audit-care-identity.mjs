import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {expectOutputCue} from './output-cue-expectation.mjs';
import {appraiseCareAlternatives} from './care-appraisal.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const fields=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','chainEnded','intentionEvents','proposals','waterEndpoints','waterFeedback','proofDiagnostics','contacts','hypotheses','moves','final','chainStats','learnerStats'];
const out={checks:0,runs:[]};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function normalizeFinal(value){
 const f=structuredClone(value),ids=[];
 for(const n of f){const m=n.discovery?.changeMemory;a(m&&uuid.test(m.worldId)&&m.ownerId===n.id);ids.push(m.worldId);m.worldId='fresh-world-identity';out.checks++}
 a.equal(new Set(ids).size,1);out.checks++;return f;
}
for(const law of ['apple','berry']){
 const base=read('../native-body-variation/'+law+'-law/unified-unified-shadow-0.json'),p=law+'-law/unified-unified-shadow-0.json';
 if(!fs.existsSync(p)){out.runs.push({law,status:'pending'});continue}
 const j=read(p);a.equal(j.seconds,480);a.deepEqual(j.site,base.site);out.checks+=2;
 const hashes={};for(const f of fields){const x=f==='final'?normalizeFinal(j[f]):j[f],y=f==='final'?normalizeFinal(base[f]):base[f];a.deepEqual(x,y,law+' '+f);hashes[f]=hash(x);out.checks++;}
 const stats={},inc=k=>stats[k]=(stats[k]??0)+1,cases=[];
 for(const c of j.careChoices){
  inc('ordinary-known-held-choices');
  const d=j.decisions.find(d=>d.t===c.t&&d.actor===c.actor);
  a(d);a.equal(c.trace.feasible[0],c.trace.selected);a.equal(c.trace.selected,d.action.targetId);a.equal(d.action.type,'sample');a.equal(d.need,'food');out.checks+=5;
  inc('menu-size:'+c.trace.feasible.length);inc('result:'+c.result.reason);
  if(c.scope&&c.candidates.every(Boolean)){
   const q={scope:c.scope,scene:c.scene,at:c.at,body:c.trace.body,choices:c.candidates,selected:0,records:c.prior,sequenceActive:c.trace.sequenceActive};
   const r=appraiseCareAlternatives(q);a.deepEqual(r,c.result);out.checks++;
   if(r.reason==='eligible'){a.notEqual(appraiseCareAlternatives({...q,records:[]}).reason,'eligible');out.checks++;}
  }
  // Read-only: count incumbent concern even when no second feasible candidate exists.
  const pick=c.candidates[0],hypothesis=c.scope&&pick?expectOutputCue({...c.scope,scene:c.scene,at:c.at,sourceTarget:pick.sourceTarget,outputTarget:pick.outputTarget,outputCue:pick.outputCue},c.prior):null;
  if(hypothesis?.harmSources){inc('incumbent:'+hypothesis.status);if(c.trace.feasible.length===1)inc('concern-without-alternative');}
  if(c.result.reason==='eligible'||hypothesis?.harmSources||c.trace.feasible.length>1)cases.push({t:c.t,actor:c.actor,trace:c.trace,candidates:c.candidates,hypothesis,result:c.result});
 }
 out.runs.push({law,status:'exact-parity',stats,cases,inputHash:hash(hashes)});
}
fs.writeFileSync('care-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks:out.checks,runs:out.runs.map(r=>({...r,cases:r.cases?.length}))},null,2));
