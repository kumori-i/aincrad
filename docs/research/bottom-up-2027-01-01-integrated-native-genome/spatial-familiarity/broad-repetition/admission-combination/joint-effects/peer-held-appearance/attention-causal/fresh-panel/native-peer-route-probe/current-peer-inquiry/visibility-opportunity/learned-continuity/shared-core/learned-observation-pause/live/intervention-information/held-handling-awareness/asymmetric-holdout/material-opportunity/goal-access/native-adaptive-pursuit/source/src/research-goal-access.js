// Runtime-only, opt-in research hook. No actor serialization or default
// policy changes. Only a current host-projected option index can be used.
const slots=new WeakMap(),activated=new WeakSet();
export function registerResearchGoalAccess(npc,choose){if(!npc||typeof choose!=='function'||slots.has(npc)||npc.mode!=='discovery')throw Error('fresh scoped access callback required');const scope={epoch:npc.epoch,discovery:npc.discovery};slots.set(npc,{scope,choose});activated.add(npc);return ()=>slots.delete(npc);}
export const researchGoalAccessEnabled=npc=>activated.has(npc);
export function hasResearchGoalAccess(npc){const p=slots.get(npc);return !!p&&p.scope.epoch===npc.epoch&&p.scope.discovery===npc.discovery;}
export function researchGoalAccessChoice(npc,offer){if(!hasResearchGoalAccess(npc)||!offer||!Array.isArray(offer.options)||!offer.options.length)return 0;const slot=slots.get(npc);const i=slot.choose(structuredClone(offer));return Number.isSafeInteger(i)&&i>=0&&i<offer.options.length?i:0;}
// Separate trustworthy funded effort receipt. Wall-clock action duration is
// not equivalent to biological payment; passive drift and no-energy time
// cannot create paid negative evidence. The caller is the native movement
// funding site, not the agent or a returned label.
const work=new WeakMap(),receipts=new WeakMap();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function noteResearchGoalAccessPaid(npc,active,seconds){if(!hasResearchGoalAccess(npc)||npc.active!==active||!Number.isFinite(seconds)||seconds<=0||!['move','swim','climb'].includes(active.request?.type))return;let p=work.get(active);if(!p){p={npc,epoch:npc.epoch,scene:npc.scene,discovery:npc.discovery,physiology:npc.physiology,action:structuredClone(active.request),startedAt:active.startedAt,start:{...active.startPosition},paidSeconds:0};work.set(active,p);}if(p.npc!==npc||p.epoch!==npc.epoch||p.scene!==npc.scene||p.discovery!==npc.discovery||p.physiology!==npc.physiology||!same(p.action,active.request))return;p.paidSeconds+=seconds;}
export function finishResearchGoalAccessPayment(npc,active,request,result,event){if(!hasResearchGoalAccess(npc)||!active)return;const p=work.get(active);work.delete(active);if(!p||p.npc!==npc||p.epoch!==npc.epoch||p.scene!==npc.scene||p.discovery!==npc.discovery||p.physiology!==npc.physiology||!same(p.action,request)||!Number.isSafeInteger(event?.id)||p.paidSeconds<=0||npc.elapsed<p.startedAt||p.paidSeconds>npc.elapsed-p.startedAt+1e-7)return;let xs=receipts.get(npc);if(!xs){xs=new Map();receipts.set(npc,xs);}xs.set(event.id,{actor:npc.id,epoch:npc.epoch,scene:npc.scene,event:event.id,action:structuredClone(request),startAt:p.startedAt,endAt:npc.elapsed,start:p.start,end:{...npc.position},paidSeconds:p.paidSeconds,ok:result.ok===true,code:result.code});while(xs.size>256)xs.delete(xs.keys().next().value);}
export function takeResearchGoalAccessPayment(npc,eventId){const xs=receipts.get(npc),r=xs?.get(eventId);if(!r)return null;xs.delete(eventId);return structuredClone(r);}
