import a from 'node:assert/strict';
import {validResultObjectRow as valid,matchingResultObject as match} from './source/src/discovery-result-object.js';
import {attestedChange} from './outcome-rule.mjs';
let count=0;
function test(name,f){f();count++;console.log('PASS',name)}
const id='object:1',newId='object:2',r={ok:true,code:'piece_displaced',resultObjectId:newId,durationSeconds:4};
const e={...r,id:1,actionId:3,at:4,primitive:'strike',targetId:id};
const event={id:3,at:4,type:'action',details:{action:{type:'strike',targetId:id},result:{...r}}};
test('new physical successor',()=>a.ok(valid('strike',id,r)&&match(e,event)));
test('old carcass contract unchanged',()=>{const old={ok:true,code:'object_stopped_moving',resultObjectId:newId};a.ok(valid('strike',id,old));a.ok(match({...e,...old}, {...event,details:{...event.details,result:old}}));});
test('ordinary strike without successor remains ordinary',()=>a.ok(valid('strike',id,{ok:true,code:'object_struck'})));
for(const [name,change] of [
 ['missing result',x=>delete x.resultObjectId],['same identity',x=>x.resultObjectId=id],['malformed identity',x=>x.resultObjectId='bad'],
 ['failed action',x=>x.ok=false],['zero paid duration',x=>x.durationSeconds=0],['infinite paid duration',x=>x.durationSeconds=Infinity],
 ['negative paid duration',x=>x.durationSeconds=-1],['missing paid duration',x=>delete x.durationSeconds],
 ['possession claim',x=>x.materialId=newId],['ingestion claim',x=>x.ingestionId='ingestion:1'],['finished material claim',x=>x.finishedMaterial=true],
 ['generic strike with successor',x=>x.code='object_struck']
]) test(name,()=>{const x={...r};change(x);a.equal(valid('strike',id,x),false);});
test('valid loose pull matches only its own receipt',()=>{a.ok(valid('pull',id,r));const ep={...e,primitive:'pull'},act=structuredClone(event);act.details.action.type='pull';a.ok(match(ep,act));a.equal(match(ep,event),false);a.equal(match(e,act),false);});
test('loose pull cannot claim possession',()=>a.equal(valid('pull',id,{...r,materialId:newId}),false));
test('old carcass result not valid for pull',()=>a.equal(valid('pull',id,{ok:true,code:'object_stopped_moving',resultObjectId:newId}),false));
test('wrong primitive',()=>a.equal(valid('grasp',id,r),false));
test('missing both successor identities',()=>{const x={...e},y=structuredClone(event);delete x.resultObjectId;delete y.details.result.resultObjectId;a.equal(match(x,y),false);});
for(const [name,mutate] of [
 ['wrong event ID',x=>x.id=4],['wrong event time',x=>x.at=5],['wrong event type',x=>x.type='observed'],
 ['wrong receipt target',x=>x.details.action.targetId='object:3'],['wrong receipt primitive',x=>x.details.action.type='grasp'],
 ['mismatched successor',x=>x.details.result.resultObjectId='object:3'],['mismatched duration',x=>x.details.result.durationSeconds=3],
 ['missing receipt identity',x=>delete x.details.result.resultObjectId],['mismatched semantic code',x=>x.details.result.code='object_stopped_moving']
])test(name,()=>{const x=structuredClone(event);mutate(x);a.equal(match(e,x),false)});
const token={actor:'mira',session:'s',epoch:0,sequence:1},before={id,count:10},after={id,count:9},newObj={id:newId,count:1};
const actor={id:'mira',discovery:{experiments:[e]}},contact={request:event.details.action,dispatch:{admitted:true,token},completion:{token,eventId:3,result:r},start:{objects:[before]},end:{objects:[after,newObj]}};
test('attested new visible consequence',()=>a.ok(attestedChange(actor,contact)));
test('other actor cannot learn as firsthand',()=>a.equal(attestedChange({...actor,id:'aster'},contact),null));
test('no source decrement means no association',()=>a.equal(attestedChange(actor,{...contact,end:{objects:[before,newObj]}}),null));
test('no newly visible successor means no association',()=>a.equal(attestedChange(actor,{...contact,end:{objects:[after]}}),null));
test('already visible object means no association',()=>a.equal(attestedChange(actor,{...contact,start:{objects:[before,newObj]}}),null));
test('missing native experiment means no association',()=>a.equal(attestedChange({...actor,discovery:{experiments:[]}},contact),null));
console.log(count,'contract/evidence tests passed');
