import a from 'node:assert/strict';import {createObservedReplacementMemory} from './observed-replacement.mjs';
const s={actor:'A',session:'s',epoch:0,scene:'v'},o=(id,x,motion='moving',shape='source')=>({id,scene:'v',position:{x,y:0},appearance:{shape,color:'c',texture:'t'},motion,count:1}),fr=(t,objects,anchors=[],extra={})=>({...s,t,at:t/60,awake:true,position:{x:0,y:0},objects,seenAnchors:anchors,...extra}),src='x',succ='y',pair=(id,x)=>({id,position:{x,y:0}}),make=()=>createObservedReplacementMemory(s,(_,r)=>r);
let checks=0;function eq(x,y){a.deepEqual(x,y);checks++;}
function initial(m,offset=0,source=src,shift=0,motion='moving'){for(let i=1;i<=3;i++)m.receive(fr(offset+15*i,[o(source,10+shift+i,motion)]));}
function confirm(m,offset=0,source=src,target=succ,shift=0){let e=m.receive(fr(offset+60,[o(target,13+shift,'still','new')],[pair(source,13+shift)]));eq(e.at(-1).reason,'candidate-pair');m.receive(fr(offset+75,[o(target,13+shift,'still','new')],[pair(source,13+shift)]));e=m.receive(fr(offset+90,[o(target,13+shift,'still','new')],[pair(source,13+shift)]));eq(e.at(-1).reason,'tentative-replacement');return e.at(-1).record;}
let m=make();initial(m);let z=confirm(m);eq(z.source,src);eq(z.successor,succ);eq(z.authority,false);eq(z.uncertain,true);eq(m.inspect().records.length,1);
const own=(r,i)=>({...s,sourceTarget:r.successor,sourceCue:r.successorCue,outputTarget:'output'+i,outputCue:'own cue',firstMotor:'pull',secondMotor:'sample',ingestionId:'i'+i,feedbackId:'f'+i,recognitionEvent:i,acquiredAt:r.confirmedAt+1,sampledAt:r.confirmedAt+2,recognizedAt:r.confirmedAt+3,effect:'sustained',hunger:'easing',energy:'easing',thirst:'unchanged',pain:'none'});
eq(m.linkOwnBody({...own(z,1),actor:'B'}),null);
eq(m.linkOwnBody({...own(z,1),sourceTarget:'unrelated'}),null);
eq(m.linkOwnBody({...own(z,1),acquiredAt:z.confirmedAt}),null);
eq(m.linkOwnBody({...own(z,1),pain:'aching'}),null);
eq(m.linkOwnBody({...own(z,1),effect:'no noticeable change'}),null);
const l=m.linkOwnBody(own(z,1));eq(l.uncertain,true);eq(l.authority,false);eq(m.linkOwnBody(own(z,1)),null);
eq(m.query({...s,sourceCue:z.sourceCue,at:20}).reason,'insufficient-own-linked-experience');
initial(m,120,'x2',20);let z2=confirm(m,120,'x2','y2',20);m.linkOwnBody(own(z2,2));eq(m.query({...s,sourceCue:z.sourceCue,at:20}).reason,'tentative-repeated-linked-transformation');eq(m.query({...s,sourceCue:z.sourceCue,at:z2.confirmedAt}).reason,'insufficient-own-linked-experience');
m=make();initial(m,0,src,0,'still');let e=m.receive(fr(60,[o(succ,13,'still','new')],[pair(src,13)]));eq(e.at(-1).reason,'no-new-pair');eq(m.inspect().records.length,0);
m=make();initial(m);e=m.receive(fr(60,[o(succ,13,'still','new')],[]));eq(e.at(-1).reason,'no-new-pair');
m=make();initial(m);e=m.receive(fr(60,[o(succ,50,'still','new')],[pair(src,13)]));eq(e.at(-1).reason,'no-new-pair');
m=make();initial(m);e=m.receive(fr(60,[o(succ,13,'still','new'),o('another',14,'still','new')],[pair(src,13)]));eq(e.at(-1).reason,'no-new-pair');
m=make();initial(m);m.receive(fr(60,[o(succ,13,'still','new')],[pair(src,13)]));e=m.receive(fr(75,[o(src,13),o(succ,13,'still','new')],[pair(src,13)]));eq(e[0].reason,'source-returned-or-successor-changed');
m=make();initial(m);m.receive(fr(60,[o(succ,13,'still','new')],[pair(src,13)]));e=m.receive(fr(75,[o(succ,13,'moving','new')],[pair(src,13)]));eq(e[0].reason,'source-returned-or-successor-changed');
m=make();initial(m);m.receive(fr(60,[o(succ,13,'still','new')],[pair(src,13)]));e=m.receive(fr(90,[o(succ,13,'still','new')],[pair(src,13)]));eq(e[0].reason,'visibility-gap-or-observer-step');eq(m.inspect().records.length,0);
m=make();initial(m);m.receive(fr(60,[o(succ,13,'still','new')],[pair(src,13)]));e=m.receive(fr(75,[o(succ,13,'still','new')],[],{awake:false}));eq(e[0].reason,'unobserved-or-ambiguous-frame');
m=make();initial(m);m.receive(fr(60,[o(succ,13,'still','new')],[pair(src,13)]));e=m.receive(fr(75,[o(succ,13,'still','new')],[pair(src,13)],{actor:'B'}));eq(e[0].reason,'scope-or-clock');eq(m.stats().pending,1);
console.log(checks+' observable replacement and linked personal consequence safeguards passed');
