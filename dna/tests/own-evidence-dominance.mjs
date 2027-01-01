import a from 'node:assert/strict';import {compareOwnEvidence as compare} from '../experimental/own-evidence-dominance.mjs';
const scope={actor:'subject-1',session:'life-1',epoch:0,scene:'domain'},q={...scope,target:'new',cue:'vector-cue',at:10};
const c={index:2,motor:'action-B',score:.8,opaqueHostProof:'permitted'},records=[
 {motor:'action-A',target:'first',event:1,sequence:1,effect:'unchanged'},
 {motor:'action-A',target:'second',event:2,sequence:2,effect:'unchanged'},
 {motor:'action-B',target:'third',event:3,sequence:3,effect:'changed'},
 {motor:'action-B',target:'fourth',event:4,sequence:4,effect:'changed'}
].map(x=>({...scope,cue:q.cue,at:3,startedAt:2,paid:1,...x}));
const category=e=>e==='changed'?'observed-change':e==='unchanged'?'observed-no-change':'unknown';
let n=0;const eq=(x,y)=>{a.deepEqual(x,y);n++;},run=(r=records,cs=[c],v=q,attest=(_,r)=>r,proof=(_,x)=>x,cat=category)=>compare(scope,v,'action-A',cs,r,proof,attest,cat);
let z=run();eq(z.reason,'eligible');eq(z.authority,false);eq(z.best.option,c);eq(z.prior.distinct,2);eq(z.best.effects.distinct,2);
eq(run(records.slice(1)).reason,'no-consistent-prior-no-change');eq(run(records.slice(0,3)).reason,'no-dominating-own-effect');
eq(run(records.map(x=>x.event===4?{...x,target:'third'}:x)).reason,'no-dominating-own-effect');
eq(run(records.map(x=>x.event===4?{...x,target:'new'}:x)).reason,'no-dominating-own-effect');
eq(run(records.map(x=>x.event===4?{...x,at:10}:x)).reason,'no-dominating-own-effect');
eq(run(records.map(x=>x.event===4?{...x,actor:'peer'}:x)).reason,'no-dominating-own-effect');
eq(run(records.map(x=>x.event===4?{...x,scene:'other'}:x)).reason,'no-dominating-own-effect');
eq(run(records.map(x=>x.event===4?{...x,cue:'different'}:x)).reason,'no-dominating-own-effect');
eq(run([...records,{...records[3],event:5,sequence:5,effect:'unknown'}]).reason,'no-dominating-own-effect');
eq(run([...records,{...records[0],event:5,sequence:5,effect:'changed'}]).reason,'no-consistent-prior-no-change');
eq(run(records,[c],q,(_,x)=>x.event===4?null:x).reason,'no-dominating-own-effect');
eq(run(records,[c],q,(_,x)=>x,()=>null).reason,'no-dominating-own-effect');
eq(run(records,[c,c]).reason,'ambiguous-candidate');
eq(run(records,[c],{...q,epoch:2}).reason,'invalid');
eq(run(records.map(x=>x.event===4?{...x,paid:0}:x)).reason,'no-dominating-own-effect');
eq(run(records.map(x=>x.event===4?{...x,event:3}:x)).reason,'no-dominating-own-effect');
eq(run(records,[c],q,(_,x)=>x,(_,x)=>x,()=> 'unknown').reason,'no-consistent-prior-no-change');
console.log(n+' world-neutral own-evidence scope, candidate attestation and conflict guards passed');
