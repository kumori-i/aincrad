import fs from 'node:fs';
import a from 'node:assert/strict';
import {createPeerCustodyMemory,PEER_CUSTODY_RULES} from './peer-custody-memory.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),expected=read('state-results.json');
let retained=0,checks=0,peak=0;
for(const r of expected.runs){
 const j=read('../'+r.dir+'/shadow-'+r.i+'.json'),actual=[];
 for(const [actor,frames] of Object.entries(Object.groupBy(j.frames,f=>f.actor))){
  const mem=createPeerCustodyMemory(actor),own=j.contacts.filter(c=>c.actorId===actor);
  for(let i=0;i<frames.length;i++){
   const f=frames[i],before=frames[i-1],overlap=before?own.filter(c=>c.t<=f.t&&c.endTick>before.t).map(c=>c.request.targetId):[];
   const h=mem.step(f,overlap);
   if(h.reason==='visible-custody-transition'){actual.push(h);retained++;}
   const rs=mem.inspect();peak=Math.max(peak,rs.length);
   a(rs.length<=PEER_CUSTODY_RULES.limit&&rs.every(z=>z.observer===actor&&z.epoch===f.epoch&&z.scene===f.scene&&z.t<=f.t&&f.t-z.t<=PEER_CUSTODY_RULES.ttlTicks&&z.motor===null&&z.provenance==='tentative-observation'));
   a.deepEqual(mem.available(f,f.t),rs.filter(z=>z.t<f.t));checks++;
  }
 }
 a.deepEqual(actual,r.rows.map(x=>x.hypothesis));
}
console.log(JSON.stringify({retained,checks,peak}));
