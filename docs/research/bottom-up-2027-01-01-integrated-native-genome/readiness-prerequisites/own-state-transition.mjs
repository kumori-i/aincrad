// Learn how an existing motor changes an observed numerical body state.
// A transition is a personally paid, attested, previously observed result;
// neither the name of the state nor direction of a motor is supplied.
export const STATE_TRANSITION_RULES=Object.freeze({limit:128,minDistinct:2});
const keys=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512;
const int=x=>Number.isSafeInteger(x)&&x>=0,positive=x=>Number.isFinite(x)&&x>0,same=(s,r)=>r&&keys.every(k=>s[k]===r[k]);
export function createOwnStateTransitionMemory(scope,attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!int(scope.epoch)||typeof attest!=='function')throw new TypeError('invalid transition scope');
 const s=Object.freeze(Object.fromEntries(keys.map(k=>[k,scope[k]])));let rows=[],last=-1,event=0,closed=false;
 function receive(proof){
  if(closed)return null;const r=attest(s.actor,proof);
  if(!same(s,r)||!['target','cue','motor'].every(k=>str(r[k]))||![r.before,r.after,r.t,r.completed,r.observed,r.event].every(int)||r.event<=event||r.observed<last||!(r.t<r.completed&&r.completed<r.observed)||!positive(r.paid))return null;
  const row={...s,target:r.target,cue:r.cue,motor:r.motor,before:r.before,after:r.after,t:r.t,completed:r.completed,observed:r.observed,event:r.event,paid:r.paid,delta:r.after-r.before};
  rows.push(row);if(rows.length>STATE_TRANSITION_RULES.limit)rows.shift();last=r.observed;event=r.event;return structuredClone(row);
 }
 function predict(q){
  if(closed||!same(s,q)||!int(q.t)||!int(q.before)||!['target','cue','motor'].every(k=>str(q[k])))return null;
  const history=rows.filter(r=>r.observed<q.t&&r.target!==q.target&&r.motor===q.motor);
  const group=(xs)=>{const per=new Map();for(const r of xs){if(!per.has(r.target))per.set(r.target,new Set());per.get(r.target).add(r.delta);}
   const votes=new Map();let ambiguous=0;for(const ds of per.values()){if(ds.size!==1){ambiguous++;continue;}const delta=[...ds][0];votes.set(delta,(votes.get(delta)??0)+1);}
   const ranked=[...votes].sort((a,b)=>b[1]-a[1]||a[0]-b[0]),consistent=ambiguous===0&&ranked.length===1&&ranked[0][1]>=STATE_TRANSITION_RULES.minDistinct;
   const delta=consistent?ranked[0][0]:null,after=delta===null?null:q.before+delta;
   return {targets:per.size,ambiguous,votes:ranked,after:int(after)?after:null,events:xs.map(x=>x.event)};};
  const general=group(history),cue=group(history.filter(r=>r.cue===q.cue)),context=group(history.filter(r=>r.before===q.before)),specific=group(history.filter(r=>r.before===q.before&&r.cue===q.cue));
  // Do not discard contradictory evidence to favor a permissive fallback; a
  // specific context with at least two distinct prior identities may resolve
  // an otherwise mixed general association.
  const selected=specific.targets>=STATE_TRANSITION_RULES.minDistinct?specific:cue.targets>=STATE_TRANSITION_RULES.minDistinct?cue:context.targets>=STATE_TRANSITION_RULES.minDistinct?context:general;
  return {general,cue,context,specific,selected:structuredClone(selected),guaranteed:false};
 }
 return Object.freeze({receive,predict,inspect:()=>structuredClone(rows),close(){closed=true;rows=[];}});
}
