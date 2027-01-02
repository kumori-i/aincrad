// Attest only actual actor-visible native paid outcomes and inventory
// change. Native labels and hidden material identities never enter memory.
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {cue} from './peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function attestOutputState(actor,c){
 const p=classifyTypedOutcome(actor,c);if(!p.ok||!p.clock||!p.evidence?.sourceBefore||!cue(p.evidence.sourceBefore))return null;
 const target=p.request.targetId,source=p.evidence.sourceBefore,initial=c.start.inventory,after=c.end.inventory;
 if(!Array.isArray(initial)||!Array.isArray(after)||initial.includes(target)&&p.effect!=='observed-nondetachment')return null;
 const base={actor,session:p.token.session,epoch:p.token.epoch,scene:c.start.scene,event:String(p.eventId),target,cue:cue(source),detail:typeof source.appearance?.details==='string'&&source.appearance.details?source.appearance.details:null,motor:p.request.type,startedAt:p.clock.startedAt,endedAt:p.clock.endedAt,paid:p.clock.paidSeconds};
 if(p.effect==='material-detached'){
  const o=p.evidence.successor;if(!o||o.id===target||!cue(o)||initial.includes(o.id))return null;
  const state=after.includes(o.id)&&same(after,[...initial,o.id])?'held':!after.includes(o.id)&&same(after,initial)?'loose':null;
  if(!state)return null;
  return {...base,kind:'source-effect',state,output:o.id,outputCue:cue(o)};
 }
 if(p.effect==='custody-acquired'&&p.heldTarget===target&&!initial.includes(target)&&same(after,[...initial,target]))return {...base,kind:'custody-effect',state:'held',output:target,outputCue:cue(source)};
 // A paid observed no-change is not a hidden failure label. Only
 // personally observed unchanged source and custody is admitted.
 if(p.effect==='observed-nondetachment'&&!initial.includes(target)&&same(initial,after)&&p.evidence.sourceAfter&&same(p.evidence.sourceBefore,p.evidence.sourceAfter))return {...base,kind:'source-effect',state:'unchanged',output:null,outputCue:null};
 return null;
}
