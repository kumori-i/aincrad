import fs from 'node:fs';import a from 'node:assert/strict';import {outcomes,attest} from './native-prediction-port.mjs';import {tentativeSocialExpectation} from './social-expectation.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n,brier=(p,k)=>p.reduce((s,x,i)=>s+(x-Number(i===k))**2,0);
const paths={'mixed-calibration':i=>'../native-body-live/extended-shadow-'+i+'.json','original-fresh':i=>'../native-body-live/fresh-intent-withheld-'+i+'.json','repaired-host':i=>'../native-boundary-repair/fresh-intent-withheld-'+i+'.json','unified-sparse':i=>'../native-unified/unified-unified-shadow-'+i+'.json','unified-enriched':i=>'../native-opportunity-enriched/unified-unified-shadow-'+i+'.json'};
const dataset=read('peer-stable-results.json'),runs=[];let checks=0;
for(const row of dataset.runs){
 const {cohort,i}=row;if(row.status!=='audited'){runs.push({cohort,i,status:row.status});continue}
 const signals=row.observations.map(o=>o.observation),j=read(paths[cohort](i)),stats={},cases=[];
 for(const f of j.forecasts){
  const q=f.query,own=f.prediction,z=tentativeSocialExpectation(q,f.t,own,outcomes,signals);a(z);checks++;
  if(!z.weight)continue;
  const blank=tentativeSocialExpectation(q,f.t,own,outcomes,[]);a.deepEqual(blank.probabilities,own.hierarchical.probabilities);checks++;
  a(z.sources.every(s=>s.at<q.at&&s.t<f.t&&s.observer===q.actor&&s.source!==q.target));checks++;
  inc(stats,'matchedQueries');const c=j.contacts.find(c=>JSON.stringify(c.completion.token)===JSON.stringify(f.token)),r=c?attest(q.actor,c):null;
  if(!r){inc(stats,'unknown');cases.push({t:f.t,actor:q.actor,target:q.target,cue:q.cue,motor:q.motor,weight:z.weight,actual:'unknown'});continue;}
  const k=outcomes.indexOf(r.effect),before=own.hierarchical.probabilities[k],after=z.probabilities[k],diff=Math.log(after/before);
  inc(stats,'scored');inc(stats,diff>1e-12?'better':diff< -1e-12?'worse':'tie');inc(stats,'logLossOwn',-Math.log(before));inc(stats,'logLossSocial',-Math.log(after));inc(stats,'brierOwn',brier(own.hierarchical.probabilities,k));inc(stats,'brierSocial',brier(z.probabilities,k));
  if(!z.ownSpecificCount){inc(stats,'noOwnSpecific');inc(stats,'noOwnSpecific:'+(diff>1e-12?'better':diff< -1e-12?'worse':'tie'));}
  cases.push({t:f.t,actor:q.actor,target:q.target,cue:q.cue,motor:q.motor,actual:r.effect,before,after,weight:z.weight,ownSpecificCount:z.ownSpecificCount,sources:z.sources.map(s=>({t:s.t,source:s.source,peer:s.peer}))});
 }
 runs.push({cohort,i,status:'audited',stats,cases});
}
const total={};for(const r of runs.filter(r=>r.status==='audited'))for(const [k,v] of Object.entries(r.stats))inc(total,k,v);
const r={checks,total,runs};fs.writeFileSync('social-expectation-results.json',JSON.stringify(r,null,2)+'\n');
console.log(JSON.stringify({checks,total,runs:runs.map(x=>({cohort:x.cohort,i:x.i,status:x.status,stats:x.stats,cases:x.cases?.length}))},null,2));
