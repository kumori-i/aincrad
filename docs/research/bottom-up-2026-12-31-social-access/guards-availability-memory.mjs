import a from 'node:assert/strict';import {createAvailabilityMemory as make} from './availability-memory.mjs';
const s={actor:'a',session:'s',epoch:0,scene:'v'},m=make(s,(_,r)=>r),r=(event,observedAt,target,extra={})=>({...s,event,observedAt,at:observedAt/60,target,motor:'touch',peer:'b',paid:1,...extra}),q=(target,t)=>({...s,target,t,at:t/60});
a.deepEqual(m.prior(q('new',10)),[]);a(m.receive(r(1,1,'first')));a.equal(m.receive(r(1,2,'repeat')),null);a.equal(m.receive(r(2,2,'wrong',{actor:'b'})),null);a.equal(m.receive(r(2,2,'zero',{paid:0})),null);
a.deepEqual(m.prior(q('first',9)),[]);a.deepEqual(m.prior(q('new',1)),[]);a.equal(m.prior(q('new',2)).length,1);
for(let n=2;n<=70;n++)a(m.receive(r(n,n,'target'+n)));
a.equal(m.inspect().length,64);a.equal(m.inspect()[0].event,7);
const copy=m.inspect();copy[0].target='changed';a.notEqual(m.inspect()[0].target,'changed');m.close();a.equal(m.receive(r(71,71,'new')),null);a.deepEqual(m.prior(q('new',100)),[]);
console.log('Empty own memory, identity, earlier observed failure, distinct target, immutable copy, capacity and retirement guards passed');
