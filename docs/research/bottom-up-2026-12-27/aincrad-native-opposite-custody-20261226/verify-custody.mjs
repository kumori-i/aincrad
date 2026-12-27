import a from 'node:assert/strict';
import {extractionOriginError,ownExtractionOrigins} from './source/src/food-source-caution.js';
const x={type:'action',id:1,at:4,details:{action:{type:'pull',targetId:'object:1'},result:{ok:true,code:'piece_displaced',resultObjectId:'object:2',durationSeconds:4}}};
const e={id:1,actionId:1,at:4,primitive:'pull',targetId:'object:1',...x.details.result};
const npc=()=>({elapsed:4,discovery:{experiments:[structuredClone(e)]},memory:{experience:[structuredClone(x)]}});
let checks=0;const test=(n,f)=>{f();checks++;console.log('PASS',n)};
test('exact loose successor pair not a malformed acquisition and not an origin',()=>{const n=npc();a.equal(extractionOriginError(n),null);a.deepEqual(ownExtractionOrigins(n),[])});
for(const [name,mutate] of [
 ['orphan experiment',n=>n.memory.experience=[]],
 ['orphan receipt',n=>n.discovery.experiments=[]],
 ['duplicate experiment',n=>n.discovery.experiments.push(structuredClone(e))],
 ['duplicate receipt',n=>n.memory.experience.push(structuredClone(x))],
 ['mismatched successor',n=>n.memory.experience[0].details.result.resultObjectId='object:3'],
 ['same successor as source',n=>{n.memory.experience[0].details.result.resultObjectId='object:1';n.discovery.experiments[0].resultObjectId='object:1'}],
 ['false possession claim',n=>{n.memory.experience[0].details.result.materialId='object:2';n.discovery.experiments[0].materialId='object:2'}],
 ['unequal duration',n=>n.memory.experience[0].details.result.durationSeconds=3],
 ['unknown code',n=>{n.memory.experience[0].details.result.code='object_struck';n.discovery.experiments[0].code='object_struck'}]
])test(name,()=>{const n=npc();mutate(n);a.notEqual(extractionOriginError(n),null)});
test('ordinary acquisition remains a valid origin',()=>{
 const n=npc();for(const p of [n.discovery.experiments[0],n.memory.experience[0].details.result]){p.code='piece_detached';p.materialId='object:2';delete p.resultObjectId;}
 a.equal(extractionOriginError(n),null);a.equal(ownExtractionOrigins(n).length,1);
});
console.log('Custody guards',checks);
