// Runtime-only opt-in choice among currently projected, individually learned
// relief methods. No saved authority, no external target or motor request.
const slots=new WeakMap();
export function registerResearchSourceReassessment(npc,callback){
 if(npc?.mode!=='discovery'||typeof callback!=='function'||slots.has(npc))throw Error('fresh scoped source reassessment required');
 slots.set(npc,{epoch:npc.epoch,discovery:npc.discovery,callback});return()=>slots.delete(npc);
}
function live(npc){const z=slots.get(npc);return z&&z.epoch===npc.epoch&&z.discovery===npc.discovery?z:null;}
export const hasResearchSourceReassessment=npc=>!!live(npc);
export function probeResearchSourceReassessment(npc,offer){const z=live(npc);return !!z&&z.callback(structuredClone({...offer,phase:'probe'}))===true;}
export function chooseResearchSourceReassessment(npc,offer){
 const z=live(npc);if(!z||!Array.isArray(offer.methods)||!offer.methods.length)return 0;
 const i=z.callback(structuredClone({...offer,phase:'methods'}));return Number.isSafeInteger(i)&&i>=0&&i<offer.methods.length?i:0;
}
