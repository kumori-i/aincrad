// Research-only world instance registration. No serialized state, no native
// actions, no geometry/temperature disclosure to agent decision policy.
import {createResearchRockRecesses} from './research-rock-recess.mjs';
const registry=new WeakMap(),copy=x=>structuredClone(x),pt=n=>({x:n.position.x,y:n.position.y});
export function enableResearchRecesses(environment,geometry,arm){
 if(registry.has(environment)||!['physical','shadow'].includes(arm))throw TypeError('invalid research recess registration');
 const s={arm,layer:createResearchRockRecesses(geometry),last:new WeakMap(),active:new Map(),finished:[],firstClimate:null,calls:0};
 registry.set(environment,s);return true;
}
export function researchRecessClimate(n,environment,base){
 const s=registry.get(environment);if(!s||n.scene!=='valley')return base;
 const roof=s.layer.covers(n.position);let result=base;
 if(roof&&s.arm==='physical')result=s.layer.climate(base,n);
 s.last.set(n,{roof,at:n.elapsed,epoch:n.epoch,scene:n.scene,position:pt(n),base,result});
 if(roof){s.calls++;if(!s.firstClimate)s.firstClimate={actor:n.id,at:n.elapsed,epoch:n.epoch,scene:n.scene,position:pt(n),base:copy(base),actual:copy(result)};}
 return result;
}
export function beginResearchRecessTick(n,environment,dt){
 const s=registry.get(environment);if(!s)return null;const z=s.last.get(n),previous=s.active.get(n.id);
 if(!z?.roof||z.at!==n.elapsed||z.epoch!==n.epoch||z.scene!==n.scene||z.position.x!==n.position.x||z.position.y!==n.position.y){if(previous){s.finished.push(previous);s.active.delete(n.id);}return null;}
 const thermal={...n.thermal},cue=s.layer.observe(n.position,0).find(x=>x.id===z.roof.id)??null;
 // Host-only diagnostic. Result does not change policy, memory, or time.
 return {s,roof:z.roof.id,actor:n.id,epoch:n.epoch,scene:n.scene,at:n.elapsed,dt,position:z.position,thermal,base:z.base,actual:z.result,cue};
}
export function finishResearchRecessTick(n,q){
 if(!q)return;
 const s=q.s;let e=s.active.get(q.actor);
 if(!e||e.roof!==q.roof||e.epoch!==q.epoch||e.scene!==q.scene||Math.abs(e.lastAt+q.dt-q.at)>1e-6){
  if(e)s.finished.push(e);
  e={roof:q.roof,actor:q.actor,epoch:q.epoch,scene:q.scene,firstAt:q.at,lastAt:q.at,entry:q.position,exit:q.position,ticks:0,seconds:0,before:q.thermal,after:{...n.thermal},firstClimate:q.actual,firstOutsideClimate:q.base,lastClimate:q.actual};
  s.active.set(q.actor,e);
 }
 e.lastAt=q.at;e.exit=q.position;e.ticks++;e.seconds+=q.dt;e.after={...n.thermal};e.lastClimate=q.actual;
}
export function researchRecessCues(n,environment,range){
 const s=registry.get(environment);return s&&n.lifecycle==='AWAKE'&&n.scene==='valley'?s.layer.observe(n.position,range):[];
}
export function researchRecessReport(environment){
 const s=registry.get(environment);if(!s)return null;
 return copy({arm:s.arm,calls:s.calls,firstClimate:s.firstClimate,episodes:[...s.finished,...s.active.values()].sort((a,b)=>a.firstAt-b.firstAt||a.actor.localeCompare(b.actor))});
}
