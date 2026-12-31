import fs from 'node:fs';import a from 'node:assert/strict';import {createNativeGeneralPrefixPort} from './native-general-prefix-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),j=read(process.argv[2]??'../native/unified-unified-shadow-0.json'),audit=read(process.argv[3]??'prefix-general-results.json');
const ports=new Map(),prefix=[];let checks=0;
for(const actor of ['aster','mira']){const t=j.rows.find(x=>x.actorId===actor).row.token;ports.set(actor,createNativeGeneralPrefixPort({actor,session:t.session,epoch:t.epoch}));}
const events=j.contacts.filter(c=>['grasp','pull','strike'].includes(c.request.type)).sort((a,b)=>a.endTick-b.endTick||a.completion.eventId-b.completion.eventId);let n=0;
for(const f of j.frames){
 while(n<events.length&&events[n].endTick<=f.t){const c=events[n++];a(ports.get(c.actorId).contact(c));checks++;}
 const r=ports.get(f.actor).frame(f);a(r);checks++;prefix.push(...r.prefixQueries);
}
const map=new Map(prefix.map(q=>[q.actor+':'+q.t,q]));
let comparable=0;
for(const r of audit.rows)for(const o of r.observations){const z=map.get(r.actor+':'+o.t);a(z);a.equal(z.peer,r.peer);a.deepEqual(z.all,o.all);a.deepEqual(z.directed,o.directed);checks+=4;comparable++;}
const counts={};for(const r of prefix){const k=r.all.label??'unknown';counts[k]=(counts[k]??0)+1;}
for(const p of ports.values())p.close();
const result={checks,comparable,total:prefix.length,counts,prefix};fs.writeFileSync(process.argv[4]??'general-port-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,prefix:undefined},null,2));
