import fs from 'node:fs';import a from 'node:assert/strict';import {agencyInquiry} from './agency-inquiry.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const paths=[
 ...['unified-active','unified-shadow'].map(mode=>({cohort:'long-site0',mode,path:'../native-long-life/unified-'+mode+'-0.json'})),
 ...['unified-active','unified-shadow'].map(mode=>({cohort:'enriched-site1',mode,path:'../native-opportunity-enriched/unified-'+mode+'-1.json'})),
 ...[0,1].map(i=>({cohort:'sparse-site'+i,mode:'unified-shadow',path:'../native-unified/unified-unified-shadow-'+i+'.json'}))
];const observations=read('../native-agency-displacement/agency-results.json');let checks=0;const runs=[];
for(const p of paths){const j=read(p.path),cohort=observations.runs.find(r=>r.cohort===p.cohort&&r.mode===p.mode),used=new Map(),stats={},offers=[];
 a(cohort);a.equal(j.menus.length,j.menuBodies.length);checks+=2;
 for(const [i,m] of j.menus.entries()){
  const b=j.menuBodies[i],actor=m.view.actor,key=actor+':'+m.view.epoch,onsets=cohort.actors.find(a=>a.actor===actor)?.episodes.map(e=>({id:e.id,actor:e.actor,epoch:e.epoch,scene:e.scene,observedAt:e.observedAt,begin:e.begin,initialNet:e.initialNet,provenance:e.provenance,cause:e.cause}))??[];
  a.equal(m.t,b.t);a.equal(actor,b.actor);checks+=2;
  if(!used.has(key))used.set(key,new Set());const u=used.get(key),z=agencyInquiry(m,b.body,b.lifecycle,onsets,j.decisions,u,j.intentionEvents);
  inc(stats,z.reason);if(z.reason!=='eligible')continue;
  a(z.signal.observedAt<m.t&&z.signal.actor===actor);a.notEqual(agencyInquiry(m,b.body,b.lifecycle,[],j.decisions,u,j.intentionEvents).reason,'eligible');checks+=2;u.add(z.signal.id);offers.push({t:m.t,actor,body:b.body,incumbent:m.trace.choices[0],...z});
 }
 runs.push({cohort:p.cohort,mode:p.mode,stats,offers});
}
const out={checks,runs,gates:runs.reduce((n,r)=>n+r.offers.length,0)};fs.writeFileSync('inquiry-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
