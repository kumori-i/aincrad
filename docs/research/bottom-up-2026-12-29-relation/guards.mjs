import a from 'node:assert/strict';import {newRelationalWorld} from './relational-world.mjs';import {attestedRelation,pairContext} from './relation-evidence.mjs';import {createRelationLearner} from './relation-learner.mjs';
const w=newRelationalWorld(3,'turn','separated'),objects=w.observe().objects,subject=objects[1],neighbor=objects[0],other=objects[3],r=w.act({type:'turn',targetId:subject.id});
const original=structuredClone(r);let n=0;function check(name,fn){fn();n++;console.log('PASS',name);}
check('real stable change',()=>{let x=attestedRelation(w.actor,r);a.equal(x.kind,'change');a.equal(x.from,'separated');a.equal(x.to,'touching');a.equal(x.paidSeconds,2);a.equal(r.start.objects.length,r.end.objects.length);a.deepEqual(r.start.objects.map(o=>o.count),r.end.objects.map(o=>o.count));});
check('opposite direction is not hardcoded',()=>{let q=newRelationalWorld(8,'press','touching'),x=attestedRelation(q.actor,q.act({type:'press',targetId:q.observe().objects[1].id}));a.equal(x.from,'touching');a.equal(x.to,'separated');a.equal(x.kind,'change');});
check('known exact unchanged',()=>{let q=newRelationalWorld(8,'press','touching'),x=attestedRelation(q.actor,q.act({type:'turn',targetId:q.observe().objects[1].id}));a.equal(x.kind,'unchanged');});
for(const [name,mutate] of [
 ['foreign actor',x=>x.completion.token.actor='other'],
 ['foreign epoch',x=>x.dispatch.token.epoch++],
 ['wrong command',x=>x.completion.request.type='look'],
 ['unadmitted',x=>x.dispatch.admitted=false],
 ['out of order receipt',x=>x.completion.sequence=x.dispatch.sequence],
 ['missing paid work',x=>x.event.handling.activeActionSeconds=0],
 ['result mismatch',x=>x.event.result.code='different'],
 ['wrong event',x=>x.event.id++],
 ['unpaid',x=>{x.completion.result.durationSeconds=0;x.event.result.durationSeconds=0;x.event.handling.activeActionSeconds=0}],
 ['elapsed mismatch',x=>x.end.elapsed++],
 ['effort mismatch',x=>x.end.effort++],
 ['settled observation too early',x=>x.settled.elapsed=x.end.elapsed],
 ['scene mismatch',x=>x.settled.scene='other'],
 ['transient change',x=>x.settled.objects=structuredClone(x.start.objects)],
 ['occluded body',x=>{x.end.objects.pop();x.settled.objects.pop()}],
 ['new visible body',x=>{let o={...x.end.objects.at(-1),id:'extra'};x.end.objects.push(o);x.settled.objects.push(o)}],
 ['changed count',x=>{x.end.objects[1].count=2;x.settled.objects[1].count=2}],
 ['changed appearance',x=>{x.end.objects[1].appearance.color='white';x.settled.objects[1].appearance.color='white'}],
 ['unrelated motion',x=>{x.end.objects[3].position.x++;x.settled.objects[3].position.x++}],
 ['moving witness',x=>{x.end.objects[0].position.x++;x.settled.objects[0].position.x++}],
 ['global translation',x=>{for(const stage of ['end','settled'])for(const o of x[stage].objects)o.position.x+=10}],
 ['duplicate visible ID',x=>{x.end.objects[2].id=x.end.objects[0].id;x.settled.objects[2].id=x.end.objects[0].id}],
 ['invalid geometry',x=>{x.start.objects[0].radius=-1}],
 ['not stationary',x=>{x.end.objects[1].motion='moving';x.settled.objects[1].motion='moving'}],
 ['ambiguous neighbor',x=>{x.start.objects[2].position=structuredClone(x.start.objects[0].position);x.end.objects[2].position=structuredClone(x.end.objects[0].position);x.settled.objects[2].position=structuredClone(x.end.objects[0].position)}],
 ['ambiguous relation transition',x=>{let p=x.end.objects[0].position,q=x.end.objects[1].position,dx=q.x-p.x,dy=q.y-p.y,mag=Math.hypot(dx,dy);q.x=p.x+dx/mag*1.2;q.y=p.y+dy/mag*1.2;x.settled.objects[1].position=structuredClone(q)}]
])check(name,()=>{let x=structuredClone(original);mutate(x);a.equal(attestedRelation(w.actor,x).ok,false)});
check('association context is invariant to absolute position and direction',()=>a.equal(pairContext(objects,subject.id).key,pairContext(objects,other.id).key));
check('replay and foreign record do not enter own memory',()=>{let l=createRelationLearner(w.actor);a.ok(l.receive(r));a.equal(l.receive(r),null);a.equal(createRelationLearner('stranger').receive(r),null);a.equal(l.inspect().length,1)});
const menu=[{action:{type:'look',targetId:other.id},score:10},{action:{type:'turn',targetId:other.id},score:9}];
check('own physical observation changes an existing near-tie choice',()=>{let l=createRelationLearner(w.actor);l.receive(r);a.equal(l.choose(menu,w.observe().objects).selected,1);a.equal(l.choose(menu,w.observe().objects,'native').selected,0)});
check('masked outcome gives no evidence',()=>{let l=createRelationLearner(w.actor);l.receive(r,{mask:true});a.equal(l.choose(menu,w.observe().objects).selected,0)});
check('wrong initial relationship does not transfer',()=>{let l=createRelationLearner(w.actor);l.receive(r);let q=newRelationalWorld(3,'turn','touching');a.equal(l.choose(menu,q.observe().objects).selected,0)});
check('rank cap not weakened',()=>{let l=createRelationLearner(w.actor);l.receive(r);let m=structuredClone(menu);m[1].score=8.5;a.equal(l.choose(m,w.observe().objects).selected,0)});
check('never rerank same target',()=>{let l=createRelationLearner(w.actor);l.receive(r);let m=menu.map(x=>({...x,action:{...x.action,targetId:subject.id}}));a.equal(l.choose(m,objects).selected,0)});
check('two distinct firsthand transitions retain separate source provenance',()=>{let l=createRelationLearner(w.actor);l.receive(r);let x=w.act({type:'turn',targetId:other.id});a.ok(l.receive(x).kind==='change'); // changed state has a different initial context
 const earlier=w.observe().objects[5];let before=structuredClone(w.observe().objects); // check direct actual changes, not fabricated label
 a.ok(pairContext(before,earlier.id));a.equal(l.inspect().length,2);
});
check('proof extraction is read-only',()=>a.deepEqual(r,original));
console.log(n,'guards passed');
