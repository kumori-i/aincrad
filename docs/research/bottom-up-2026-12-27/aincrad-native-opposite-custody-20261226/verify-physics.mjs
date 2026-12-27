import a from 'node:assert/strict';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {bindResearchReversal,interactEcologyObject,lookupEcologyObject,describeEcologyObject} from './source/src/ecology.js';
const g=createOzarkWorldGeometry();
let checks=0;const test=(s,f)=>{f();checks++;console.log('PASS',s)};
function fixture(kind,clock,law){
 const e=createOzarkState(g).environment.ecology;bindResearchReversal(e,law);e.elapsed=clock;e.pending=0;
 const p=e.plants.find(p=>p.kind===kind&&(p.quantity>0||p.biomassGrams>30));
 const ctx={actorId:'aster',position:{...p.position},scene:p.scene,power:1,inventory:[]};
 return {e,p,ctx,act:v=>interactEcologyObject(e,p.id,v,ctx)};
}
for(const kind of ['apple_tree','bramble','grass']){
 test(kind+' changes only effective control at global time, equal loose outcome',()=>{
  const before=fixture(kind,59,60),after=fixture(kind,60,60);
  const b0=describeEcologyObject(before.e,before.p.id,{actorId:'aster'}),a0=describeEcologyObject(after.e,after.p.id,{actorId:'aster'});
  a.deepEqual(b0,a0);
  const bbad=before.act('pull'),abad=after.act('strike');
  a.equal(bbad.code,'nothing_detached');a.equal(abad.code,'object_struck');
  a.deepEqual(describeEcologyObject(before.e,before.p.id,{actorId:'aster'}),b0);
  a.deepEqual(describeEcologyObject(after.e,after.p.id,{actorId:'aster'}),a0);
  const b=before.act('strike'),c=after.act('pull');a.equal(b.ok,true);a.equal(c.ok,true);a.equal(b.code,c.code);
  const m=lookupEcologyObject(before.e,b.resultObjectId),n=lookupEcologyObject(after.e,c.resultObjectId);
  a.equal(m.heldBy,null);a.equal(n.heldBy,null);
  for(const k of ['materialType','massGrams','energyKcal','waterMl','position','scene'])a.deepEqual(m[k],n[k]);
  a.deepEqual(describeEcologyObject(before.e,b.resultObjectId,{actorId:'aster'}),describeEcologyObject(after.e,c.resultObjectId,{actorId:'aster'}));
  a.deepEqual(describeEcologyObject(before.e,before.p.id,{actorId:'aster'}),describeEcologyObject(after.e,after.p.id,{actorId:'aster'}));
 });
}
test('steady law remains strike after 60 seconds',()=>{const x=fixture('apple_tree',200,Infinity);a.equal(x.act('pull').code,'nothing_detached');a.equal(x.act('strike').code,'piece_displaced')});
test('ordinary reach gate not bypassed',()=>{const x=fixture('apple_tree',80,60);x.ctx.position={x:x.ctx.position.x+1000,y:x.ctx.position.y};a.equal(x.act('strike').ok,false)});
test('one scope bound once',()=>{const x=fixture('apple_tree',80,60);a.throws(()=>bindResearchReversal(x.e,70))});
console.log('Physics checks',checks);
