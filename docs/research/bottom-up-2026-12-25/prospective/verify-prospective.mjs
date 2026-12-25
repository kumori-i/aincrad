import a from 'node:assert/strict';
import {createAssembly} from './assembly.mjs';
import {newProspectiveLearner} from './prospective.mjs';
let count=0;function test(name,f){f();count++;console.log('PASS',name);}
function setup(enabled=true,withChain=true){
 const w=createAssembly(99,'slide'),l=newProspectiveLearner(w.actor,{enabled}),ids=w.observe().objects.map(o=>o.id);
 const act=(type,id)=>{const r=w.act({type,targetId:id});l.receive(r);return r;};
 if(withChain){const p=act('slide',ids[0]);act('twist',p.completion.result.resultObjectId);}
 return {w,l,ids,act};
}
function menu(x){
 return [{action:{type:'look',targetId:x.ids[8]},score:8},{action:{type:'twist',targetId:x.ids[4]},score:7.9},{action:{type:'slide',targetId:x.ids[1]},score:7.5}];
}
function first(x){
 const cs=menu(x),c=x.l.choose(cs,x.w.observe().objects);a.equal(c.prospective?.phase,'first');
 const r=x.act(cs[c.selected].action.type,cs[c.selected].action.targetId);
 return {r,id:r.completion.result.resultObjectId};
}
test('blank agent has no prospective action',()=>{const x=setup(true,false);a.equal(x.l.choose(menu(x),x.w.observe().objects).prospective,undefined)});
test('chain evidence enables existing first action on untouched distinct source',()=>{const x=setup();const c=x.l.choose(menu(x),x.w.observe().objects);a.equal(c.prospective.phase,'first');a.equal(c.selected,2);a.equal(c.prospective.source,x.ids[1])});
test('masked arm still retains chain but no first choice',()=>{const x=setup(false);a.equal(x.l.inspect().base.paths.length,1);a.equal(x.l.choose(menu(x),x.w.observe().objects).prospective,undefined)});
test('if base already chooses first action, no intervention',()=>{const x=setup();const cs=menu(x).filter(c=>c.action.targetId!==x.ids[4]);a.equal(x.l.choose(cs,x.w.observe().objects).prospective,undefined)});
test('prior touched source not treated as untouched',()=>{const x=setup();x.act('look',x.ids[1]);a.equal(x.l.choose(menu(x),x.w.observe().objects).prospective,undefined)});
test('probe alone does not create plan or consume budget',()=>{const x=setup();x.l.choose(menu(x),x.w.observe().objects);a.equal(x.l.inspect().intention,null);a.equal(x.l.inspect().used,false)});
test('different actual dispatch does not bind a plan',()=>{const x=setup();x.l.choose(menu(x),x.w.observe().objects);x.act('look',x.ids[8]);a.equal(x.l.inspect().intention,null);a.equal(x.l.inspect().used,false)});
test('exact paid matching observed first output binds actual intermediate',()=>{const x=setup(),f=first(x),p=x.l.inspect().intention;a.equal(p.first,f.r.completion.eventId);a.equal(p.output,f.id);a.equal(x.l.inspect().used,true)});
test('unknown first output not turned into continuation',()=>{const x=setup();x.l.choose(menu(x),x.w.observe().objects);const r=x.w.act({type:'slide',targetId:x.ids[1]});r.end.objects=r.end.objects.filter(o=>o.id!==r.completion.result.resultObjectId);x.l.receive(r);a.equal(x.l.inspect().intention,null);a.equal(x.l.inspect().used,true)});
test('second operation on actual intermediate completes expected physical chain',()=>{const x=setup(),f=first(x);x.act('twist',f.id);const ev=x.l.inspect().events.find(e=>e.type==='second-completion');a.equal(ev.success,true);a.equal(ev.first,f.r.completion.eventId);a.equal(x.l.inspect().intention,null)});
test('attempt on intermediate without expected consequence consumes plan',()=>{const x=setup(),f=first(x);x.act('look',f.id);a.equal(x.l.inspect().events.find(e=>e.type==='second-completion').success,false);a.equal(x.l.inspect().intention,null)});
test('unobserved intermediate cancels the intention',()=>{const x=setup(),f=first(x);const r=x.w.act({type:'look',targetId:x.ids[8]});r.end.objects=r.end.objects.filter(o=>o.id!==f.id);x.l.receive(r);a.equal(x.l.inspect().intention,null)});
test('nonoptional context cancels prospective plan',()=>{const x=setup(),f=first(x);x.l.choose(menu(x),x.w.observe().objects,{optional:false});a.equal(x.l.inspect().intention,null)});
test('expires after bounded paid opportunities',()=>{const x=setup();first(x);for(let i=0;i<4;i++)x.act('look',x.ids[8]);x.l.choose(menu(x),x.w.observe().objects);a.equal(x.l.inspect().intention,null)});
test('too-low first native score cannot override',()=>{const x=setup(),cs=menu(x);cs[2].score=6.5;a.equal(x.l.choose(cs,x.w.observe().objects).prospective,undefined)});
test('single prospect after successful attempt, no repetition',()=>{const x=setup(),f=first(x);x.act('twist',f.id);const cs=menu(x);cs[2].action.targetId=x.ids[2];a.equal(x.l.choose(cs,x.w.observe().objects).prospective,undefined)});
console.log(count,'prospective guards passed');
