import {classifyTypedOutcome} from './typed-outcome.mjs';
import {cue} from './peer-cue.mjs';
export const outcomes=Object.freeze(['material-detached','custody-acquired','observed-nondetachment']);
const motors=new Set(['pull','strike','grasp']);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
// Projection at ADMISSION: this function receives no completion, event,
// result, successor, future view, or even end tick.
export function fromStart({actorId,begin,dispatch,request,start}){
 const t=begin?.token;
 if(!t||t.actor!==actorId||start?.actor!==actorId||t.epoch!==start.epoch||!same(t,dispatch?.token)||dispatch.admitted!==true||dispatch.threw||!same(request,dispatch.normalizedRequest)||!motors.has(request?.type)||!Number.isFinite(start.elapsed)||begin.start?.scene!==start.scene||begin.start.at!==start.elapsed)return null;
 const objects=start.objects?.filter(o=>o.id===request.targetId&&o.scene===start.scene);
 if(objects?.length!==1||!cue(objects[0]))return null;
 return {actor:actorId,session:t.session,epoch:t.epoch,sequence:t.sequence,scene:start.scene,target:request.targetId,cue:cue(objects[0]),motor:request.type,at:start.elapsed};
}
// Certify physical observation after completion, using the already frozen
// native receipt validator. Unobservable results never become negatives.
export function attest(actor,c){
 const q=fromStart({actorId:c.actorId,begin:c.begin,dispatch:c.dispatch,request:c.request,start:c.start});
 if(!q||q.actor!==actor)return null;
 const p=classifyTypedOutcome(actor,c);
 if(!p.ok||!outcomes.includes(p.effect)||cue(p.evidence.sourceBefore)!==q.cue||p.clock.startedAt!==q.at)return null;
 return {...q,event:p.eventId,startedAt:q.at,at:p.clock.endedAt,paid:p.clock.paidSeconds,effect:p.effect};
}
