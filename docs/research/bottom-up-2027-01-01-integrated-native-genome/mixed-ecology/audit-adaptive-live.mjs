import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createAdaptiveCadence} from './adaptive-cadence.mjs';import {cue} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const full=read('fresh/habitat-local-sense-1.json'),j=read('fresh/habitat-adaptive-live-1.json'),ordinary=read('fresh/habitat-admission-withheld-1.json');let checks=0;
a.deepEqual(Object.keys(j).filter(k=>!['localFrames','cadenceEvents'].includes(k)).sort(),Object.keys(ordinary).sort());checks++;
const hashes={};for(const f of Object.keys(ordinary).filter(k=>k!=='final')){a.deepEqual(j[f],ordinary[f],f);hashes[f]=hash(j[f]);checks++;}
const norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;});a.deepEqual(norm(j.final),norm(ordinary.final));checks++;hashes.final=hash(norm(j.final));
const models=new Map(),expected=[],cadence=[];
for(const f of full.localFrames){const sc={actor:f.actor,epoch:f.epoch,scene:f.scene},k=JSON.stringify(sc);if(!models.has(k))models.set(k,createAdaptiveCadence(sc));const m=models.get(k);if(!m.due(f.t))continue;
 const g=m.observe({...sc,t:f.t,objects:f.objects.filter(o=>cue(o)).map(o=>({id:o.id,cue:cue(o),motion:o.motion,position:o.position,held:f.inventory.includes(o.id)}))});a(g);checks++;
 expected.push(f);cadence.push({t:f.t,actor:f.actor,...g});
}
a.deepEqual(j.localFrames,expected);a.deepEqual(j.cadenceEvents,cadence);checks+=2;
const out={checks,fields:Object.keys(hashes).length,behaviorHash:hash(hashes),fixedCalls:full.localFrames.length,adaptiveCalls:j.localFrames.length,reduction:1-j.localFrames.length/full.localFrames.length,eventsHash:hash(cadence),sampleHash:hash(expected)};
fs.writeFileSync('adaptive-live-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
