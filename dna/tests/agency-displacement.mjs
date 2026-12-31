import a from 'node:assert/strict';import {readFileSync} from 'node:fs';import {DISPLACEMENT_RULES} from '../experimental.mjs';import {createAgencyDisplacement as make} from '../experimental.mjs';
const manifest=JSON.parse(readFileSync(new URL('../genome.json',import.meta.url)));a.deepEqual(manifest.modules.find(m=>m.id==='agency-displacement').parameters,DISPLACEMENT_RULES);a.deepEqual(readFileSync(new URL('../experimental/agency-displacement.mjs',import.meta.url)),readFileSync(new URL('../../docs/research/bottom-up-2026-12-31-agency-displacement/agency-displacement.mjs',import.meta.url)));
const base={actor:'a',epoch:0,scene:'v',awake:true,locomotorIntent:false};
const f=(i,x=i*3,y=0,patch={})=>({...base,t:i*15,position:{x,y},...patch});
let m=make('a',0,'v');for(let i=0;i<4;i++)a.notEqual(m.ingest(f(i)).reason,'unexpected-displacement');a.equal(m.ingest(f(4)).reason,'unexpected-displacement');a.equal(m.ingest(f(5)).reason,'ongoing-discrepancy');a.equal(m.inspect().length,1);a.equal(m.inspect()[0].cause,'unknown');a.equal(m.ingest(f(6,15)).reason,'stable');a.equal(m.inspect()[0].reason,'stable');
for(const patch of [{locomotorIntent:true},{awake:false},{actor:'b'},{epoch:1},{scene:'other'}]){m=make('a',0,'v');for(let i=0;i<10;i++)a.notEqual(m.ingest(f(i,i*3,0,patch)).reason,'unexpected-displacement');a.equal(m.inspect().length,0);}
m=make('a',0,'v');for(let i=0;i<10;i++)a.notEqual(m.ingest(f(i,i%2?3:0)).reason,'unexpected-displacement');
m=make('a',0,'v');for(let i=0;i<10;i++)a.notEqual(m.ingest(f(i,i*.1)).reason,'unexpected-displacement');
m=make('a',0,'v');for(let i=0;i<10;i++)a.notEqual(m.ingest(f(i*2,i*6)).reason,'unexpected-displacement');
m=make('a',0,'v');for(let i=0;i<=4;i++)m.ingest(f(i));const x=m.inspect();x[0].cause='invented';a.equal(m.inspect()[0].cause,'unknown');m.close();a.equal(m.inspect()[0].reason,'horizon');a.notEqual(m.ingest(f(5)).reason,'unexpected-displacement');
m=make('a',0,'v');let tick=0;for(let j=0;j<40;j++){let origin=j*12;for(let k=0;k<5;k++)m.ingest(f(tick++,origin+k*3));m.ingest(f(tick++,origin+12));}m.close();a.equal(m.inspect().length,32);a.equal(m.inspect().at(-1).id,40);
console.log('First-person gap, scope, sleep, own-intent, direction, tiny-motion, one-episode and private-clone guards passed');
