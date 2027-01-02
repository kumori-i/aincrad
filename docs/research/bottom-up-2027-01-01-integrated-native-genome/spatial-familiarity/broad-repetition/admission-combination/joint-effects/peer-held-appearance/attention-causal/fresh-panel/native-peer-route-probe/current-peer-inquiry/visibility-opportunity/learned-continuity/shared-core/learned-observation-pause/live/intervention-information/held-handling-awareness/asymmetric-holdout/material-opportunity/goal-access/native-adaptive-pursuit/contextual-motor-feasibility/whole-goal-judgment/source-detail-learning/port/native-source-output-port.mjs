// Native host attestation wrapper. All actual source/outcome vocabulary is
// confined to this port. The portable learning memory sees only abstract
// owner-bound paid appearance transitions; no direct write API is exposed.
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {cue} from './peer-cue.mjs';
import {createPrivateSourceOutputMemory} from './private-source-output-memory.mjs';
export function createNativeSourceOutputPort(scope){
 let permit=null,closed=false;const m=createPrivateSourceOutputMemory(scope,(_,v)=>v===permit?v:null);
 function record(c){
  if(closed||c?.actorId!==scope.actor||c.begin?.token?.session!==scope.session||c.begin?.token?.epoch!==scope.epoch||c.start?.scene!==scope.scene||c.end?.scene!==scope.scene)return {reason:'scope-or-retired',authority:false};
  const p=classifyTypedOutcome(scope.actor,c);if(!p.ok||p.effect!=='material-detached')return {reason:'no-attested-detached-output',authority:false};
  const source=c.start.objects.find(x=>x.id===c.request.targetId),out=p.evidence.successor;
  if(!source||!out||source.id!==p.evidence.sourceBefore.id||source.id===out.id||!cue(source)||!cue(out))return {reason:'no-visible-distinct-output',authority:false};
  const detail=typeof source.appearance.details==='string'&&source.appearance.details?source.appearance.details:null;
  const r={...scope,event:String(p.eventId),source:source.id,sourceCue:cue(source),detail,motor:c.request.type,output:out.id,outputCue:cue(out),startedAt:p.clock.startedAt,completedAt:p.clock.endedAt,paid:p.clock.paidSeconds};
  permit=r;try{return m.receive(r);}finally{permit=null;}
 }
 return Object.freeze({record,read:q=>m.read(q),inspect:()=>m.inspect(),close(){closed=true;m.close();}});
}
