import a from 'node:assert/strict';
import {newWorkbench} from './workbench.mjs';
import {createCuriousLearner} from './curiosity.mjs';
let count=0;function test(name,fn){fn();count++;console.log('PASS',name);}
function setup(enabled=true){
 const w=newWorkbench(44,'turn',{reverseAt:1}),l=createCuriousLearner(w.actor,{enabled}),[p,q,r,s,d]=w.observe().objects.map(o=>o.id);
 const act=(type,id)=>l.receive(w.act({type,targetId:id}));
 return {w,l,p,q,r,s,d,act};
}
function start(args){
 const x=setup(args);x.act('turn',x.p);x.act('turn',x.q);return x;
}
function menu(x,verb='press',score=7.5,target=x.r){return [{action:{type:'look',targetId:x.d},score:8},{action:{type:verb,targetId:target},score}];}
test('no curiosity before paid prediction contradiction',()=>{const x=setup();a.equal(x.l.inspect().question,null);x.act('turn',x.p);a.equal(x.l.inspect().question,null)});
test('same cue and prior firsthand positive contradictory paid unchanged event opens question',()=>{const x=start();const q=x.l.inspect().question;a.equal(q.event,2);a.equal(q.previous,1);a.equal(q.verb,'turn');a.equal(q.expires,6)});
test('wrong actor or mismatched receipt cannot open question',()=>{const x=setup();x.act('turn',x.p);const r=x.w.act({type:'turn',targetId:x.q});r.completion.token.actor='other';x.l.receive(r);a.equal(x.l.inspect().question,null)});
test('unknown source not treated as contradiction',()=>{const x=setup();x.act('turn',x.p);const r=x.w.act({type:'turn',targetId:x.q});r.end.objects=r.end.objects.filter(o=>o.id!==x.q);x.l.receive(r);a.equal(x.l.inspect().question,null)});
test('unchanged with no earlier positive cannot open question',()=>{const x=setup();x.act('look',x.p);x.act('look',x.q);a.equal(x.l.inspect().question,null)});
test('no alternative when different appearance',()=>{const x=start();a.equal(x.l.choose(menu(x,'press',7.5,x.d),x.w.observe().objects).curiosity,undefined)});
test('no alternative when contradicted verb is the only same-cue choice',()=>{const x=start();a.equal(x.l.choose(menu(x,'turn'),x.w.observe().objects).curiosity,undefined)});
test('bounded gap does not override far stronger choice',()=>{const x=start();a.equal(x.l.choose(menu(x,'press',6.5),x.w.observe().objects).curiosity,undefined)});
test('generic investigation may pick either available alternate control',()=>{const x=start(),cs=[...menu(x,'press',7.5),{action:{type:'look',targetId:x.r},score:7.8}];const c=x.l.choose(cs,x.w.observe().objects);a.equal(c.selected,2);a.equal(c.curiosity.candidate.type,'look')});
test('optional flag disables curiosity rerank',()=>{const x=start();a.equal(x.l.choose(menu(x),x.w.observe().objects,'adaptive',{optional:false}).curiosity,undefined)});
test('control retains memory but no curiosity',()=>{const x=start(false);a.equal(x.l.inspect().records.length,2);a.equal(x.l.inspect().question,null);a.equal(x.l.choose(menu(x),x.w.observe().objects).curiosity,undefined)});
test('query itself does not consume attempt; actual paid result does',()=>{const x=start(),cs=menu(x,'look');x.l.choose(cs,x.w.observe().objects);a.deepEqual(x.l.inspect().question.tried,[]);x.act('look',x.r);a.deepEqual(x.l.inspect().question.tried,['look']);a.equal(x.l.choose(cs,x.w.observe().objects).curiosity,undefined)});
test('new direct effect closes question and normal learner uses evidence',()=>{const x=start();x.act('press',x.r);a.equal(x.l.inspect().question,null);a.equal(x.l.choose(menu(x,'press',7.5,x.s),x.w.observe().objects).ranked,true)});
test('expire after four paid actions without investigation',()=>{const x=start();for(let i=0;i<4;i++)x.act('look',x.d);a.equal(x.l.inspect().question,null);a.equal(x.l.inspect().events.at(-1).reason,'expiry')});
test('duplicate receipt cannot advance question expiry',()=>{const x=start();const r=x.w.act({type:'look',targetId:x.d});x.l.receive(r);const before=x.l.inspect().paidCount;x.l.receive(r);a.equal(x.l.inspect().paidCount,before);a.ok(x.l.inspect().question)});
test('inspect returns isolated copy of question',()=>{const x=start();x.l.inspect().question.tried.push('press');a.deepEqual(x.l.inspect().question.tried,[])});
console.log(count,'curiosity guard tests passed');
