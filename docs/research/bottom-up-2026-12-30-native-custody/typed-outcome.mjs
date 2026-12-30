import {validatePaidReceipt} from './paid-receipt.mjs';
import {classifyNativeOutcome} from './native-counterevidence.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {cue} from './peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),finite=Number.isFinite,objectId=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x);
const reject=reason=>({ok:false,reason});
// This is acquisition of custody, not detachment or positive reward.
// The original target is visible before and after; only the actor's own
// held-object list gains its identical ID. No inferred material successor.
export function attestCustody(actor,c){
 const v=validatePaidReceipt(actor,c);if(!v.ok)return v;
 const {req,r,token,clock}=v,{start,end,liveExperiment:e,liveEvent:event,completion}=c;
 if(req.type!=='grasp'||r.ok!==true||r.code!=='object_held'||r.materialId!==req.targetId||[r,e,event.details.result].some(x=>x.resultObjectId!==undefined||x.ingestionId!==undefined))return reject('not-same-object-custody');
 const duration=DISCOVERY_RULES.durations[req.type];
 if(!finite(duration)||clock.paidSeconds+1e-8<duration*DISCOVERY_RULES.minimumCostMultiplier||clock.paidSeconds>duration+1e-8)return reject('incomplete-motor-work');
 if(!Array.isArray(start.objects)||!Array.isArray(end.objects)||!Array.isArray(start.inventory)||!Array.isArray(end.inventory)||!same(start.position,end.position))return reject('observation-or-position');
 const validInventory=a=>a.every(objectId)&&new Set(a).size===a.length;
 if(!validInventory(start.inventory)||!validInventory(end.inventory)||start.inventory.includes(req.targetId)||!same(end.inventory,[...start.inventory,req.targetId]))return reject('not-exact-new-custody');
 const before=start.objects.filter(o=>o?.id===req.targetId),after=end.objects.filter(o=>o?.id===req.targetId);
 if(before.length!==1||after.length!==1)return reject('ambiguous-source');
 const a=before[0],b=after[0];
 if(a.scene!==start.scene||b.scene!==end.scene||!finite(a.count)||a.count<=0||!cue(a)||!same(a,b))return reject('unobserved-or-changed-source');
 return {ok:true,kind:'change',effect:'custody-acquired',actor,token:structuredClone(token),eventId:completion.eventId,request:structuredClone(req),clock,
  evidence:{sourceBefore:structuredClone(a),sourceAfter:structuredClone(b),inventoryBefore:structuredClone(start.inventory),inventoryAfter:structuredClone(end.inventory)},heldTarget:req.targetId};
}
export function classifyTypedOutcome(actor,c){
 if(c?.completion?.result?.code==='object_held')return attestCustody(actor,c);
 const x=classifyNativeOutcome(actor,c);
 if(!x.ok)return x;
 return {...x,effect:x.kind==='change'?'material-detached':x.request.type==='inspect_object'?'observation-without-detachment':'observed-nondetachment'};
}
// Same bounded individual ledger discipline; the effect label never becomes
// a task reward or loses its distinction from the prior detachment endpoint.
export function createTypedOutcomeMemory(actor,session,epoch,limit=64){
 if(typeof actor!=='string'||!actor||typeof session!=='string'||!session||!Number.isSafeInteger(epoch)||!Number.isInteger(limit)||limit<1||limit>64)throw Error('invalid scope');
 let sequence=0,event=0,lastAt=-Infinity,closed=false;const records=[];
 function receive(c){
  const t=c?.completion?.token;
  if(closed||t?.actor!==actor||t.session!==session||t.epoch!==epoch)return reject('wrong-scope');
  const x=classifyTypedOutcome(actor,c);if(!x.ok)return x;
  if(t.sequence<=sequence||x.eventId<=event||x.clock.startedAt<lastAt)return reject('duplicate-or-stale');
  const before=x.evidence.sourceBefore,after=x.evidence.sourceAfter,k=cue(before);
  if(!k||k!==cue(after))return reject('unusable-cue');
  sequence=t.sequence;event=x.eventId;lastAt=x.clock.endedAt;
  const record={actor,session,epoch,scene:before.scene,sequence,event,at:x.clock.endedAt,cue:k,verb:x.request.type,target:x.request.targetId,kind:x.kind,effect:x.effect,paidSeconds:x.clock.paidSeconds,wallSeconds:x.clock.wallSeconds};
  if(x.effect==='material-detached')record.successor=x.successor;
  if(x.effect==='custody-acquired')record.heldTarget=x.heldTarget;
  records.push(record);if(records.length>limit)records.shift();
  return {ok:true,record:structuredClone(record)};
 }
 return Object.freeze({receive,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;}});
}
