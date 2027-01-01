import a from 'node:assert/strict';import {createVisualRangeMemory} from './visual-range-memory.mjs';
const s={actor:'A',session:'s',epoch:0,scene:'v'},obj=(id,x,motion='moving',shape='shape')=>({id,scene:'v',position:{x,y:0},motion,count:1,appearance:{shape,color:'c',texture:'t'}}),f=(t,objects,extra={})=>({...s,t,at:t/60,awake:true,position:{x:0,y:0},objects,...extra}),make=()=>createVisualRangeMemory(s);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;};
function episode(m,id,offset=0){let q,out;for(let j=1;j<=8;j++){const t=offset+j*15,e=m.observe(f(t,[obj(id,140-j*10)]));if(!q&&e.some(x=>x.reason==='forecast'))q=e.find(x=>x.reason==='forecast').forecast;if(e.some(x=>x.reason==='resolved'))out=e.find(x=>x.reason==='resolved').record;}return {q,out};}
let m=make(),r=episode(m,'one');eq(r.q.t,60);eq(r.q.priorTrend,'closing');eq(r.q.range,'local');eq(r.q.conditionalCount,0);eq(r.q.authority,false);eq(r.out.endTick,120);eq(r.out.outcomeRange,'near');eq(r.out.outcomeTrend,'closing');eq(m.inspect().length,1);
r=episode(m,'two',120);eq(r.q.conditionalDistinct,1);eq(r.q.forecast.range.near,.5);
r=episode(m,'three',240);eq(r.q.conditionalDistinct,2);eq(r.q.supported,false);
r=episode(m,'four',360);eq(r.q.conditionalDistinct,3);eq(r.q.supported,true);eq(r.q.forecast.range.near,4/6);
r=episode(m,'one',480);eq(r.q.conditionalDistinct,3);eq(r.q.conditionalCount,3);
m=make();for(let j=1;j<=4;j++)m.observe(f(j*15,[obj('x',100-j)]));let e=m.observe(f(75,[]));eq(e[0].reason,'object-or-observer-changed');eq(m.inspect().length,0);
m=make();for(let j=1;j<=4;j++)m.observe(f(j*15,[obj('x',100-j)]));e=m.observe(f(75,[obj('x',90)],{position:{x:1,y:0}}));eq(e[0].reason,'object-or-observer-changed');
m=make();for(let j=1;j<=4;j++)m.observe(f(j*15,[obj('x',100-j)]));e=m.observe(f(90,[obj('x',90)]));eq(e[0].reason,'frame-gap');eq(m.inspect().length,0);
m=make();for(let j=1;j<=4;j++)m.observe(f(j*15,[obj('x',100-j)]));e=m.observe(f(75,[obj('x',90)],{actor:'B'}));eq(e[0].reason,'scope-or-clock');eq(m.stats().pending,1);e=m.observe(f(75,[obj('x',90)]));eq(m.stats().pending,1);
m=make();for(let j=1;j<=4;j++)m.observe(f(j*15,[obj('x',100-j,'still')]));eq(m.stats().pending,0);
m=make();for(let j=1;j<=4;j++)m.observe(f(j*15,[obj('x',100-j)]));e=m.observe(f(75,[obj('x',90,'moving','different')]));eq(e[0].reason,'object-or-observer-changed');
m=make();for(let j=1;j<=4;j++)m.observe(f(j*15,[obj('x',100-j)]));e=m.observe(f(75,[obj('x',90),obj('x',91)]));eq(e[0].reason,'unknown-or-malformed');
m=make();for(let j=1;j<=4;j++)m.observe(f(j*15,[obj('x',100-j)]));e=m.observe(f(75,[],{awake:false}));eq(e[0].reason,'unknown-or-malformed');
m=make();for(let j=1;j<=4;j++)m.observe(f(j*15,[obj('x',100-j)]));e=m.observe(f(60,[obj('x',90)]));eq(e[0].reason,'nonmonotone');eq(m.stats().pending,1);e=m.close();eq(e[0].reason,'scope-ended');eq(m.inspect().length,0);
m=make();episode(m,'same',0);episode(m,'same',120);episode(m,'same',240);r=episode(m,'new',360);eq(r.q.conditionalDistinct,1);eq(r.q.conditionalCount,1);eq(r.q.supported,false);
console.log(checks+' actor-local visible range forecasting and censor safeguards passed');
