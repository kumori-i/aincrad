import a from 'node:assert/strict';import {createForecastMixture} from './mixture.mjs';
const m=createForecastMixture(['a','b']),p={a:.1,b:.9};let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;};const ok=x=>{a.ok(x);checks++;};
eq(m.forecast('one',p),{p:.5,weights:{a:.5,b:.5}});
const before=m.inspect();eq(m.forecast('one',p),m.forecast('one',p));eq(m.inspect(),before);
m.observe('one',p,0);ok(m.forecast('one',p).p<.5);eq(m.forecast('two',p),{p:.5,weights:{a:.5,b:.5}});
m.observe('one',p,1);ok(Math.abs(m.forecast('one',p).p-.5)<1e-12);
for(let i=0;i<2000;i++)m.observe('one',p,0);const r=m.forecast('one',p);ok(Number.isFinite(r.p));ok(r.weights.a>0.99);ok(Math.abs(r.weights.a+r.weights.b-1)<1e-12);
a.throws(()=>m.observe('one',p,2));checks++;a.throws(()=>m.forecast('one',{a:-1,b:0}));checks++;
console.log(JSON.stringify({checks},null,2));
