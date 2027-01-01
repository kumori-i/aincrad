import {readFileSync} from 'node:fs';
import a from 'node:assert/strict';import {learnedAmbientApproach as approach,learnedAmbientStay as stay} from '../experimental.mjs';
const cue={id:'observed',motion:'still',position:{x:80,y:0},appearance:{shape:'x',texture:'y',color:'z'}},sc={actor:'a',session:'s',epoch:0,scene:'scene'},body={thermal:'shivering',thirst:'quenched',hunger:'content',energy:'waning',stamina:'easy breathing',fatigue:'fresh',sleepiness:'alert',sleep:'awake',pain:'none',overall:'uncomfortable'},f={...sc,position:{x:0,y:0},at:10,cues:[cue],lifecycle:'AWAKE',ambient:{weather:'rainy',timeOfDay:'night',warmth:'cold',wind:'breezy',precipitation:'rain'},body,strain:62};
const prediction={expected:['comfortable','calm','none'],support:1,distinctFeatures:1,authority:false},recall=q=>q.actor==='a'&&q.session==='s'?prediction:null;
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;};
const result=approach(f,recall);eq(result.reason,'eligible');eq(result.cue.id,cue.id);eq(result.query.ambient,['cold','breezy','rain']);eq(result.authority,false);
for(const [k,v] of Object.entries({thermal:'cold',thirst:'dry mouth',hunger:'ravenous',energy:'depleted',stamina:'winded',fatigue:'weary',sleepiness:'sleepy',sleep:'sleeping',pain:'severe',overall:'recovering'}))eq(approach({...f,body:{...body,[k]:v}},recall).reason,'body-or-scope');
eq(approach({...f,lifecycle:'SLEEPING'},recall).reason,'body-or-scope');eq(approach({...f,actor:'peer'},recall).reason,'no-prior-useful-visible-cue');eq(approach({...f,cues:[]},recall).reason,'no-prior-useful-visible-cue');eq(approach(f,()=>null).reason,'no-prior-useful-visible-cue');eq(approach(f,()=>({...prediction,expected:['cold','calm','none']})).reason,'no-prior-useful-visible-cue');eq(approach(f,()=>({...prediction,authority:true})).reason,'no-prior-useful-visible-cue');
const goal={arrived:true,mode:'cold',cue:result.cue,expectation:prediction,arrivedAt:12,waits:0},inside={...f,at:13,position:{x:80,y:0},ambient:{...f.ambient,warmth:'comfortable',wind:'calm',precipitation:'none'}};
eq(stay(inside,goal).reason,'eligible');eq(stay(inside,{...goal,arrived:false}).reason,'body-or-goal');eq(stay({...inside,at:11},goal).reason,'body-or-goal');eq(stay({...inside,cues:[]},goal).reason,'feature-not-currently-local');eq(stay({...inside,ambient:f.ambient},goal).reason,'predicted-ambient-not-experienced');eq(stay(inside,{...goal,waits:1}).reason,'no-own-paid-easing');eq(stay(inside,{...goal,waits:1,lastPaidWait:{endedAt:12.9,startingStrain:62,endingStrain:62.1}}).reason,'no-own-paid-easing');eq(stay(inside,{...goal,waits:1,lastPaidWait:{endedAt:12.9,startingStrain:62,endingStrain:61.5}}).reason,'eligible');eq(stay(inside,{...goal,waits:6}).reason,'body-or-goal');
eq(approach({...f,cues:[{...cue,position:{x:401,y:0}}]},recall).reason,'no-prior-useful-visible-cue');
eq(approach(f,()=>({...prediction,expected:['comfortable']})).reason,'no-prior-useful-visible-cue');
eq(approach({...f,body:{...body,thermal:'overheated'},ambient:{...f.ambient,warmth:'hot'}},recall).mode,'hot');
eq(stay(inside,{...goal,waits:-1}).reason,'body-or-goal');
eq(stay(inside,{...goal,arrivedAt:undefined}).reason,'body-or-goal');
eq(stay(inside,{...goal,waits:1,lastPaidWait:{endedAt:NaN,startingStrain:62,endingStrain:61}}).reason,'no-own-paid-easing');
console.log(checks+' learned ambient care guards passed');

a.deepEqual(readFileSync(new URL('../experimental/learned-ambient-intention.mjs',import.meta.url)),readFileSync(new URL('../../docs/research/bottom-up-2027-01-01-integrated-native-genome/thermal-choice/learned-ambient-intention.mjs',import.meta.url)));
