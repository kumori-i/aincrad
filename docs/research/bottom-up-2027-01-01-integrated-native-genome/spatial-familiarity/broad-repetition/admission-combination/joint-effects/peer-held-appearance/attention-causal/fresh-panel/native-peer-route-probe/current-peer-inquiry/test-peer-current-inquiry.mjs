import a from 'node:assert/strict';import {assessCurrentPeerInquiry as assess} from './peer-current-inquiry.mjs';
const s={actor:'a',session:'s',epoch:0,scene:'v'},p={x:300,y:0},pos={x:0,y:0},body={overall:'settled',hunger:'content',thirst:'quenched',energy:'steady',thermal:'comfortable',stamina:'easy breathing',fatigue:'fresh',sleepiness:'alert',pain:'none',sleep:'awake'},base={action:{type:'move',target:{x:100,y:0}},score:5.7,origin:{objectId:'x'}},q={actor:'a',scope:s,t:101,at:4,position:pos,peer:{id:'b',position:p},prior:{t:100,at:3.9,position:pos,peer:{id:'b',position:p}},distance:300,body,lifecycle:'AWAKE',optional:true,used:false,protected:false,currentKnownUseful:false,route:{type:'move',target:{x:295,y:0}},alreadyOffered:false,base,choices:[base]},w={observer:'a',session:'s',epoch:0,scene:'v',peer:'b',reason:'new-visible-peer-held-item',provenance:'observed-not-experienced',authority:false,uncertain:true,source:null,motor:null,target:'object:1',cue:'form',begin:50,t:65,at:2},go=(x=q,ws=[w],route=(_,x)=>x,obs=(_,x)=>x)=>assess(s,x,ws,route,obs);
let n=0;const eq=(x,y)=>{a.deepEqual(x,y);n++;};
let z=go();eq(z.reason,'eligible');eq(z.authority,false);eq(z.action,q.route);eq(z.ordinaryScore,4.8);eq(z.score,6.3);eq(z.index,null);eq(z.prior,w);
for(const edit of [{protected:true},{used:true},{optional:false},{currentKnownUseful:true},{lifecycle:'ASLEEP'},{body:{...body,thirst:'thirsty'}},{body:{...body,hunger:'hungry'}},{body:{...body,pain:'aching'}},{body:{...body,stamina:undefined}},{body:{...body,fatigue:undefined}},{body:{...body,sleepiness:undefined}},{scope:{...s,epoch:1}},{actor:'b'}])eq(go({...q,...edit}).reason,'scope-body-or-priority');
for(const edit of [{peer:{id:'a',position:p}},{prior:{...q.prior,peer:{id:'x',position:p}}},{prior:{...q.prior,t:70}},{prior:{...q.prior,at:4}},{prior:{...q.prior,position:{x:1,y:0}}}])eq(go({...q,...edit}).reason,'no-current-continuous-peer');
eq(go({...q,distance:301}).reason,'peer-out-of-range-or-already-near');
eq(go({...q,peer:{id:'b',position:{x:80,y:0}},distance:80}).reason,'peer-out-of-range-or-already-near');
eq(go({...q,peer:{id:'b',position:{x:401,y:0}},distance:401}).reason,'peer-out-of-range-or-already-near');
eq(go({...q,route:{type:'move',target:{x:100,y:0}}}).reason,'no-attested-native-route');
eq(go(q,[w],()=>null).reason,'no-attested-native-route');eq(go(q,[w],undefined,()=>null).reason,'no-own-observation');
eq(go(q,[]).reason,'no-own-observation');
for(const edit of [{observer:'b'},{session:'other'},{epoch:2},{scene:'other'},{peer:'c'},{source:'object:2'},{motor:'pull'},{authority:true},{uncertain:false},{provenance:'direct-experience'},{t:101},{at:4},{begin:65}])eq(go(q,[{...w,...edit}]).reason,'no-own-observation');
for(const score of [3,7]){const b={...base,score};eq(go({...q,base:b,choices:[b]}).reason,'no-social-near-tie');}
const ordinary={action:q.route,score:5.1,origin:null};
z=go({...q,alreadyOffered:true,choices:[base,ordinary]});eq(z.reason,'eligible');eq(z.index,1);eq(z.ordinaryScore,5.1);
eq(go({...q,alreadyOffered:false,choices:[base,ordinary]}).reason,'ambiguous-native-option');eq(go({...q,alreadyOffered:true,choices:[base,ordinary,ordinary]}).reason,'ambiguous-native-option');
const b={action:{type:'move',target:{x:290,y:0}},score:5.7,origin:null};eq(go({...q,base:b,choices:[b]}).reason,'ordinary-already-approaches');
console.log(n+' scoped current-peer inquiry safeguards passed');
