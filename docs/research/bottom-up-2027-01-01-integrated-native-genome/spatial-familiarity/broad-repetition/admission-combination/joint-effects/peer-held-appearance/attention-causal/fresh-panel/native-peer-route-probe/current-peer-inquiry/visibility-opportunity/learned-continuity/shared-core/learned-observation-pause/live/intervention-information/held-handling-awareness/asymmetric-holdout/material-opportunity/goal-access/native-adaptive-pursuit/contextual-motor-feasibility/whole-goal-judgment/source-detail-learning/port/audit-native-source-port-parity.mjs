import fs from 'node:fs';import a from 'node:assert/strict';import {createNativeSourceOutputPort} from './native-source-output-port.mjs';
const proof=JSON.parse(fs.readFileSync(process.argv[3])),all=[];let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++;};
for(const file of process.argv.slice(4)){
 const d=JSON.parse(fs.readFileSync(file)),p=proof.lives.find(x=>x.seed===d.site.ecologySeed);ok(p);const scopes=new Map(),get=e=>{const k=JSON.stringify([e.actor,e.session,e.epoch,e.scene]);if(!scopes.has(k))scopes.set(k,createNativeSourceOutputPort({actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene}));return scopes.get(k);};
 const events=p.rows.flatMap(r=>[{r,at:r.e.startedAt,kind:'query'},{r,at:r.e.completedAt,kind:'record'}]).sort((a,b)=>a.at-b.at||Number(a.kind==='record')-Number(b.kind==='record'));
 for(const {r,at,kind} of events){const e=r.e,m=get(e);if(kind==='query'){eq(m.read({actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene,source:e.source,sourceCue:e.sourceCue,detail:e.detail,motor:e.motor,at}),r.prediction);}else{const c=d.contacts.find(c=>c.actorId===e.actor&&String(c.completion.eventId)===e.event&&c.begin.token.session===e.session&&c.begin.token.epoch===e.epoch);ok(c);eq(m.record(c).reason,'retained-own-source-output');eq(m.inspect().at(-1),e);}}
 for(const scope of scopes.values()){const r=scope.inspect().at(-1);scope.close();eq(scope.inspect(),[]);if(r)eq(scope.read({...r,at:r.completedAt+1}).reason,'invalid-query');}
 all.push({seed:d.site.ecologySeed,queries:p.rows.length});console.log(JSON.stringify(all.at(-1)));
}
const result={checks,sites:all};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,lives:all.length}));
