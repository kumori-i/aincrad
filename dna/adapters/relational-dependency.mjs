import {attestedRelation,pairContext} from './relation-evidence.mjs';
import {attestTravel} from './relational-travel-proof.mjs';
import {createDependencyLearner} from '../experimental/dependency-learner.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),clone=structuredClone;
const pick=(os,ids)=>ids.map(id=>os.find(o=>o.id===id));
const context=(views,id)=>{const p=pairContext(views,id);return p?{subject:p.subject.id,anchor:p.neighbor.id,key:p.key}:null;};
// Geometry, observation structure, movement verbs and proof belong to this host.
export const relationalDependencyAdapter=Object.freeze({
 read(actor,r){
  if(r?.request?.type==='move'){
   const x=attestTravel(actor,r);return x.ok?{boundary:true,evidence:x}:null;
  }
  let x=attestedRelation(actor,r);
  if(!same(r?.start?.position,r?.end?.position)||!same(r?.end?.position,r?.settled?.position)||!same(r?.start?.exits,r?.end?.exits)||!same(r?.end?.exits,r?.settled?.exits))return null;
  if(!x.ok){
   if(x.reason!=='ambiguous-pair')return null;
   // Exact paid proof and settled observation still bridge the interval.
   x={kind:'unknown',actor,token:clone(r.completion.token),event:r.event.id,target:r.request.targetId,verb:r.request.type,paidSeconds:r.completion.result.durationSeconds};
  }
  return {boundary:false,evidence:x};
 },
 views:s=>s.objects,
 ids:views=>views.map(o=>o.id),
 sameEntities:(a,b,ids)=>same(pick(a,ids),pick(b,ids)),
 context,
 afterKey:(ctx,x)=>{const k=JSON.parse(ctx.key);k[2]=x.to;return JSON.stringify(k);},
 location:s=>s.position
});
export function createRelationalDependencyLearner(actor,options){return createDependencyLearner(actor,relationalDependencyAdapter,options);}
