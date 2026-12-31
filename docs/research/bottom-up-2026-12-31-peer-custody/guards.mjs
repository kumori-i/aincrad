import fs from 'node:fs';
import a from 'node:assert/strict';
import {observePeerCustody} from './peer-custody.mjs';
import {visibleCustodyTransition} from './visible-custody-transition.mjs';
import {createPeerCustodyMemory,PEER_CUSTODY_RULES} from './peer-custody-memory.mjs';
const {segment:s,frames:f,overlaps}=JSON.parse(fs.readFileSync('fixture.json'));
const h=observePeerCustody(s,f,overlaps);a.equal(h.reason,'visible-peer-custody');
const {a:A,b:B,overlaps:O}=JSON.parse(fs.readFileSync('state-fixture.json')),H=visibleCustodyTransition(A,B,O);a.equal(H.reason,'visible-custody-transition');
const mut=(x,fn)=>{const y=structuredClone(x);fn(y);return y;};
let n=0;const check=fn=>{fn();n++;};
for(const fn of [
 x=>x[0].peer=null,x=>x[1].awake=false,x=>x[1].t+=1,x=>x[1].epoch++,x=>x[1].scene='elsewhere',x=>x[1].grips=null,
 x=>x[1].objects=[],x=>x[0].objects=[],x=>x[1].position.x+=100,x=>x[1].peer.position.x+=100,x=>x.at(-1).grips[0].visibility='unknown'
])check(()=>a.notEqual(observePeerCustody(s,mut(f,fn),overlaps).reason,h.reason));
check(()=>a.notEqual(observePeerCustody(s,f,[...overlaps,h.source]).reason,h.reason));
check(()=>a.notEqual(observePeerCustody({...s,samples:[]},f,overlaps).reason,h.reason));
for(const fn of [
 x=>x.peer=null,x=>x.awake=false,x=>x.t+=15,x=>x.epoch++,x=>x.scene='elsewhere',
 x=>x.position.x+=100,x=>x.peer.position.x+=100,x=>x.grips=null,
 x=>x.grips.find(g=>g.slot===H.slot).body.appearance.color='unknown'
])check(()=>a.notEqual(visibleCustodyTransition(A,mut(B,fn),O).reason,H.reason));
check(()=>a.notEqual(visibleCustodyTransition(mut(A,x=>x.objects=[]),B,O).reason,H.reason));
check(()=>a.notEqual(visibleCustodyTransition(A,B,[...O,H.source]).reason,H.reason));
const mem=createPeerCustodyMemory(A.actor);
check(()=>a.equal(mem.step(A,O).reason,'first-frame'));
check(()=>a.deepEqual(mem.step(B,O),H));
check(()=>a.equal(mem.step(B,O).reason,'wrong-scope-or-time'));
check(()=>a.equal(mem.available(B,B.t).length,0));
check(()=>a.deepEqual(mem.available(B,B.t+1),[H]));
check(()=>a.deepEqual(mem.available({...B,actor:'wrong'},B.t+1),[]));
check(()=>a.deepEqual(mem.available({...B,epoch:1},B.t+1),[]));
check(()=>a.deepEqual(mem.available(B,B.t+PEER_CUSTODY_RULES.ttlTicks+1),[]));
check(()=>{const rs=mem.inspect();rs[0].motor='grasp';a.equal(mem.inspect()[0].motor,null);});
check(()=>{mem.step({...B,t:B.t+15,scene:'elsewhere'},[]);a.equal(mem.inspect().length,0);});
check(()=>{mem.close();a.equal(mem.step({...B,t:B.t+30},[]).reason,'wrong-scope-or-time');});
console.log(n+' peer-observation and tentative-memory safeguards passed');
