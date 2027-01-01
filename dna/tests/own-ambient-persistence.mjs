import {readFileSync} from 'node:fs';
import a from 'node:assert/strict';import {assessOwnAmbientPersistence as assess,AMBIENT_PERSISTENCE_RULES as R} from '../experimental.mjs';
const scope={actor:'one',session:'s',epoch:0,scene:'valley'},cue={id:'observed',motion:'still',position:{x:80,y:0},appearance:{shape:'x',texture:'y',color:'z'}},body={thermal:'shivering',thirst:'quenched',hunger:'content',energy:'waning',stamina:'easy breathing',fatigue:'fresh',sleepiness:'alert',sleep:'awake',pain:'none',overall:'uncomfortable'},ambient={weather:'rainy',timeOfDay:'night',warmth:'comfortable',wind:'calm',precipitation:'none'},base={...scope,at:12.5,position:{x:80,y:0},cues:[cue],lifecycle:'AWAKE',body,ambient,strain:62};
const goal={...scope,cue:{id:cue.id,position:cue.position,appearance:['x','y','z']},expectation:{expected:['comfortable','calm','none'],support:1,distinctFeatures:1,authority:false},mode:'cold',arrived:true,arrivedAt:12,arrival:{...scope,endedAt:12,event:10,paid:1},retired:false,waits:0,paidWaits:[]};
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++};
eq(assess(base,goal).regulation.kind,'initial-bounded-test');
const rows=Array.from({length:9},(_,i)=>({...scope,action:'wait',code:'WAITED',originCue:cue.id,mode:'cold',event:11+i,startedAt:12.5+6*i,endedAt:17.5+6*i,paid:5,startingStrain:62-i*.4,endingStrain:62-(i+1)*.4}));
const last=rows.at(-1),g={...goal,waits:9,paidWaits:rows.slice(-R.recentLimit),lastPaidWait:{event:last.event,endedAt:last.endedAt,startingStrain:last.startingStrain,endingStrain:last.endingStrain}},f={...base,at:last.endedAt+.5,strain:last.endingStrain-.05};
const yes=assess(f,g);eq(yes.reason,'eligible');eq(yes.regulation.kind,'continue-from-own-paid-easing');eq(yes.regulation.distinctPaid,8);ok(Math.abs(yes.regulation.rate-.08)<1e-10);ok(Math.abs(yes.regulation.expectedEasing-.4)<1e-10);
for(const [k,v] of Object.entries({thermal:'comfortable',thirst:'dry mouth',energy:'depleted',hunger:'ravenous',stamina:'winded',fatigue:'weary',sleepiness:'sleepy',pain:'severe'}))eq(assess({...f,body:{...body,[k]:v}},g).reason,'body-or-goal');
eq(assess({...f,actor:'other'},g).reason,'scope-or-arrival');eq(assess(f,{...g,retired:true}).reason,'scope-or-arrival');eq(assess(f,{...g,arrival:{...g.arrival,endedAt:11}}).reason,'scope-or-arrival');eq(assess(f,{...g,arrival:{...g.arrival,paid:0}}).reason,'scope-or-arrival');
eq(assess({...f,cues:[]},g).reason,'feature-not-currently-local');eq(assess({...f,ambient:{...ambient,warmth:'cold'}},g).reason,'predicted-ambient-not-experienced');
eq(assess(f,{...g,paidWaits:[]}).reason,'missing-private-paid-evidence');eq(assess(f,{...g,paidWaits:rows}).reason,'missing-private-paid-evidence');
for(const patch of [{actor:'other'},{session:'other'},{epoch:1},{scene:'elsewhere'},{action:'move'},{originCue:'different'},{mode:'hot'},{code:'ACTION_TIMEOUT'},{paid:0},{paid:6},{endedAt:f.at},{endingStrain:90},{event:8},{startedAt:1}]){
 const xs=structuredClone(g.paidWaits);Object.assign(xs[1],patch);eq(assess(f,{...g,paidWaits:xs}).reason,'invalid-or-non-easing-receipt');
}
eq(assess({...f,at:last.endedAt+8.1},g).reason,'continuity-or-current-regression');eq(assess({...f,strain:last.endingStrain+.1},g).reason,'continuity-or-current-regression');eq(assess(f,{...g,lastPaidWait:{...g.lastPaidWait,event:2}}).reason,'continuity-or-current-regression');
console.log(checks+' own paid ambient persistence guards passed');

a.deepEqual(readFileSync(new URL('../experimental/own-ambient-persistence.mjs',import.meta.url)),readFileSync(new URL('../../docs/research/bottom-up-2027-01-01-integrated-native-genome/adaptive-ambient/own-ambient-persistence.mjs',import.meta.url)));
