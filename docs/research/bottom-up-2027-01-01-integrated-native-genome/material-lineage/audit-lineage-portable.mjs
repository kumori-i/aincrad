import fs from 'node:fs';import a from 'node:assert/strict';import {createInterruptedLineageMemory} from './interrupted-lineage-memory.mjs';
const j=JSON.parse(fs.readFileSync('lineage-results.json')),byScope=new Map(),key=x=>JSON.stringify([x.actor,x.session,x.epoch,x.scene]);let checks=0;const records=[];
const events=j.qualified.flatMap(x=>x.feedback.map(f=>({...x,feedback:f}))).sort((a,b)=>a.feedback.recognizedAt-b.feedback.recognizedAt);
for(const v of events){const o=v.origin,k=key(o),s={actor:o.actor,session:o.session,epoch:o.epoch,scene:o.scene};if(!byScope.has(k)){let permit=null;const m=createInterruptedLineageMemory(s,(actor,r)=>actor===s.actor&&r===permit?r:null);byScope.set(k,{m,add(r){permit=r;const q=m.receive(r);permit=null;return q;}});}
 const x=byScope.get(k),q=x.add(v);a(q);a.deepEqual(q.origin,v.origin);a.deepEqual(q.feedback,v.feedback);a.equal(q.uninterrupted,false);a.equal(q.samples,v.samples);checks+=5;records.push(q);
}
for(const r of records){const x=byScope.get(key(r)),q={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,at:481,sourceCue:r.origin.sourceCue,motor:r.origin.motor};a(x.m.available(q).some(v=>v.feedback.recognitionEvent===r.feedback.recognitionEvent));checks++;}
const out={checks,paths:j.qualified.length,records:records.length,unknown:j.unknown.length,actors:byScope.size};fs.writeFileSync('lineage-portable-results.json',JSON.stringify(out,null,2)+'\n');console.log(out);
