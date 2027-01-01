// World port for a separate observable endpoint: whether this personally
// paid physical action added a visible item to the actor's own custody.
// Never equate custody with detachment, usefulness, nourishment or reward.
import {fromStart} from './native-prediction-port.mjs';
import {validatePaidReceipt} from './paid-receipt.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {attestOwnProducedOutput} from './attest-own-produced-output.mjs';
export const CUSTODY_EFFECTS=Object.freeze(['own-new-held-item','no-new-held-item-observed']);
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),id=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x),validInv=x=>Array.isArray(x)&&x.every(id)&&new Set(x).size===x.length;
export function attestCustodyConsequence(actor,c,{coarseOutput=true}={}){
 const q=fromStart({actorId:c?.actorId,begin:c?.begin,dispatch:c?.dispatch,request:c?.request,start:c?.start});
 const v=validatePaidReceipt(actor,c);
 if(!q||q.actor!==actor||!v.ok||!validInv(c.start.inventory)||!validInv(c.end.inventory)||!same(c.start.position,c.end.position))return null;
 const strict=classifyTypedOutcome(actor,c),before=c.start.inventory,after=c.end.inventory,clock=v.clock;
 let effect=null,provenance=null,output=null;
 const newOwned=attestOwnProducedOutput(actor,c);
 if(strict.ok&&strict.effect==='custody-acquired'&&id(strict.heldTarget)&&!before.includes(strict.heldTarget)&&same(after,[...before,strict.heldTarget])){
  effect=CUSTODY_EFFECTS[0];provenance='strict-identical-object-custody';output=strict.heldTarget;
 }else if(strict.ok&&strict.effect==='material-detached'&&newOwned.ok){
  effect=CUSTODY_EFFECTS[0];provenance='strict-detachment-and-new-visible-custody';output=newOwned.output.id;
 }else if(coarseOutput&&newOwned.ok){
  effect=CUSTODY_EFFECTS[0];provenance='separate-new-visible-custody';output=newOwned.output.id;
 }else if(strict.ok&&same(before,after)&&(
   strict.effect==='observed-nondetachment'&&v.r.materialId===undefined&&v.r.resultObjectId===undefined||
   strict.effect==='material-detached'&&v.r.code==='piece_displaced'&&v.r.materialId===undefined&&id(v.r.resultObjectId))){
  // A physically detached but loose item is NOT a custody gain. It may
  // still be useful and remains a positive distinct physical-effect fact.
  effect=CUSTODY_EFFECTS[1];provenance='strict-paid-unchanged-own-custody';
 }else return null;
 return {...q,event:c.completion.eventId,startedAt:clock.startedAt,at:clock.endedAt,paid:clock.paidSeconds,effect,provenance,output,strictPhysicalEffect:strict.ok?strict.effect:null};
}
