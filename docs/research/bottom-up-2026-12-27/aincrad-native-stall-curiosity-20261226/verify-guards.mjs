import a from 'node:assert/strict';import fs from 'node:fs';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {createNpc} from './source/src/npc-state.js';
import {bindOzarkWorldAgent} from './source/src/ozark-agent-world.js';
import {noteTimeoutRoutePaid,finishTimeoutRouteEvidence,latestWaterStall,timeoutRouteBlocks} from './source/src/timeout-route-evidence.js';
import {compatibleBody} from './source/src/stall-curiosity.js';
const g=createOzarkWorldGeometry(),s=createOzarkState(g,{communicationSeed:552});
const site=JSON.parse(fs.readFileSync('panel.json'))[4];
function fixture({paid=10,elapsed=12,progress=0,traversal='wading',resistance='resisted',footing='shallow-water',code='ACTION_TIMEOUT',keep=true}={}){
 const n=Object.assign(createNpc({id:'mira',mode:'discovery',seed:site.seed}),{position:{...site.mira}});s.agents=[n];bindOzarkWorldAgent(n,g,s);
 const from={...n.position},target={x:from.x+80,y:from.y};const active={request:{type:'move',target},index:1,startedAt:0,expiresAt:12};
 noteTimeoutRoutePaid(n,active,from,target,paid);n.elapsed=elapsed;n.position.x+=progress;
 const event={id:5,at:elapsed,type:'action',details:{scene:n.scene,action:active.request,result:{ok:false,code,movement:{traversal,resistance,footing}}}};
 if(keep)n.memory.experience.push(event);finishTimeoutRouteEvidence(n,active,event);return {n,event,target};
}
let tests=0;const test=(name,fn)=>{fn();tests++;console.log('PASS',name);};
test('exact live retained synthetic paid window',()=>{const {n,event}=fixture();a.equal(latestWaterStall(n)?.eventId,event.id);a.equal(timeoutRouteBlocks(n),null);});
for(const [label,params] of [['underpaid',{paid:7}],['meaningful progress',{progress:30}],['short deadline',{elapsed:7}],['not timeout',{code:'ROUTE_BLOCKED'}],['not retained',{keep:false}],['not water',{traversal:'walking'}],['not resisted',{resistance:'free'}],['not shallow water',{footing:'dry-ground'}]])
 test(label,()=>a.equal(latestWaterStall(fixture(params).n),null));
test('expired',()=>{const {n}=fixture();n.elapsed+=8.01;a.equal(latestWaterStall(n),null);});
test('changed epoch',()=>{const {n}=fixture();n.epoch++;a.equal(latestWaterStall(n),null);});
test('changed discovery identity',()=>{const {n}=fixture();n.discovery=structuredClone(n.discovery);a.equal(latestWaterStall(n),null);});
test('missing retained receipt',()=>{const {n}=fixture();n.memory.experience=[];a.equal(latestWaterStall(n),null);});
test('distant from original window',()=>{const {n}=fixture();n.position.x+=200;a.equal(latestWaterStall(n),null);});
test('no cross-actor or restored authority',()=>{const {n}=fixture(),copy=structuredClone(n);a.equal(latestWaterStall(copy),null);});
const body={overall:'settled',thirst:'quenched',hunger:'peckish',stamina:'easy breathing',fatigue:'fresh',sleepiness:'alert',sleep:'awake',energy:'steady',pain:'none',thermal:'comfortable'};
test('safe body',()=>a.equal(compatibleBody(body),true));
for(const [key,value] of Object.entries({overall:'urgent',thirst:'dry mouth',hunger:'ravenous',stamina:'exhausted',fatigue:'weary',sleepiness:'groggy',sleep:'dozing',energy:'depleted',pain:'severe',thermal:'dangerously cold'}))test('body veto '+key,()=>a.equal(compatibleBody({...body,[key]:value}),false));
console.log(tests+' synthetic guards');
