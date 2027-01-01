import fs from 'node:fs';import a from 'node:assert/strict';import {ambientInquiry} from './ambient-change.mjs';import {createAmbientChangeMemory} from './ambient-change-memory.mjs';
const paths={seed0:'../native-seeded-habitat/fresh/seeded-admission-withheld-0.json',seed1:'../native-seeded-habitat/fresh/seeded-admission-withheld-1.json',long:'../native-seeded-long/fresh/seeded-long-0.json'},modes=process.argv.slice(2),inc=(o,k)=>o[k]=(o[k]??0)+1,key=x=>JSON.stringify(x);
if(!modes.length)modes.push('seed0','seed1','long');let checks=0,results={};
for(const mode of modes){
 const j=JSON.parse(fs.readFileSync(paths[mode])),cutoff=mode==='long'?480*60:-1,models=new Map(),counts={},records=[],gates=[],bodyByMenu=new Map(j.menuBodies.map(b=>[key([b.actor,b.t]),b]));
 const events=[...j.frames.map(f=>({t:f.t,kind:'frame',f})),...j.menus.map(m=>({t:m.t,kind:'menu',m}))].sort((a,b)=>a.t-b.t||((a.kind==='menu'?0:1)-(b.kind==='menu'?0:1)));
 const ownRows=j.decisions.filter(d=>d.action.targetId).map(d=>({actor:d.actor,epoch:d.epoch,source:d.action.targetId,t:d.t,end:d.t}));
 const active=new Map();for(const x of j.rows){const r=x.row,k=key(r.token);if(r.kind==='dispatch-return'&&r.admitted&&r.normalizedRequest?.targetId){const z={actor:x.actorId,epoch:r.token.epoch,source:r.normalizedRequest.targetId,t:x.t,end:Infinity};active.set(k,z);ownRows.push(z);}if(['completion','censored'].includes(r.kind)&&active.has(k)){active.get(k).end=x.t;active.delete(k);}}
 for(const e of events){
  const f=e.f,m=e.m,s=f?{actor:f.actor,epoch:f.epoch,scene:f.scene}:{actor:m.view.actor,epoch:m.view.epoch,scene:m.view.scene},id=key(s);if(!models.has(id))models.set(id,createAmbientChangeMemory(s));const mdl=models.get(id);
  if(f){
   const own=ownRows.filter(x=>x.actor===s.actor&&x.epoch===s.epoch&&x.t<=f.t&&x.end>=f.t-15).map(x=>x.source);
   const rs=mdl.frame(f,own);for(const r of rs){a.equal(r.cause,'unknown');a.equal(r.before-r.after,1);a(!own.includes(r.source));checks+=3;if(r.t>cutoff)records.push(r);}continue;
  }
  if(m.t<=cutoff)continue;
  const b=bodyByMenu.get(key([s.actor,m.t]));a(b);checks++;
  if(j.proposals.some(p=>p.t===m.t&&p.actor===s.actor)||j.agencyOffers.some(p=>p.t===m.t&&p.actor===s.actor)){inc(counts,'existing-priority');continue;}
  const q=ambientInquiry({...m,body:b.body,lifecycle:b.lifecycle},s,mdl.inspect(),j.decisions);inc(counts,q.reason);
  if(q.reason==='eligible'){a(q.prior.every(r=>r.t<m.t));a.deepEqual(m.actual,m.trace.choices[0].action);checks+=2;gates.push({t:m.t,actor:s.actor,at:m.at,scope:s,proposal:q});}
 }
 const prompted=records.map(r=>{const d=j.decisions.find(d=>d.actor===r.actor&&d.epoch===r.epoch&&d.t>r.t&&d.action.targetId===r.source&&['inspect_object','strike','pull','grasp','catch'].includes(d.action.type));return {r,nextOwnContact:d??null,delay:d?d.at-r.at:null};});
 results[mode]={cutoff,counts,observations:records,associatedLaterContacts:prompted,gates};
}
const out={checks,results};fs.writeFileSync('ambient-portable-'+modes.join('-')+'.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,results:Object.fromEntries(Object.entries(results).map(([k,v])=>[k,{counts:v.counts,observations:v.observations.length,associatedLaterContacts:v.associatedLaterContacts.filter(x=>x.nextOwnContact).length,gates:v.gates.length,first:v.gates[0]}]))},null,2));
