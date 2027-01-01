// Private, bounded memory of observed local changes near visible bodies.
// No actor attribution, semantic object type, motor label, reward or task.
import {cue,distance} from './visual-context.mjs';
export const AMBIENT_CHANGE_RULES=Object.freeze({limit:64,maxAgeTicks:3600,frameStep:15,reach:80});
const finite=Number.isFinite,point=p=>p&&finite(p.x)&&finite(p.y),samePos=(a,b)=>point(a)&&point(b)&&distance(a,b)<1e-8;
const scope=(s,r)=>r&&r.actor===s.actor&&r.epoch===s.epoch&&r.scene===s.scene;
export function createAmbientChangeMemory(s,settings={}){
 if(!s||typeof s.actor!=='string'||!s.actor||typeof s.scene!=='string'||!s.scene||!Number.isSafeInteger(s.epoch)||s.epoch<0)throw TypeError('invalid ambient scope');
 const {limit,maxAgeTicks,frameStep,reach}={...AMBIENT_CHANGE_RULES,...settings};
 if(!Number.isSafeInteger(limit)||limit<1||limit>1024||!Number.isSafeInteger(maxAgeTicks)||maxAgeTicks<1||!Number.isSafeInteger(frameStep)||frameStep<1||!finite(reach)||reach<=0)throw TypeError('invalid host observation bounds');
 const sc=Object.freeze({actor:s.actor,epoch:s.epoch,scene:s.scene});
 let last=null,lastTick=-Infinity,records=[],moving=new Map(),closed=false;
 const visible=(f,id)=>{const xs=f.objects.filter(x=>x.id===id);return xs.length===1&&xs[0].scene===sc.scene&&cue(xs[0])&&point(xs[0].position)&&finite(xs[0].count)?xs[0]:null;};
 function frame(f,ownTargets=[]){
  if(closed||!scope(sc,f)||!Number.isSafeInteger(f.t)||f.t<=lastTick||!finite(f.at))return [];
  lastTick=f.t;
  if(!f.awake||!Array.isArray(f.objects)||!point(f.position)||!Array.isArray(ownTargets)){last=null;return [];}
  const old=last;last=structuredClone(f);
  for(const o of f.objects){
   if(!visible(f,o.id))continue;
   const p=old&&visible(old,o.id),motion=o.motion==='moving'||p&&cue(o)===cue(p)&&distance(o.position,p.position)>1e-8;
   if(motion){moving.delete(o.id);moving.set(o.id,{cue:cue(o),t:f.t});}
  }
  for(const [k,v] of moving)if(f.t-v.t>maxAgeTicks)moving.delete(k);
  while(moving.size>limit)moving.delete(moving.keys().next().value);
  if(!old||f.t-old.t!==frameStep||!old.awake||!samePos(old.position,f.position))return [];
  const found=[];
  for(const x of old.objects){
   const p=visible(old,x.id),q=visible(f,x.id);
   if(p!==x||!q||p.motion!=='still'||q.motion!=='still'||!samePos(p.position,q.position)||cue(p)!==cue(q)||p.count-q.count!==1||q.count<=0||ownTargets.includes(p.id))continue;
   const nearby=[];
   for(const [id,seen] of moving){
    if(id===p.id||seen.t>f.t)continue;const u=visible(old,id),v=visible(f,id);
    if(u&&v&&cue(u)===seen.cue&&cue(v)===seen.cue&&distance(u.position,p.position)<=reach&&distance(v.position,q.position)<=reach)nearby.push(id);
   }
   if(old.peer&&f.peer&&old.peer.id===f.peer.id&&point(old.peer.position)&&point(f.peer.position)&&distance(old.peer.position,p.position)<=reach&&distance(f.peer.position,q.position)<=reach)nearby.push(f.peer.id);
   if(!nearby.length)continue;
   const r={...sc,t:f.t,at:f.at,source:p.id,cue:cue(p),before:p.count,after:q.count,nearby:[...new Set(nearby)].sort(),provenance:'ambient-observed-change',cause:'unknown'};
   records.push(r);if(records.length>limit)records.shift();found.push(structuredClone(r));
  }
  return found;
 }
 function inspect(){return structuredClone(records);}
 return Object.freeze({frame,inspect,stats:()=>({records:records.length,moving:moving.size,lastTick}),close(){closed=true;last=null;records=[];moving.clear();}});
}
