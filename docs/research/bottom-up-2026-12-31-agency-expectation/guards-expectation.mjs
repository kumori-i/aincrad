import a from 'node:assert/strict';import {createAgencyExpectation as create,AGENCY_EXPECTATION_RULES as rules} from './agency-expectation.mjs';
const scope={actor:'a',session:'x',epoch:0,scene:'v'},make=()=>create(scope,['one','two'],(_,r)=>r),q=(at,one='dry',two='steady')=>({...scope,at,context:{one,two}}),r=(begin,end,discrepancy,one='dry',two='steady')=>({...scope,begin,end,discrepancy,context:{one,two}});
let m=make();a.deepEqual(m.predict(q(0)),{n:0,global:.5,contextual:.5,matches:[],guaranteed:false});
a(m.receive(r(0,1,false)));a(m.receive(r(2,3,true,'wet')));a.equal(m.predict(q(3)).n,1);a(m.predict(q(4,'wet')).contextual>m.predict(q(4)).contextual);
for(const patch of [{actor:'b'},{session:'y'},{scene:'w'},{epoch:1},{begin:0},{end:3},{discrepancy:'yes'},{context:{one:'dry'}}])a.equal(m.receive({...r(4,5,true),...patch}),null);
const clean=m.inspect();clean[0].discrepancy=true;a.equal(m.inspect()[0].discrepancy,false);a.equal(m.predict({...q(6),context:{one:'dry'}}),null);
for(let i=0;i<80;i++)a(m.receive(r(6+i*2,7+i*2,i%2===0)));a.equal(m.inspect().length,rules.limit);
a.equal(m.predict(q(1000)).guaranteed,false);m.close();a.equal(m.inspect().length,0);a.equal(m.predict(q(1000)),null);a.equal(m.receive(r(1000,1001,true)),null);
console.log('Own-scope, temporal causality, non-overlapping window, categorical context, immutable bounded memory and retirement guards passed');
