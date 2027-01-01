import fs from 'node:fs';import a from 'node:assert/strict';import {directedInquiry} from './directed-inquiry.mjs';
const paths={seed0:'../native-seeded-habitat/fresh/seeded-admission-withheld-0.json',seed1:'../native-seeded-habitat/fresh/seeded-admission-withheld-1.json',long:'../native-seeded-long/fresh/seeded-long-0.json'},read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k)=>o[k]=(o[k]??0)+1,key=x=>JSON.stringify(x),modes=process.argv.slice(2);
if(!modes.length)modes.push('seed0','seed1','long');const earlier=read('directed-social-seed0-seed1.json').results,later=read('directed-social-long.json').results;let checks=0,results={};
for(const mode of modes){
 const j=read(paths[mode]),obs=(mode==='long'?later:earlier)[mode].changes.map(({truth,nextOwnAction,nextOwnRecognizedMotor,...rest})=>rest),cutoff=mode==='long'?480*60:-1,counts={},gates=[],blocked=[];
 const byMenu=new Map(j.rows.filter(x=>x.row.kind==='request').map(x=>[key([x.actorId,x.t]),x.row.token]));
 for(const [i,m] of j.menus.entries()){
  const b=j.menuBodies[i];a.equal(m.t,b.t);a.equal(m.view.actor,b.actor);checks+=2;if(m.t<=cutoff)continue;
  if(j.proposals.some(p=>p.t===m.t&&p.actor===m.view.actor)||j.agencyOffers.some(p=>p.t===m.t&&p.actor===m.view.actor)){inc(counts,'existing-priority');continue;}
  const token=byMenu.get(key([m.view.actor,m.t]));if(!token){inc(counts,'no-native-request');continue;}
  const scope={actor:m.view.actor,epoch:m.view.epoch,scene:m.view.scene,session:token.session},q=directedInquiry({...m,body:b.body,lifecycle:b.lifecycle},scope,obs,j.decisions);inc(counts,q.reason);
  if(q.reason==='motor-unavailable-hands-full')blocked.push({t:m.t,actor:scope.actor,source:m.actual.targetId,inventory:m.view.inventory.length});
  if(q.reason==='eligible'){a(q.hypothesis.t<m.t);a(!('truth' in q.hypothesis));a.deepEqual(m.actual,m.trace.choices[0].action);checks+=3;gates.push({t:m.t,actor:scope.actor,at:m.at,scope,body:b.body,proposal:q});}
 }
 results[mode]={cutoff,counts,gates,blocked,observations:obs.length};
}
const out={checks,results};fs.writeFileSync('directed-inquiry-'+modes.join('-')+'.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,results:Object.fromEntries(Object.entries(results).map(([k,v])=>[k,{counts:v.counts,gates:v.gates.length,blocked:v.blocked,first:v.gates[0]}]))},null,2));
