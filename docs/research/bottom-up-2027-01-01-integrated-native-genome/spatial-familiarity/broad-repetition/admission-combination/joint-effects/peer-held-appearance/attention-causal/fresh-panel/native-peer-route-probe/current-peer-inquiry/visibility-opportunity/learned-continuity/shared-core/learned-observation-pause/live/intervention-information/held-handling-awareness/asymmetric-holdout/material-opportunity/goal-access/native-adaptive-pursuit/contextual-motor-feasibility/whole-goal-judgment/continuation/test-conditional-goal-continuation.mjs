import a from 'node:assert/strict';import {conditionalGoalContinuation as combine} from './conditional-goal-continuation.mjs';
const p=x=>({x,y:0}),w=x=>({point:p(x),terrain:'t',observedAt:0}),prefix={at:1,start:p(0),ground:'g0',motor:'a',body:{},waypoints:[w(10)]},sameGoal={kind:'same-endpoint',at:1,start:p(10),goal:p(10),waypoints:[]},suffix={kind:'observed-base-suffix',at:1,start:p(10),goal:p(20),motor:'b',waypoints:[w(20)]},calls=[],read=q=>{calls.push(q);return {authority:false,estimatedPaidSeconds:q.motor==='a'?1:2,segments:[{length:10,nextGround:'g1'}]}};let n=0;const eq=(x,y)=>{a.deepEqual(x,y);n++};
let z=combine(prefix,sameGoal,read);eq(z.estimatedTotalPaidSeconds,1);eq(z.authority,false);eq(calls.length,1);
z=combine(prefix,suffix,read);eq(z.estimatedTotalPaidSeconds,3);eq(calls.at(-1).ground,'g1');eq(calls.at(-1).at,1);eq(calls.at(-1).motor,'b');
eq(combine(prefix,{...suffix,start:p(11)},read).reason,'invalid-shared-goal-plan');eq(combine(prefix,{...suffix,goal:p(25)},read).reason,'no-known-shared-goal-continuation');eq(combine(prefix,{...suffix,kind:'unknown'},read).estimatedTotalPaidSeconds,null);
eq(combine(prefix,suffix,()=>({authority:false,estimatedPaidSeconds:1,segments:[{length:10,nextGround:null}]})).reason,'unknown-conditional-arrival-state');
eq(combine(prefix,suffix,()=>({authority:false,estimatedPaidSeconds:null,segments:[{length:10,nextGround:'g1'}]})).reason,'partial-shared-goal-estimate');
console.log(n+' common-goal conditional continuation and unknown-state guards passed');
