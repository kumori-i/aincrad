// Opt-in memory evidence; only admitted own routes and actual funded
// propulsion. Coordinates are personally observed planned waypoints, not
// remote physical-classification queries. No decision or save-state changes.
import {hasResearchGoalAccess} from './research-goal-access.js';
import {ozarkAgentWorld} from './ozark-agent-world.js';
import {rememberedCells,tileKey} from './perception.js';
import {bodySignals} from './interoception.js';
const records=new WeakMap(),receipts=new WeakMap(),netSlots=new WeakMap();
const xy=p=>({x:p.x,y:p.y}),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const scoped=(npc,p)=>p?.npc===npc&&p.epoch===npc.epoch&&p.scene===npc.scene&&p.discovery===npc.discovery&&p.physiology===npc.physiology&&p.world===ozarkAgentWorld(npc)&&p.memory===npc.memory;
export function motorContext(npc,target,motor){
 const point=xy(npc.position),world=ozarkAgentWorld(npc),cell=rememberedCells(npc)[tileKey(target)],b=bodySignals(npc);
 const terrain=cell&&cell.scene===npc.scene&&cell.observedAt<=npc.elapsed&&cell.x===target.x&&cell.y===target.y?cell.terrain:null;
 // groundAt is canonical current-position sensation, never remote groundAt.
 return {motor,ground:world.groundAt(point),terrain,body:{stamina:b.stamina,fatigue:b.fatigue,energy:b.energy,wetness:b.wetness,sleepiness:b.sleepiness},start:point,target:xy(target),at:npc.elapsed};
}
// Outbound plan snapshot from the same individual observed cells used
// for native route planning. Never sense remote ground or a hidden map.
export function observedPlanCues(npc,path){
 const cells=rememberedCells(npc);return path.map(p=>{
  const c=cells[tileKey(p)],known=c&&c.scene===npc.scene&&c.observedAt<=npc.elapsed&&c.x===p.x&&c.y===p.y;
  return {point:xy(p),terrain:known?c.terrain:null,observedAt:known?c.observedAt:null};
 });
}
export function observedMotorPlan(npc,path,motor){
 const start=xy(npc.position),b=bodySignals(npc),world=ozarkAgentWorld(npc);
 return {at:npc.elapsed,start,motor,ground:world.groundAt(start),body:{stamina:b.stamina,fatigue:b.fatigue,energy:b.energy,wetness:b.wetness,sleepiness:b.sleepiness},waypoints:observedPlanCues(npc,path)};
}
export function beginResearchMotor(npc,active,recovery){
 if(!hasResearchGoalAccess(npc)||npc.active!==active||!ozarkAgentWorld(npc)?.groundAt||!Array.isArray(active.route)||!active.route.length||active.route.length>128)return;
 const p={npc,epoch:npc.epoch,scene:npc.scene,discovery:npc.discovery,physiology:npc.physiology,world:ozarkAgentWorld(npc),memory:npc.memory,action:structuredClone(active.request),startedAt:active.startedAt,start:xy(active.startPosition),path:active.route.map(xy),observedPlan:observedMotorPlan(npc,active.route,active.request.type),recovery:!!recovery,segments:[],netWindows:[],netActive:null};
 records.set(active,p);
}
// Only before first physical funding on this admitted own active
// identity. The runner binds to its independent request/dispatch token.
export function readResearchMotorAdmission(npc){
 const active=npc.active,p=records.get(active);
 if(!active||!scoped(npc,p)||p.segments.length||!same(active.request,p.action)||!same(active.route,p.path)||npc.elapsed!==p.startedAt)return null;
 return {actor:npc.id,epoch:npc.epoch,scene:npc.scene,startedAt:p.startedAt,action:structuredClone(p.action),observedPlan:structuredClone(p.observedPlan)};
}
function live(npc,active){
 const p=records.get(active);if(!scoped(npc,p)||!same(active.request,p.action)||active.route.length!==p.path.length||!same(active.route[active.index],p.path[active.index]))return null;return p;
}
// Called before physics; if the movement is not actually funded, the
// pending contextual sample never enters evidence.
export function researchMotorBefore(npc,active,target){
 const p=live(npc,active);if(!p||npc.active!==active)return null;
 return {index:active.index,context:p.segments[active.index]?.context??motorContext(npc,target,active.request.type),before:xy(npc.position),at:npc.elapsed};
}
export function researchMotorPaid(npc,active,before,paid,motion,signedProgress){
 const p=live(npc,active);if(!p||!before||before.index!==active.index||!Number.isFinite(paid)||paid<=0||!Number.isFinite(signedProgress)||!Number.isFinite(motion.inputDx)||!Number.isFinite(motion.inputDy))return;
 let s=p.segments[active.index];if(!s){s={index:active.index,context:before.context,firstAt:before.at,start:before.before,paid:0,propulsion:0,signed:0,dx:0,dy:0,steps:0,advanced:false};p.segments[active.index]=s;}
 s.paid+=paid;s.propulsion+=Math.hypot(motion.inputDx,motion.inputDy);s.signed+=signedProgress;s.dx+=motion.inputDx;s.dy+=motion.inputDy;s.steps++;s.lastAt=npc.elapsed;s.end=xy(npc.position);
}
// An optional private functional-regulation callback, scoped to the
// same registered research body and discovery epoch. It receives only
// the actual completed paid window, never an engine geometry oracle.
export function registerResearchNetAssessment(npc,assess){if(!hasResearchGoalAccess(npc)||netSlots.has(npc)||typeof assess!=='function')throw Error('private net assessment requires research actor');const p={epoch:npc.epoch,scene:npc.scene,discovery:npc.discovery,assess};netSlots.set(npc,p);return()=>netSlots.delete(npc);}
// Actual funded time and personally observed net change, separate from
// intentional input propulsion. This is diagnostic only; no decision
// privilege and no hidden current vector/terrain query.
export function researchMotorNetStep(npc,active,before,paid,motion,signed){
 const p=live(npc,active);if(!p||!before||before.index!==active.index||!Number.isFinite(paid)||paid<=0||!Number.isFinite(signed)||!Number.isFinite(motion.inputDx)||!Number.isFinite(motion.inputDy)||npc.active!==active)return;
 const target=p.path[active.index];
 let w=p.netActive;
 if(!w||w.index!==active.index){w={index:active.index,context:before.context,startAt:before.at,start:before.before,target:xy(target),paid:0,propulsion:0,signed:0,steps:0};p.netActive=w;}
 w.paid+=paid;w.propulsion+=Math.hypot(motion.inputDx,motion.inputDy);w.signed+=signed;w.steps++;w.endAt=npc.elapsed;w.end=xy(npc.position);
 if(w.paid>=1-1e-9){w.netClosure=distance(w.start,w.target)-distance(w.end,w.target);p.netWindows.push(w);p.netActive=null;
  const slot=netSlots.get(npc);if(slot&&slot.epoch===npc.epoch&&slot.scene===npc.scene&&slot.discovery===npc.discovery&&hasResearchGoalAccess(npc))return slot.assess(structuredClone({actor:npc.id,epoch:npc.epoch,scene:npc.scene,startedAt:p.startedAt,action:p.action,window:w}))===true;
 }
 return false;
}
export function researchMotorAdvance(npc,active){
 const p=live(npc,active),s=p?.segments[active.index];if(!s)return;
 // Called before passive current for the already-reached waypoint.
 s.advanced=true;s.reachedAt=npc.elapsed;s.reached=xy(npc.position);
}
export function finishResearchMotor(npc,active,result,event){
 const p=records.get(active);records.delete(active);
 if(!scoped(npc,p)||!same(active.request,p.action)||!same(active.route,p.path)||!Number.isSafeInteger(event?.id))return;
 const segments=p.segments.filter(Boolean);if(!segments.length)return;
 const {npc:_,discovery:__,physiology:___,world:____,memory:_____,netActive:______,...data}=p;
 const r={...data,actor:npc.id,event:event.id,endAt:npc.elapsed,end:xy(npc.position),routeIndex:active.index,result:result.code,ok:result.ok===true,segments};
 let xs=receipts.get(npc);if(!xs){xs=new Map();receipts.set(npc,xs);}xs.set(event.id,r);while(xs.size>256)xs.delete(xs.keys().next().value);
}
export function takeResearchMotor(npc,event){const xs=receipts.get(npc),r=xs?.get(event);if(!r)return null;xs.delete(event);return structuredClone(r);}
