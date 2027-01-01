import a from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createAdaptiveCadence as make,CADENCE_RULES as R} from '../experimental.mjs';
a.deepEqual(JSON.parse(readFileSync(new URL('../genome.json',import.meta.url))).modules.find(m=>m.id==='adaptive-observation-cadence').parameters,R);
const s={actor:'a',epoch:0,scene:'v'},m=make(s),o=(x,motion='still',extra={})=>({id:'visible',cue:'shape',position:{x,y:0},motion,...extra}),f=(t,objects,extra={})=>({...s,t,objects,...extra});
a.equal(m.due(15),true);a.equal(m.observe(f(15,[o(0)])).cadence,R.baseTicks);a.equal(m.due(30),false);
a.equal(m.observe(f(30,[o(5,'moving')])),null);a.equal(m.observe(f(75,[o(1)])).cadence,R.fastTicks);
a.equal(m.observe(f(90,[o(1)],{actor:'b'})),null);a.equal(m.observe(f(90,[o(1)])).salient,false);
for(let t=105;t<195;t+=15)a.equal(m.observe(f(t,[o(1)])).cadence,15);
a.equal(m.observe(f(195,[o(1)])).cadence,60);a.equal(m.observe(f(255,[])).salient,false);
a.equal(m.observe(f(315,[o(5)])).salient,false); // reappearing stationary target is not continuity
a.equal(m.observe(f(375,[o(5,'moving')])).cadence,15);
a.equal(m.observe(f(375,[o(6,'moving')])),null);m.close();a.equal(m.due(390),false);
const n=make(s);a.equal(n.observe(f(15,Array.from({length:100},(_,i)=>o(i,'still',{id:'x'+i})))).cadence,60);a.equal(n.stats().tracks,64);n.close();
console.log('Adaptive cadence: only due observations, own scope, motion trigger, expiry, disappearance, bounded tracks, closure.');
