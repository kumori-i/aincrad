import {attestedRelation,pairContext} from './relation-evidence.mjs';
import {attestTravel} from './travel-proof.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),clone=structuredClone;
const contexts=views=>new Map(views.map(o=>[o.id,pairContext(views,o.id)]));
function context(views,id,index=contexts(views)){
 const p=index.get(id);if(!p)return null;
 const relatives=[];
 for(const o of views){
  if(o.id===id||o.id===p.neighbor.id)continue;
  const q=index.get(o.id);
  if(q?.neighbor.id!==p.neighbor.id)continue;
  // All shared-neighbor body identities and sensed properties are retained.
  relatives.push({id:o.id,appearance:o.appearance,radius:o.radius,count:o.count,motion:o.motion,band:q.band});
 }
 relatives.sort((a,b)=>a.id.localeCompare(b.id));
 if(!relatives.length||relatives.length>8)return null;
 return {self:p.subject,anchor:p.neighbor,relations:relatives};
}
function changed(before,after){
 if(!before||!after||!same(before.self,after.self)||!same(before.anchor,after.anchor)||before.relations.length!==after.relations.length)return false;
 let different=false;
 for(let i=0;i<before.relations.length;i++){
  const {band:a,...p}=before.relations[i],{band:b,...q}=after.relations[i];
  if(!same(p,q))return false;if(a!==b)different=true;
 }
 return different;
}
export function createContextNovelty(actor){
 const records=[];let last=null,blocked=false,generation=0;
 function receive(r){
  if(blocked)return null;
  if(r?.request?.type==='move'){
   const x=attestTravel(actor,r);
   if(!x.ok||(!last&&x.token?.sequence!==1)||last&&(!same(last.settled,r.start)||x.token.sequence!==last.sequence+1||x.event!==last.event+1)){blocked=true;records.length=0;return null;}
   last={settled:clone(r.settled),sequence:x.token.sequence,event:x.event};generation++;return null;
  }
  let x=attestedRelation(actor,r);const token=r?.completion?.token;
  if(!same(r?.start?.position,r?.end?.position)||!same(r?.end?.position,r?.settled?.position)||!same(r?.start?.exits,r?.end?.exits)||!same(r?.end?.exits,r?.settled?.exits))x={ok:false,reason:'unlicensed-movement'};
  if(!x.ok&&x.reason!=='ambiguous-pair'||!token||(!last&&token.sequence!==1)||last&&(!same(last.settled,r.start)||token.sequence!==last.sequence+1||r.event.id!==last.event+1)){blocked=true;records.length=0;return null;}
  last={settled:clone(r.settled),sequence:token.sequence,event:r.event.id};
  if(!x.ok)return null;
  const c=context(r.start.objects,x.target);
  if(!c)return null;
  if(records.length>=128){blocked=true;records.length=0;return null;}
  records.push({target:x.target,verb:x.verb,kind:x.kind,event:x.event,generation,context:clone(c)});
  return x.kind;
 }
 function offers(menu,views){
  if(blocked||!last||!same(last.settled.objects,views))return [];
  const cache=new Map(),out=[],index=contexts(views);
  for(let i=0;i<menu.length;i++){
   const {targetId, type}=menu[i].action;
   const earlier=records.filter(r=>r.generation===generation&&r.target===targetId&&r.verb===type);if(!earlier.length)continue;
   if(!cache.has(targetId))cache.set(targetId,context(views,targetId,index));
   const c=cache.get(targetId);if(!c||earlier.some(r=>same(r.context,c)))continue;
   // Require the latest compatible own action to have been paid and unchanged.
   const old=earlier.at(-1);if(old.kind!=='unchanged'||!changed(old.context,c))continue;
   out.push({index:i,target:targetId,verb:type,priorEvent:old.event,priorContext:clone(old.context),currentContext:clone(c)});
  }
  return out;
 }
 function score(menu,views,mode='active'){
  const os=offers(menu,views),indices=new Set(os.map(o=>o.index));
  return {menu:mode==='active'?menu.map((c,i)=>indices.has(i)?{...c,score:c.score+1}:c):menu,offers:os};
 }
 return Object.freeze({receive,offers,score,inspect:()=>clone(records)});
}
