const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const id=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const visual=o=>o&&id(o.id)&&o.appearance&&['shape','color','texture'].every(k=>typeof o.appearance[k]==='string')?{id:o.id,appearance:{shape:o.appearance.shape,color:o.appearance.color,texture:o.appearance.texture}}:null;
export function createCarriedPresentation(){
 const states=new Map();
 function update({actors,materials,describe}){
  const alive=new Set(actors.map(a=>a.id));for(const k of states.keys())if(!alive.has(k))states.delete(k);
  for(const a of actors){
   if(!a.id||!point(a.position)||!Number.isSafeInteger(a.epoch)||typeof a.scene!=='string'){states.delete(a.id);continue;}
   const prior=states.get(a.id);
   const held=materials.filter(m=>m.heldBy===a.id&&['material','fish_specimen'].includes(m.kind)&&id(m.id)&&m.massGrams>=.1&&m.scene===a.scene);
   const counts=new Map();for(const m of held)counts.set(m.id,(counts.get(m.id)??0)+1);
   const visible=new Map();for(const m of held)if(counts.get(m.id)===1){const o=visual(describe(m.id,a.id));if(o?.id===m.id)visible.set(m.id,o);}
   const slots=prior?.actor===a&&prior.epoch===a.epoch&&prior.scene===a.scene?prior.slots.map(x=>visible.has(x)?x:null):[null,null];
   const newIDs=[...visible.keys()].filter(x=>!slots.includes(x)).sort((x,y)=>Number(x.split(':')[1])-Number(y.split(':')[1]));
   for(let i=0;i<slots.length;i++)if(!slots[i]&&newIDs.length)slots[i]=newIDs.shift();
   states.set(a.id,{actor:a,epoch:a.epoch,scene:a.scene,slots,visible});
  }
 }
 function observe({observer,peer,awake,peerAwake,range,canSee}){
  if(!observer||!peer||observer===peer||observer.id===peer.id||!awake||!peerAwake||observer.scene!==peer.scene||!point(observer.position)||!point(peer.position)||!Number.isFinite(range)||range<=0)return null;
  const sees=p=>point(p)&&dist(observer.position,p)<=range&&canSee(p);
  if(!sees(peer.position))return null;
  const s=states.get(peer.id);if(!s||s.actor!==peer||s.epoch!==peer.epoch||s.scene!==peer.scene)return null;
  return s.slots.map((key,i)=>{const p={x:peer.position.x+(i===0?-10:10),y:peer.position.y};if(!sees(p))return {slot:i,visibility:'unknown'};
   return key?{slot:i,visibility:'occupied',position:p,body:structuredClone(s.visible.get(key))}:{slot:i,visibility:'empty',position:p};});
 }
 // Own-body tactile/visible contact presentation uses the exact same
 // two physical slots and geometry; it is not the private inventory list.
 function observeSelf({observer,awake,range,canSee}){
  if(!observer||!awake||!point(observer.position)||!Number.isFinite(range)||range<=0||typeof canSee!=='function')return null;
  const s=states.get(observer.id);if(!s||s.actor!==observer||s.epoch!==observer.epoch||s.scene!==observer.scene)return null;
  const sees=p=>point(p)&&dist(observer.position,p)<=range&&canSee(p);
  return s.slots.map((key,i)=>{const p={x:observer.position.x+(i===0?-10:10),y:observer.position.y};if(!sees(p))return {slot:i,visibility:'unknown'};
   return key?{slot:i,visibility:'occupied',position:p,body:structuredClone(s.visible.get(key))}:{slot:i,visibility:'empty',position:p};});
 }
 return Object.freeze({update,observe,observeSelf});
}
export function carriedChange(q,a,b){
 if(q?.reason!=='visible-change-near-peer')return {reason:'no-source-change'};
 if(a.actor!==q.observer||b.actor!==q.observer||a.epoch!==q.epoch||b.epoch!==q.epoch||a.scene!==q.scene||b.scene!==q.scene||a.peer?.id!==q.peer||b.peer?.id!==q.peer||b.t!==q.t||b.t-a.t!==15)return {reason:'scope-or-gap'};
 if(dist(a.peer.position,b.peer.position)>20)return {reason:'peer-moving'};
 if(!Array.isArray(a.grips)||!Array.isArray(b.grips))return {reason:'grip-unknown'};
 const priorVisible=new Set([...a.objects.map(o=>o.id),...a.grips.filter(x=>x.visibility==='occupied').map(x=>x.body.id)]);
 const fresh=[];for(const v of b.grips){const u=a.grips.find(x=>x.slot===v.slot);if(v.visibility==='occupied'&&u?.visibility==='empty'&&visual(v.body)&&!priorVisible.has(v.body.id)&&v.body.id!==q.source&&dist(v.position,b.peer.position)<=10+1e-8)fresh.push(v);}
 if(fresh.length!==1)return {reason:fresh.length?'ambiguous-new-bodies':'no-new-visible-grip-body'};
 const v=fresh[0];return {reason:'observed-source-and-new-carried-body',observer:q.observer,peer:q.peer,epoch:q.epoch,scene:q.scene,t:q.t,at:q.at,source:q.source,sourceAppearance:q.appearance,body:structuredClone(v.body),position:v.position,provenance:'observed-not-experienced',uncertain:true};
}
