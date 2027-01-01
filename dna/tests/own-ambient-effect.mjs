import {readFileSync} from 'node:fs';
import a from 'node:assert/strict';import {createOwnAmbientEffectMemory as create,AMBIENT_EFFECT_RULES as R} from '../experimental.mjs';
const s={actor:'one',session:'local',epoch:0,scene:'valley'},p=(x,y=0)=>({x,y}),ambient=['comfortable','calm','none'],appearance=['rough','arch','gray'],record=(e,id,ending=59)=>({...s,event:e,cueId:id,appearance,ambient,afterAmbient:ambient,mode:'cold',bodyBefore:'shivering',bodyAfter:'shivering',startedAt:e*6,endedAt:e*6+5,observedAt:e*6+5.1,action:'wait',code:'WAITED',paid:5,startingStrain:60,endingStrain:ending,position:p(80),afterPosition:p(80),cuePoint:p(80)});
const q={...s,at:20,cueId:'one',appearance,ambient,mode:'cold',bodyBefore:'shivering',seconds:5};
const m=create(s,{},(_,r)=>r);let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++};
eq(m.recall(q).reason,'insufficient-distinct-features');ok(m.receive(record(1,'one')));eq(m.recall({...q,at:11}).reason,'insufficient-distinct-features');eq(m.recall(q).expectedEasing,1);eq(m.recall(q).level,'exact-feature');eq(m.recall({...q,cueId:'new'}).reason,'insufficient-distinct-features');ok(m.receive(record(2,'two',58)));eq(m.recall({...q,cueId:'new'}).level,'observed-feature-generalization');eq(m.recall({...q,cueId:'new'}).expectedEasing,1.5);eq(m.recall({...q,actor:'other'}).reason,'scope-or-invalid');eq(m.recall({...q,mode:'hot'}).reason,'insufficient-distinct-features');eq(m.recall({...q,ambient:['cold','calm','none']}).reason,'insufficient-distinct-features');eq(m.recall({...q,bodyBefore:'dangerously cold'}).reason,'insufficient-distinct-features');
const n=create(s,{},(_,r)=>r);ok(n.receive(record(1,'one')));ok(n.receive(record(2,'one',61)));eq(n.recall(q).reason,'contradictory-own-effects');
for(const patch of [{actor:'other'},{session:'stale'},{epoch:1},{scene:'elsewhere'},{cueId:''},{appearance:[]},{afterAmbient:['cold','calm','none']},{event:0},{observedAt:20},{observedAt:10},{startedAt:20},{paid:0},{paid:6},{action:'move'},{code:'ACTION_TIMEOUT'},{startingStrain:-1},{endingStrain:NaN},{afterPosition:p(100)},{cuePoint:p(140)}]){
 const c=create(s,{},(_,r)=>r);eq(c.receive({...record(1,'one'),...patch}),null);
}
const c=create(s,{},(_,r)=>r);for(let i=1;i<=70;i++)ok(c.receive(record(i,'one')));eq(c.inspect().length,R.limit);eq(c.inspect()[0].event,7);c.close();eq(c.inspect(),[]);eq(c.recall(q).reason,'scope-or-invalid');
console.log(checks+' own paid environmental effect memory guards passed');

a.deepEqual(readFileSync(new URL('../experimental/own-ambient-effect.mjs',import.meta.url)),readFileSync(new URL('../../docs/research/bottom-up-2027-01-01-integrated-native-genome/adaptive-ambient/own-ambient-effect.mjs',import.meta.url)));
