import fs from 'node:fs';import a from 'node:assert/strict';import {createNativeRadialPort} from './live-radial/native-radial-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),j=read('native/unified-unified-shadow-0.json'),r=read('radial/radial-results.json'),p=read('prefix/prefix-results.json');
const ports=new Map(),full=[],prefix=[],learned=[];let checks=0;
for(const actor of ['aster','mira']){
 const t=j.rows.find(x=>x.actorId===actor).row.token,port=createNativeRadialPort({actor,session:t.session,epoch:t.epoch});
 const other=j.contacts.find(c=>c.actorId!==actor&&['grasp','pull','strike'].includes(c.request.type));a.equal(port.contact(other),false);checks++;
 ports.set(actor,port);
}
const events=j.contacts.filter(c=>['grasp','pull','strike'].includes(c.request.type)).sort((a,b)=>a.endTick-b.endTick||a.completion.eventId-b.completion.eventId);let n=0;
for(const f of j.frames){
 while(n<events.length&&events[n].endTick<=f.t){const c=events[n++];a(ports.get(c.actorId).contact(c));checks++;}
 const z=ports.get(f.actor).frame(f);a(z);checks++;full.push(...z.fullQueries);prefix.push(...z.prefixQueries);learned.push(...z.learned);
}
const sorted=x=>[...x].sort((a,b)=>a.t-b.t||a.actor.localeCompare(b.actor));
const expectedFull=r.rows.map(x=>({actor:x.actor,peer:x.peer,scene:'valley',t:x.end,begin:x.begin,all:x.all,directed:x.directed}));
const expectedPrefix=p.rows.flatMap(x=>x.observations.map(o=>({actor:x.actor,peer:x.peer,scene:'valley',t:o.t,begin:x.begin,observedFirst:x.observedFirst,all:o.all,directed:o.directed})));
a.deepEqual(sorted(full),sorted(expectedFull));a.deepEqual(sorted(prefix),sorted(expectedPrefix));checks+=2;
const result={checks,fullQueries:full.length,prefixQueries:prefix.length,learned:learned.length,stats:[...ports].map(([actor,p])=>({actor,stats:p.stats()}))};
for(const port of ports.values()){port.close();a.deepEqual(port.inspect(),{full:[],prefix:[]});checks++;}
fs.writeFileSync('radial-port-replay-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
