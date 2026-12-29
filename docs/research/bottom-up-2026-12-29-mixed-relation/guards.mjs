import a from 'node:assert/strict';import fs from 'node:fs';import {newMixedWorld} from './mixed-world.mjs';import {createRelationLearner} from './relation-learner.mjs';import {createBlindLearner} from './blind-learner.mjs';import {attestedRelation,pairContext} from './relation-evidence.mjs';
let n=0;const check=(name,f)=>{f();n++;console.log('PASS',name)};
for(const p of ['relation-evidence.mjs','relation-learner.mjs','optional-menu.mjs'])check('prior frozen bytes '+p,()=>a.deepEqual(fs.readFileSync(p),fs.readFileSync((process.argv[2]??'../relation')+'/'+p)));
const w=newMixedWorld(1001,'turn'),mirror=newMixedWorld(1001,'press'),initial=w.observe();
const subjects=initial.objects.filter(o=>o.appearance.shape==='round');
const touching=subjects.filter(o=>pairContext(initial.objects,o.id).band==='touching'),separated=subjects.filter(o=>pairContext(initial.objects,o.id).band==='separated');
check('same visible state across hidden mirrored laws',()=>a.deepEqual(initial,mirror.observe()));
check('exactly six of both visible contexts',()=>{a.equal(touching.length,6);a.equal(separated.length,6)});
const source=separated[0],other=separated[1],closed=touching[0];
const r1=w.act({type:'turn',targetId:source.id}),r2=w.act({type:'press',targetId:source.id}),r3=w.act({type:'turn',targetId:source.id});
check('same subject can change both ways and repeat',()=>{a.deepEqual([r1,r2,r3].map(r=>{let p=attestedRelation(w.actor,r);return [p.from,p.to,p.kind]}),[['separated','touching','change'],['touching','separated','change'],['separated','touching','change']])});
check('uncued complementary law changes actual effective action',()=>{let q=mirror.act({type:'turn',targetId:source.id});a.equal(attestedRelation(mirror.actor,q).kind,'unchanged');q=mirror.act({type:'press',targetId:source.id});a.equal(attestedRelation(mirror.actor,q).kind,'change')});
check('no object, count, appearance or hidden law label changes',()=>{for(const r of [r1,r2,r3]){a.deepEqual(r.start.objects.map(({id,count,appearance})=>({id,count,appearance})),r.end.objects.map(({id,count,appearance})=>({id,count,appearance})));a.equal(r.completion.result.code,'completed');a.deepEqual(Object.keys(r.start).sort(),['actor','effort','elapsed','epoch','objects','scene','session'])}});
const active=createRelationLearner(w.actor),blind=createBlindLearner(w.actor);
for(const r of [r1,r2]){a.ok(active.receive(r));a.ok(blind.receive(r));}
function menu(id,wrong,right){return [{action:{type:'look',targetId:id},score:10},{action:{type:wrong,targetId:id},score:9.5},{action:{type:right,targetId:id},score:9}]}
check('same agent keeps different relation-specific predictions',()=>{a.equal(active.choose(menu(other.id,'press','turn'),w.observe().objects).selected,2);a.equal(active.choose(menu(closed.id,'turn','press'),w.observe().objects).selected,2)});
check('context omission makes both synthetic incorrect alternatives preferred',()=>{a.equal(blind.choose(menu(other.id,'press','turn'),w.observe().objects).selected,1);a.equal(blind.choose(menu(closed.id,'turn','press'),w.observe().objects).selected,1)});
check('both context-specific actions have distinct own receipt provenance',()=>{const p=active.inspect();a.equal(p.length,2);a.notEqual(p[0].cue,p[1].cue);a.notEqual(p[0].verb,p[1].verb);a.equal(p[0].target,p[1].target)});
check('first relation changed without eating or object creation',()=>a.equal(r1.start.objects.length,r1.end.objects.length));
console.log(n,'guards passed');
