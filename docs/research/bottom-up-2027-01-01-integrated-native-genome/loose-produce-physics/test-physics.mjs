import a from 'node:assert/strict';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkEcology,bindOzarkEcology,validateOzarkEcology} from './source/src/ozark-ecology.js';
import {interactEcologyObject,describeEcologyObject} from './source/src/ecology.js';
import {ECOLOGY_RULES as R} from './source/src/ecology-config.js';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const g=createOzarkWorldGeometry(),seed=74196,e0=createOzarkEcology(g,seed,0,{finiteAquatic:true}),clone=()=>bindOzarkEcology(structuredClone(e0),g);
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++;};const valid=e=>{const before=structuredClone(e);validateOzarkEcology(e,g,{seed,elapsed:0,finiteAquatic:true});eq(e,before);};
valid(e0);const report=[];
for(const kind of ['apple_tree','bramble']){
 const src=e0.plants.find(p=>p.kind===kind&&p.quantity>=2&&g.canOccupy(p.position.x,p.position.y,10));ok(src);
 const opt={actorId:'aster',position:{...src.position},scene:'valley',power:1,inventory:[]};
 const s=clone(),p=s.plants.find(p=>p.id===src.id),old=s.materials.length;const inventory=Array.from({length:DISCOVERY_RULES.capacity},(_,i)=>'object:'+(100000+i));
 const result=interactEcologyObject(s,p.id,'strike',{...opt,inventory});eq(result.ok,true);eq(result.code,'piece_displaced');ok(!Object.hasOwn(result,'materialId'));eq(p.quantity,src.quantity-1);eq(s.materials.length,old+1);eq(s.nextId,e0.nextId+1);eq(inventory.length,DISCOVERY_RULES.capacity);
 const out=s.materials.find(o=>o.id===result.resultObjectId);ok(out);eq(out.heldBy,null);eq(out.position,src.position);eq(out.scene,src.scene);ok(out.id!==src.id);ok(describeEcologyObject(s,out.id).count>0);valid(s);
 const pull=clone(),r=interactEcologyObject(pull,src.id,'pull',opt),held=pull.materials.find(o=>o.id===r.materialId);eq(r.code,'piece_detached');eq(held.heldBy,'aster');eq(pull.plants.find(p=>p.id===src.id).quantity,src.quantity-1);for(const k of ['materialType','massGrams','energyKcal','waterMl','digestHours','toxicity'])eq(out[k],held[k]);valid(pull);
 const grasp=interactEcologyObject(s,out.id,'grasp',opt);eq(grasp.code,'object_held');eq(out.heldBy,'aster');valid(s);
 const empty=clone();empty.plants.find(p=>p.id===src.id).quantity=0;const zero=structuredClone(empty);eq(interactEcologyObject(empty,src.id,'strike',opt).code,'object_struck');eq(empty,zero);
 const weak=clone(),w=structuredClone(weak);eq(interactEcologyObject(weak,src.id,'strike',{...opt,power:.5}).code,'object_struck');eq(weak,w);
 const far=clone(),f=structuredClone(far);eq(interactEcologyObject(far,src.id,'strike',{...opt,position:{x:src.position.x+1000,y:src.position.y+1000}}).ok,false);eq(far,f);
 const noId=clone();noId.nextId=1;const n=structuredClone(noId);eq(interactEcologyObject(noId,src.id,'strike',opt).code,'object_limit');eq(noId,n);
 const cap=clone();cap.materials=Array.from({length:R.maxMaterials},(_,i)=>({...structuredClone(out),heldBy:null,id:'object:'+(1e6+i)}));const c=structuredClone(cap);eq(interactEcologyObject(cap,src.id,'strike',opt).code,'object_limit');eq(cap,c);
 const invalid=clone(),bp=invalid.plants.find(p=>p.id===src.id);bp.position={x:g.bounds.maxX-2,y:0};const bad=structuredClone(invalid);
 eq(interactEcologyObject(invalid,src.id,'strike',{...opt,position:{...bp.position}}).code,'object_out_of_reach');eq(invalid,bad);
 report.push({kind,source:src.id,stock:src.quantity,loose:out.id,heldByBeforeGrasp:null,mirrorPullStock:true});
}
const grass=e0.plants.find(p=>p.kind==='grass');ok(grass);const gr=clone(),before=structuredClone(gr);eq(interactEcologyObject(gr,grass.id,'strike',{actorId:'aster',position:grass.position,scene:'valley',power:1}).code,'object_struck');eq(gr,before);
console.log(JSON.stringify({checks,report},null,2));
