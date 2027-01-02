import a from 'node:assert/strict';import {createScenePortRegistryFactory as registry} from '../experimental/scene-port-registry.mjs';import {createPrivateHeldGestureMemory as model} from '../experimental/private-held-gesture-memory.mjs';
const f=registry(scope=>{let p=null;const m=model(scope,{attest:(_,x)=>x===p?x:null});return {m,receive(x,frames){p=x;try{return m.remember(frames,x)}finally{p=null}},close(){m.close()}};});
const a0={actor:'aster',session:'a',epoch:0},m0={actor:'mira',session:'m',epoch:0},A=f(a0),M=f(m0),a1={...a0,scene:'valley'},m1={...m0,scene:'valley'},a2={...a0,scene:'cave'};
const x=A.get(a1),y=M.get(m1),z=A.get(a2),fs=Array.from({length:5},(_,i)=>({t:15+i*15,visibility:'handling',geometry:{body:{x:1,y:2}},item:{id:'sample',position:{x:10+i,y:2}}})),r={...a1,start:1,end:80,event:1,motor:'generic',target:'sample',paid:1};
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++};
eq(x.receive(r,fs).ok,true);eq(x.m.inspect().length,1);eq(y.m.inspect().length,0);eq(z.m.inspect().length,0);eq(A.get(m1),null);eq(y.receive(r,fs).ok,false);eq(z.receive(r,fs).ok,false);eq(A.get(a1),x);eq(M.get(m1),y);
const begin={...a1,peer:'mira',target:'other',start:100,before:{t:85,peer:'mira',visibility:'still'}},token=x.m.beginPeer(begin);a.ok(token);checks++;eq(y.m.finishPeer(token,{...m1}).reason,'unknown-or-closed-observation');eq(z.m.finishPeer(token,{...a2}).reason,'unknown-or-closed-observation');A.close();eq(x.m.inspect(),[]);eq(A.get(a1),null);eq(x.m.finishPeer(token,begin).reason,'unknown-or-closed-observation');eq(y.m.inspect(),[]);M.close();
const aNext={actor:'aster',session:'a2',epoch:1},next=f(aNext);eq(next.get({...aNext,scene:'valley'}).m.inspect(),[]);eq(next.get(a1),null);
console.log(JSON.stringify({checks}));
