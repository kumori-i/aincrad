import {cue,distance,bodyAllows} from './peer-cue.mjs';
const limit=64,age=3600,finite=Number.isFinite,point=p=>p&&finite(p.x)&&finite(p.y),samePos=(a,b)=>point(a)&&point(b)&&distance(a,b)<1e-8;
const motors=new Set(['inspect_object','strike','pull','grasp','catch']),scope=(s,r)=>r&&r.actor===s.actor&&r.epoch===s.epoch&&r.scene===s.scene;
export function createAmbientChangeMemory(s){
 if(!s||typeof s.actor!=='string'||typeof s.scene!=='string'||!Number.isSafeInteger(s.epoch))throw TypeError('invalid ambient scope');
 let last=null,records=[],moving=new Map(),closed=false;
 const visible=(f,id)=>{const xs=f.objects.filter(x=>x.id===id);return xs.length===1&&xs[0].scene===s.scene&&cue(xs[0])&&point(xs[0].position)&&finite(xs[0].count)?xs[0]:null;};
 function frame(f,ownTargets=[]){
  if(closed||!scope(s,f)||!Number.isSafeInteger(f.t)||!finite(f.at)||!f.awake||!Array.isArray(f.objects)||!point(f.position)){last=null;return [];}
  if(last&&f.t<=last.t)return [];
  const old=last;last=structuredClone(f);
  for(const o of f.objects){if(!visible(f,o.id))continue;const p=old&&visible(old,o.id),motion=o.motion==='moving'||p&&cue(o)===cue(p)&&distance(o.position,p.position)>1e-8;if(motion){moving.delete(o.id);moving.set(o.id,{cue:cue(o),t:f.t});}}
  for(const [k,v] of moving)if(f.t-v.t>age)moving.delete(k);while(moving.size>limit)moving.delete(moving.keys().next().value);
  if(!old||f.t-old.t!==15||!old.awake||!samePos(old.position,f.position))return [];
  const found=[];
  for(const x of old.objects){
   const p=visible(old,x.id),q=visible(f,x.id);if(p!==x||!q||p.motion!=='still'||q.motion!=='still'||!samePos(p.position,q.position)||cue(p)!==cue(q)||p.count-q.count!==1||q.count<=0||ownTargets.includes(p.id))continue;
   const nearby=[];
   for(const [id,seen] of moving){if(id===p.id||seen.t>f.t)continue;const u=visible(old,id),v=visible(f,id);if(u&&v&&cue(u)===seen.cue&&cue(v)===seen.cue&&distance(u.position,p.position)<=80&&distance(v.position,q.position)<=80)nearby.push(id);}
   if(old.peer&&f.peer&&old.peer.id===f.peer.id&&point(old.peer.position)&&point(f.peer.position)&&distance(old.peer.position,p.position)<=80&&distance(f.peer.position,q.position)<=80)nearby.push(f.peer.id);
   if(!nearby.length)continue;
   const r={...s,t:f.t,at:f.at,source:p.id,cue:cue(p),before:p.count,after:q.count,nearby:[...new Set(nearby)].sort(),provenance:'ambient-observed-change',cause:'unknown'};
   records.push(r);if(records.length>limit)records.shift();found.push(structuredClone(r));
  }
  return found;
 }
 function inspect(){return structuredClone(records);}
 return Object.freeze({frame,inspect,close(){closed=true;last=null;records=[];moving.clear();}});
}
export function ambientInquiry(entry,s,records,attempts){
 const v=entry?.view,tr=entry?.trace,t=entry?.t,at=entry?.at,no=reason=>({reason});
 if(!v||v.actor!==s.actor||v.epoch!==s.epoch||v.scene!==s.scene||!bodyAllows(entry.body,entry.lifecycle)||entry.actualMatch===false||entry.need!=='understanding'||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0)return no('priority-or-scope');
 const base=tr.choices?.[0];if(!base||!finite(base.score))return no('menu');
 const sourceFor=c=>c.action?.targetId??c.origin?.objectId,baseTarget=sourceFor(base);
 const baseObject=v.objects.find(x=>x.id===baseTarget);
 if(baseObject&&entry.records?.some(r=>r.actor===s.actor&&r.epoch===s.epoch&&r.at<at&&r.cue===cue(baseObject)&&r.motor===base.action.type&&['material-detached','custody-acquired'].includes(r.effect)))return no('preserve-known-success');
 const eligible=records.filter(r=>scope(s,r)&&r.t<t&&t-r.t<=age);
 if(!eligible.length)return no('no-recent-ambient-change');
 if(eligible.some(r=>r.source===baseTarget))return no('already-chosen-observed-source');
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],source=sourceFor(c),gap=base.score-c.score;if(i===tr.sequence||i===tr.freeHand||!(gap>0&&gap<1.5)||source===baseTarget||JSON.stringify(c.action)===JSON.stringify(base.action))continue;
  const xs=v.objects.filter(o=>o.id===source),o=xs[0];if(xs.length!==1||o.scene!==s.scene||o.motion!=='still'||o.count<=0||!cue(o)||v.inventory.includes(source))continue;
  const prior=eligible.filter(r=>r.source===source&&r.cue===cue(o));if(!prior.length)continue;
  if(motors.has(c.action.type)){if(!motors.has(base.action.type)||distance(v.position,o.position)>80)continue;}else if(c.action.type!=='move'||base.action.type!=='move'||!base.origin||c.origin?.objectId!==source)continue;
  if(attempts.some(d=>d.actor===s.actor&&d.epoch===s.epoch&&d.t<t&&d.action?.targetId===source&&motors.has(d.action.type)))continue;
  return {reason:'eligible',index:i,gap,choice:structuredClone(c),base:structuredClone(base),prior:structuredClone(prior),uncertain:true};
 }
 return no('no-new-near-tie-source');
}
