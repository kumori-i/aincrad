import assert from 'node:assert/strict';
import {createLearner} from './learner.mjs';
import {newWorkbench} from './workbench.mjs';
let count=0;function test(name,f){f();count++;console.log('PASS',name)}
const w=newWorkbench(22,'turn',{reverseAt:1}),ids=w.observe().objects.slice(0,4).map(x=>x.id),l=createLearner(w.actor);
const first=w.act({type:'turn',targetId:ids[0]});
const menu=(verb,id,other='look')=>[{action:{type:other,targetId:ids[3]},score:8},{action:{type:verb,targetId:id},score:7.5}];
test('blank learner does not prefer hidden successful action',()=>assert.equal(l.choose(menu('turn',ids[1]),first.start.objects).ranked,false));
test('direct own receipt forms positive association',()=>assert.equal(l.receive(first).kind,'change'));
test('prior observed outcome induces transfer to another source',()=>assert.equal(l.choose(menu('turn',ids[1]),w.observe().objects).selected,1));
test('duplicate token cannot create evidence',()=>{assert.equal(l.receive(first),null);assert.equal(l.inspect().records.length,1)});
const stale=w.act({type:'turn',targetId:ids[1]});
test('observed unchanged source after paid real contact contradicts prior effect',()=>assert.equal(l.receive(stale).kind,'unchanged'));
test('counterexample stops re-ranking stale action without reward',()=>assert.equal(l.choose(menu('turn',ids[2]),w.observe().objects).ranked,false));
test('oldest control still retains old association',()=>assert.equal(l.choose(menu('turn',ids[2]),w.observe().objects,'oldest').ranked,true));
const fresh=w.act({type:'press',targetId:ids[1]});
test('new genuine success updates association',()=>assert.equal(l.receive(fresh).kind,'change'));
test('new action generalizes to distinct same-looking source',()=>assert.equal(l.choose(menu('press',ids[2]),w.observe().objects).selected,1));
test('native control has same evidence but no rerank',()=>assert.equal(l.choose(menu('press',ids[2]),w.observe().objects,'native').selected,0));
test('different appearance cannot be taken as same expectation',()=>{const objects=w.observe().objects;objects.find(x=>x.id===ids[2]).appearance.color='blue';assert.equal(l.choose(menu('press',ids[2]),objects).ranked,false)});
test('rank gap more than cap cannot override native choice',()=>{const cs=menu('press',ids[2]);cs[0].score=10;assert.equal(l.choose(cs,w.observe().objects).ranked,false)});
test('native already expects successful physical outcome is not overridden',()=>{const cs=menu('press',ids[2],'press');assert.equal(l.choose(cs,w.observe().objects).ranked,false)});
for(const [name,mutate] of [
 ['foreign actor receipt',r=>r.completion.token.actor='other'],
 ['unadmitted receipt',r=>r.dispatch.admitted=false],
 ['mismatched token',r=>r.dispatch.token.sequence++],
 ['unpaid',r=>r.completion.result.durationSeconds=0],
 ['inconsistent elapsed',r=>r.end.elapsed++],
 ['missing after source view',r=>r.end.objects=r.end.objects.filter(o=>o.id!==r.request.targetId)],
 ['hidden successor',r=>r.end.objects=r.end.objects.filter(o=>o.id!==r.completion.result.resultObjectId)],
 ['changed appearance',r=>r.end.objects.find(o=>o.id===r.request.targetId).appearance.shape='other']
])test(name,()=>{const q=structuredClone(fresh);mutate(q);const aster=createLearner(w.actor);assert.equal(aster.receive(q),null);assert.equal(aster.inspect().records.length,0)});
test('unobserved source means unknown, not contradictory evidence',()=>{const q=structuredClone(stale);q.end.objects=q.end.objects.filter(o=>o.id!==q.request.targetId);const n=createLearner(w.actor);n.receive(first);assert.equal(n.receive(q),null);assert.equal(n.inspect().records.length,1);assert.equal(n.choose(menu('turn',ids[2]),w.observe().objects).ranked,true)});
test('bounded actor-owned memory',()=>{const world=newWorkbench(42,'press'),n=createLearner(world.actor,{limit:2});for(let i=0;i<5;i++)n.receive(world.act({type:'look',targetId:world.observe().objects[0].id}));assert.equal(n.inspect().records.length,2);assert.equal(n.inspect().experiments.length,2)});
test('inspect copies cannot mutate actual memory',()=>{const copy=l.inspect();copy.records[0].kind='unchanged';assert.equal(l.inspect().records[0].kind,'change')});
console.log(count,'actor memory tests passed');
