import a from 'node:assert/strict';import {createConsolidatedLocationFamiliarity as create,CONSOLIDATED_LOCATION_RULES as R} from './consolidated-location-familiarity.mjs';import {createVisibleLocationFamiliarity as base} from './visible-location-familiarity.mjs';
const s={actor:'a',session:'s',epoch:0,scene:'v'},c=(id,x=100,shape='form')=>({id,position:{x,y:0},appearance:{shape,texture:'t',color:'c'},motion:'still'}),f=(t,cues,p={x:0,y:0},extra={})=>({...s,t,at:t/60,position:p,cues,awake:true,...extra}),q=(m,t,p={x:0,y:0},extra={})=>m.query({...s,t,at:t/60,position:p,...extra});
let n=0;const eq=(x,y)=>{a.deepEqual(x,y);n++;};const ok=x=>{a.ok(x);n++;};
let m=create(s),b=base(s),t=0,retained=[];
for(let i=0;i<R.limit;i++){const cues=[c('loc'+i)];for(let j=0;j<2;j++){t+=15;m.receive(f(t,cues));b.receive(f(t,cues));}eq(q(m,t+1),q(b,t+1));retained.push('loc'+i);}
eq(m.stats().retained,R.limit);eq(m.stats().archiveSetBits,0);
let discovered=0,suppressed=0;
for(let i=R.limit;i<2048;i++){const cues=[c('loc'+i)];for(let j=0;j<2;j++){t+=15;m.receive(f(t,cues));b.receive(f(t,cues));}const v=q(m,t+1);if(v.candidates.length===1){eq(v.candidates[0].id,'loc'+i);discovered++;}else suppressed++;ok(m.stats().retained<=R.limit);}
eq(b.stats().saturated,true);eq(m.stats().saturated,false);ok(discovered>1800);eq(m.stats().archiveBytes,4096);ok(m.stats().archiveFill>0);const during=m.stats();
for(let i=0;i<128;i++){const cues=[c('loc'+i)];for(let j=0;j<2;j++){t+=15;m.receive(f(t,cues));}eq(q(m,t+1).candidates.length,0);}
eq(m.stats().archiveBytes,4096);ok(m.stats().retained<=R.limit);eq(q(m,t+1,{x:0,y:0},{actor:'b'}).candidates.length,0);
let own=create(s);own.receive(f(15,[c('visited')],{x:80,y:0}));own.receive(f(30,[c('visited')],{x:80,y:0}));eq(q(own,31,{x:80,y:0}).candidates.length,0);
for(let i=0;i<140;i++){const z=45+i*15;own.receive(f(z,[c('else'+i)]));}own.receive(f(2145,[c('visited')]));own.receive(f(2160,[c('visited')]));eq(q(own,2161).candidates.length,0);
const fresh=create({...s,actor:'b'});fresh.receive({...f(15,[c('visited')]),actor:'b'});fresh.receive({...f(30,[c('visited')]),actor:'b'});eq(q(fresh,31,{x:0,y:0},{actor:'b'}).candidates.length,1);
m.close();eq(m.inspect().length,0);eq(m.stats().archiveSetBits,0);eq(q(m,t+1).candidates.length,0);
console.log(JSON.stringify({guards:n,initialDetailedExact:R.limit,newIdentityOpportunities:discovered,suppressed,retiredHistory:during,retiredReentries:128,archiveBytes:4096,baselineSaturated:true}));
