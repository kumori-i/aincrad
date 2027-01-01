import a from 'node:assert/strict';import {createVisualIdentityMotionMemory} from './visual-identity-motion.mjs';import {createPersistentObservedReplacementMemory} from './persistent-observed-replacement.mjs';
const s={actor:'A',session:'s',epoch:0,scene:'v'},o=(id,motion='still',shape='form',x=13)=>({id,scene:'v',position:{x,y:0},appearance:{shape,color:'c',texture:'t'},motion,count:1}),f=(t,objects,anchors=[],extra={})=>({...s,t,at:t/60,awake:true,position:{x:0,y:0},objects,seenAnchors:anchors,...extra}),make=()=>createVisualIdentityMotionMemory(s),replacement=()=>createPersistentObservedReplacementMemory(s,(_,r)=>r),anchor={id:'old',position:{x:13,y:0}};
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;};
let m=make();m.receive(f(15,[o('old','moving')]));for(let t=30;t<=1515;t+=15)m.receive(f(t,[o('old')]));let z=m.inspect()[0];eq(z.firstTick,15);eq(z.lastTick,1515);eq(z.lastMotion.t,15);eq(z.samples,101);
let e=m.receive(f(1530,[]));eq(e.previous[0].lastMotion.t,15);eq(m.inspect().length,0);
m.receive(f(1545,[o('old')]));eq(m.inspect()[0].lastMotion,null);
m=make();m.receive(f(15,[o('old','moving')]));m.receive(f(45,[o('old')]));eq(m.inspect()[0].lastMotion,null);
m=make();m.receive(f(15,[o('old','moving')]));m.receive(f(30,[o('old','still','changed')]));eq(m.inspect()[0].lastMotion,null);
m=make();m.receive(f(15,[o('old','moving')]));m.receive(f(30,[],[],{awake:false}));m.receive(f(45,[o('old')]));eq(m.inspect()[0].lastMotion,null);
m=make();m.receive(f(15,[o('old','moving')]));eq(m.receive(f(30,[o('old')],[],{actor:'B'})).reason,'scope-or-clock');eq(m.inspect()[0].lastMotion.t,15);
m=make();m.receive(f(15,[o('old','moving')]));eq(m.receive(f(15,[o('old')])).reason,'nonmonotone');eq(m.inspect()[0].lastMotion.t,15);
function start(model,motion='moving',gap=false){model.receive(f(15,[o('old',motion)]));for(let t=30;t<=1515;t+=15){if(gap&&t===750)continue;model.receive(f(t,[o('old')]));}}
function finish(model){const z=[];for(let t=1530;t<=1560;t+=15)z.push(...model.receive(f(t,[o('new','still','new form')],[anchor])));return z;}
let r=replacement();start(r);let rr=finish(r);eq(rr[0].reason,'candidate-pair');let obs=rr.at(-1).record;eq(obs.motionWitness.lastMotion.t,15);eq(obs.motionWitness.samples,101);eq(obs.successor,'new');eq(obs.authority,false);
r=replacement();start(r,'still');rr=finish(r);eq(rr.some(x=>x.reason==='tentative-replacement'),false);
r=replacement();start(r,'moving',true);rr=finish(r);eq(rr.some(x=>x.reason==='tentative-replacement'),false);
r=replacement();start(r);rr=r.receive(f(1530,[o('new','still','new form')],[]));eq(rr.some(x=>x.reason==='candidate-pair'),false);
r=replacement();start(r);rr=r.receive(f(1530,[o('new','still','new form'),o('two','still','new form',14)],[anchor]));eq(rr.some(x=>x.reason==='candidate-pair'),false);
r=replacement();start(r);r.receive(f(1530,[o('new','still','new form')],[anchor]));rr=r.receive(f(1545,[o('old'),o('new','still','new form')],[anchor]));eq(rr[0].reason,'source-returned-or-successor-changed');
r=replacement();start(r);r.receive(f(1530,[{...o("new","still","new form"),count:8}],[anchor]));r.receive(f(1545,[{...o("new","still","new form"),count:8}],[anchor]));rr=r.receive(f(1560,[{...o("new","still","new form"),count:7}],[anchor]));eq(rr[0].reason,"tentative-replacement");eq(rr[0].record.observedCounts,[8,8,7]);
r=replacement();start(r);r.receive(f(1530,[{...o("new","still","new form"),count:8}],[anchor]));rr=r.receive(f(1545,[{...o("new","still","new form"),count:9}],[anchor]));eq(rr[0].reason,"source-returned-or-successor-changed");
r=replacement();start(r);r.receive(f(1530,[{...o("new","still","new form"),count:8}],[anchor]));rr=r.receive(f(1545,[{...o("new","still","new form"),count:0}],[anchor]));eq(rr[0].reason,"source-returned-or-successor-changed");
r=replacement();start(r);r.receive(f(1530,[{...o("new","still","new form"),count:8}],[anchor]));rr=r.receive(f(1545,[{...o("new","still","changed"),count:7}],[anchor]));eq(rr[0].reason,"source-returned-or-successor-changed");
console.log(checks+' continuous visible identity and long-motion-history safeguards passed');
