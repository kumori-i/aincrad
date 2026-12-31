import a from 'node:assert/strict';import {createRetainedPredictor} from './retained-predictor.mjs';import {createGeneralSpecificPredictor} from './general-specific.mjs';
const scope={actor:'mira',session:'s',epoch:1},labels=['detached','blocked'],attest=(_,r)=>r.record;
const base=createGeneralSpecificPredictor(scope.actor,scope.session,scope.epoch,labels,attest),recent=createRetainedPredictor(scope.actor,scope.session,scope.epoch,labels,attest,'recent64'),cons=createRetainedPredictor(scope.actor,scope.session,scope.epoch,labels,attest,'consolidated64'),large=createRetainedPredictor(scope.actor,scope.session,scope.epoch,labels,attest,'recent256');
const all=[base,recent,cons,large];
const rec=(i,cue,target='t'+i,effect='detached',over={})=>({...scope,scene:'world',target,cue,motor:'pull',sequence:i,event:i,startedAt:i*2-1,at:i*2,paid:1,effect,...over});
const raw=r=>({completion:{token:{actor:r.actor,session:r.session,epoch:r.epoch,sequence:r.sequence},eventId:r.event},request:{type:r.motor,targetId:r.target},record:r});
function put(r){for(const m of all)a.deepEqual(m.receive(raw(r)),r);}
function q(cue,at=1000){return {...scope,scene:'world',target:'new',cue,motor:'pull',at,sequence:999};}
put(rec(1,'rare','rare1'));put(rec(2,'rare','rare2','blocked'));
for(let i=3;i<=90;i++){put(rec(i,'common'));a.deepEqual(recent.predict(q('common',i*2+1)),base.predict(q('common',i*2+1)));a(cons.inspect().length<=64);}
a.equal(recent.predict(q('rare')).hierarchical.specificCount,0);
a.equal(cons.predict(q('rare')).hierarchical.specificCount,2);
a.equal(large.predict(q('rare')).hierarchical.specificCount,2);
a.equal(cons.stats().recent,32);a(cons.stats().anchors<=32);a.equal(recent.stats().peak,64);
a(cons.inspect().every(x=>x.sequence<999));a.equal(cons.predict({...q('rare'),actor:'aster'}),null);
a.equal(cons.receive(raw(rec(91,'rare','rare3','blocked',{actor:'aster'}))),null);
a.equal(cons.receive(raw(rec(90,'rare','rare3'))),null);
a.equal(cons.receive(raw(rec(91,'rare','rare3','blocked',{paid:0}))),null);
put(rec(91,'rare','rare1','blocked'));
a.equal(cons.inspect().filter(x=>x.target==='rare1'&&x.motor==='pull').length,1);
a.equal(cons.inspect().find(x=>x.target==='rare1').effect,'blocked');
for(let i=92;i<400;i++)put(rec(i,'cue'+i,'t'+i,i%2?'blocked':'detached'));
a.equal(cons.inspect().length,64);a.equal(large.inspect().length,256);a.deepEqual(recent.predict(q('cue399')),base.predict(q('cue399')));
a.equal(new Set(cons.inspect().map(r=>r.event)).size,64);
a.equal(cons.predict({...q('cue399'),at:800,sequence:399}).hierarchical.specificCount,0);
cons.close();a.equal(cons.predict(q('rare')),null);a.equal(cons.receive(raw(rec(400,'rare'))),null);
console.log('Retention capacity, own distinct-target revision, temporal isolation, exact baseline parity and synthetic rare-context retention guards passed');
