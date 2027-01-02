// Runtime-only research bridge. The native material completion module calls
// this only after validating the actual last-portion event; own direct sight
// can reopen an identity. No saved-world or default policy change.
const slots=new WeakMap(),LIMIT=128;
export function registerResearchResourceAvailability(npc,callback){
 if(npc?.mode!=='discovery'||typeof callback!=='function'||slots.has(npc))throw Error('fresh resource availability port required');
 const row={epoch:npc.epoch,discovery:npc.discovery,physiology:npc.physiology,callback,known:new Map()};slots.set(npc,row);return()=>slots.delete(npc);
}
function live(npc){const p=slots.get(npc);return p&&p.epoch===npc.epoch&&p.discovery===npc.discovery&&p.physiology===npc.physiology?p:null;}
export function noteResearchResourceFinished(npc,proof,experiment,receipt){
 const p=live(npc);if(!p||!proof||!experiment||!receipt||npc.inventory.items.includes(proof.targetId)||!(experiment.durationSeconds>0))return false;
 const record={phase:'finished',epoch:npc.epoch,scene:npc.scene,at:npc.elapsed,target:proof.targetId,event:proof.actionId,ingestion:proof.ingestionId,paid:experiment.durationSeconds,finished:true,heldBefore:true,heldAfter:false,experiment:structuredClone(experiment),receipt:structuredClone(receipt)};
 // Successful native sampled action at the last portion requires held
 // custody at admission. The independent replay additionally matches
 // the exact token/paid proof and actual digestive transfer.
 if(p.callback(record)!==true)return false;
 p.known.delete(proof.targetId);p.known.set(proof.targetId,{finished:npc.elapsed,reopened:false});if(p.known.size>LIMIT)p.known.delete(p.known.keys().next().value);return true;
}
export function noteResearchResourceSight(npc,object){
 const p=live(npc),r=p?.known.get(object?.id);if(!p||!r||r.reopened||object.observedAt<=r.finished||object.scene!==npc.scene)return;
 if(p.callback({phase:'sight',epoch:npc.epoch,scene:npc.scene,at:object.observedAt,target:object.id,appearance:structuredClone(object.appearance),position:{...object.position},count:object.count})===true)r.reopened=true;
}
export function researchResourceUnavailable(npc,offer){
 const p=live(npc);if(!p||!p.known.has(offer.target))return false;
 return p.callback(structuredClone({...offer,phase:'query',epoch:npc.epoch,scene:npc.scene,at:npc.elapsed,currentHeld:npc.inventory.items.includes(offer.target)}))===true;
}
