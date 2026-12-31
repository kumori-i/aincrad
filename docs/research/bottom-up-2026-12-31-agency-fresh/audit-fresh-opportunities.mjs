import fs from 'node:fs';import a from 'node:assert/strict';import {agencyInquiry} from './shadow/agency-inquiry.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
let checks=0;const sites=[];
for(const i of [0,1]){
 const p='shadow/unified-unified-shadow-'+i+'.json';if(!fs.existsSync(p)){sites.push({i,status:'pending'});continue;}
 const j=read(p),counts={},used=new Map(),offers=[];
 a.equal(j.menus.length,j.menuBodies.length);checks++;
 for(const [k,m] of j.menus.entries()){
  const b=j.menuBodies[k],actor=m.view.actor;
  a.equal(b.t,m.t);a.equal(b.actor,actor);checks+=2;
  const sc=j.rows.filter(x=>x.actorId===actor&&x.row.token.epoch===m.view.epoch&&x.t<=m.t).at(-1)?.row.token.session,key=JSON.stringify([actor,sc,m.view.epoch]);
  if(!used.has(key))used.set(key,new Set());const u=used.get(key);
  const onsets=j.agencyOnsets.filter(e=>e.actor===actor&&e.epoch===m.view.epoch&&e.session===sc);
  const z=agencyInquiry(m,b.body,b.lifecycle,onsets,j.decisions,u,j.intentionEvents);inc(counts,z.reason);
  if(z.reason==='eligible'){a.notEqual(agencyInquiry(m,b.body,b.lifecycle,[],j.decisions,u,j.intentionEvents).reason,'eligible');checks++;u.add(z.signal.id);offers.push({t:m.t,actor,offer:z});}
 }
 a.deepEqual(offers,j.agencyOffers.map(o=>({t:o.t,actor:o.actor,offer:o.offer})));checks++;
 sites.push({i,status:'audited',counts,offers:offers.length});
}
const report={checks,sites};fs.writeFileSync('fresh-opportunity-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
