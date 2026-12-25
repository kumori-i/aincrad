import a from 'node:assert/strict';
import {createAssembly} from './assembly.mjs';
import {newConnectionLearner} from './connection.mjs';
let count=0;function test(name,f){f();count++;console.log('PASS',name);}
function setup(enabled=true){
 const w=createAssembly(99,'slide'),l=newConnectionLearner(w.actor,{enabled}),ids=w.observe().objects.map(o=>o.id);
 const act=(type,id)=>{const r=w.act({type,targetId:id});l.receive(r);return r;};
 return {w,l,ids,act};
}
const newId=r=>r.completion.result.resultObjectId;
function learned(enabled=true){
 const x=setup(enabled),p=x.act('slide',x.ids[0]),s=x.act('twist',newId(p)),p2=x.act('slide',x.ids[1]);
 return {...x,p,s,p2,id:newId(p2)};
}
function menu(x,id=x.id,score=7.5){return [{action:{type:'look',targetId:x.ids[8]},score:8},{action:{type:'twist',targetId:id},score}];}
test('blank agent has no path',()=>{const x=setup();a.deepEqual(x.l.inspect().paths,[])});
test('first independently paid production is pending, not a chain',()=>{const x=setup(),p=x.act('slide',x.ids[0]);a.equal(x.l.inspect().pending[0].output,newId(p));a.equal(x.l.inspect().paths.length,0)});
test('two unrelated successful adjacent producers do not forge path',()=>{const x=setup();x.act('slide',x.ids[0]);x.act('slide',x.ids[1]);a.equal(x.l.inspect().paths.length,0)});
test('lookalike inert capsule cannot establish continuation',()=>{const x=setup();x.act('slide',x.ids[0]);x.act('twist',x.ids[4]);a.equal(x.l.inspect().paths.length,0)});
test('same actor exact produced identity and later paid change form path',()=>{const x=learned();const path=x.l.inspect().paths[0];a.equal(path.output,newId(x.p));a.equal(path.first,x.p.completion.eventId);a.equal(path.second,x.s.completion.eventId);a.equal(path.operation,'twist')});
test('new production from distinct source permits using connection',()=>{const x=learned(),cs=menu(x); // baseline may already prefer twist: use same cue distractor at higher native score.
 cs.splice(1,0,{action:{type:'twist',targetId:x.ids[4]},score:7.9});const c=x.l.choose(cs,x.w.observe().objects);a.equal(c.connection.output,x.id);a.equal(c.selected,2)});
test('masked arm retains chain evidence but no causal rerank',()=>{const x=learned(false),cs=menu(x);cs.splice(1,0,{action:{type:'twist',targetId:x.ids[4]},score:7.9});a.equal(x.l.inspect().paths.length,1);a.equal(x.l.choose(cs,x.w.observe().objects).connection,undefined)});
test('foreign paid action invalidates no rightful existing chain',()=>{const x=setup(),p=x.act('slide',x.ids[0]),r=x.w.act({type:'twist',targetId:newId(p)});r.completion.token.actor='other';x.l.receive(r);a.equal(x.l.inspect().paths.length,0)});
test('missing intermediate in direct observation cannot bind path',()=>{const x=setup(),p=x.act('slide',x.ids[0]),r=x.w.act({type:'twist',targetId:newId(p)});r.start.objects=r.start.objects.filter(o=>o.id!==newId(p));x.l.receive(r);a.equal(x.l.inspect().paths.length,0)});
test('one visual gap breaks link even if intermediate reappears',()=>{const x=setup(),p=x.act('slide',x.ids[0]),r=x.w.act({type:'look',targetId:x.ids[8]});r.end.objects=r.end.objects.filter(o=>o.id!==newId(p));x.l.receive(r);x.act('twist',newId(p));a.equal(x.l.inspect().paths.length,0)});
test('expiry breaks stale chain',()=>{const x=setup(),p=x.act('slide',x.ids[0]);for(let i=0;i<13;i++)x.act('look',x.ids[8]);x.act('twist',newId(p));a.equal(x.l.inspect().paths.length,0)});
test('previous attempt consumes one-shot untouched continuation',()=>{const x=setup(),p=x.act('slide',x.ids[0]);x.act('look',newId(p));x.act('twist',newId(p));a.equal(x.l.inspect().paths.length,0)});
test('same producer does not prove cross-source reuse',()=>{const x=setup(),p=x.act('slide',x.ids[0]);x.act('twist',newId(p));const p2=x.act('slide',x.ids[0]);const y={...x,id:newId(p2)};const c=y.l.choose(menu(y),y.w.observe().objects);a.equal(c.connection,undefined)});
test('nonoptional menu does not receive connection bonus',()=>{const x=learned();a.equal(x.l.choose(menu(x),x.w.observe().objects,{optional:false}).connection,undefined)});
test('far stronger native score cannot be displaced',()=>{const x=learned();a.equal(x.l.choose(menu(x,x.id,6.5),x.w.observe().objects).connection,undefined)});
test('practiced exact successor not offered as new continuation',()=>{const x=learned();x.act('look',x.id);a.equal(x.l.choose(menu(x),x.w.observe().objects).connection,undefined)});
test('inspection copy does not permit forged path',()=>{const x=learned();x.l.inspect().paths[0].operation='look';a.equal(x.l.inspect().paths[0].operation,'twist')});
console.log(count,'connection guards passed');
