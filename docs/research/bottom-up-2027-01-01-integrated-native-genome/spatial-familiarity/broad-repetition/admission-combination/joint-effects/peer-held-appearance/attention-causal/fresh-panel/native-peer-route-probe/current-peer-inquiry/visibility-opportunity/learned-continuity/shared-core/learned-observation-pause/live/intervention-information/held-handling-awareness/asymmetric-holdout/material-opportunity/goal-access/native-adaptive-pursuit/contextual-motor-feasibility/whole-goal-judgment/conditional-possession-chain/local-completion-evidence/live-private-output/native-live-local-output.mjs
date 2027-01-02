// Live, observer-only paired private state memories. The original strict
// output port stays untouched. Enhanced memory receives an extra endpoint
// only when the strict proof abstains and actor-local paid proof succeeds.
import {attestOutputState} from './native-output-state-port.mjs';
import {attestLocalCompletion} from './native-local-completion-proof.mjs';
import {validatePaidReceipt} from './paid-receipt.mjs';
import {createPrivateOutputStateMemory} from './private-output-state-memory.mjs';
import {createPrivateSourceOutputMemory} from './private-source-output-memory.mjs';
import {cue} from './peer-cue.mjs';
export function createNativeLiveLocalOutput(scope){
 let permit=null;const attest=(_,x)=>x===permit?x:null,strict=createPrivateOutputStateMemory(scope,attest),enhanced=createPrivateOutputStateMemory(scope,attest),strictAppearance=createPrivateSourceOutputMemory(scope,attest),enhancedAppearance=createPrivateSourceOutputMemory(scope,attest);
 const store=(m,x)=>{permit=x;try{return m.receive(x)}finally{permit=null}};
 const add=(model,appearance,x)=>{const state=store(model,x);let output=null;if(x.kind==='source-effect'&&x.state!=='unchanged'){const p={actor:x.actor,session:x.session,epoch:x.epoch,scene:x.scene,event:x.event,source:x.target,sourceCue:x.cue,detail:x.detail,motor:x.motor,output:x.output,outputCue:x.outputCue,startedAt:x.startedAt,completedAt:x.endedAt,paid:x.paid};output=store(appearance,p);}return {state,output}};
 function receive(c,frames){
  const s=attestOutputState(scope.actor,c);
  if(s){return {strict:s,extra:null,strictResult:add(strict,strictAppearance,s),enhancedResult:add(enhanced,enhancedAppearance,s)};}
  const paid=validatePaidReceipt(scope.actor,c);
  if(!paid.ok||!['piece_detached','piece_displaced'].includes(paid.r?.code))return {strict:null,extra:null,reason:'no-local-detachment-candidate'};
  // Pass only that individual's recent timestamped senses, never peer
  // private target histories or a complete-world object query.
  const own=frames.filter(f=>f.actor===scope.actor&&f.t<c.endTick).slice(-2);
  const local=attestLocalCompletion(scope.actor,c,own);
  return local.ok?{strict:null,extra:local,enhancedResult:add(enhanced,enhancedAppearance,local)}:{strict:null,extra:null,reason:local.reason};
 }
 function query(c){
  const x=c.start.objects.find(o=>o.id===c.request.targetId);if(!x||!cue(x))return null;
  const q={...scope,at:c.start.elapsed,target:x.id,cue:cue(x),detail:typeof x.appearance?.details==='string'&&x.appearance.details?x.appearance.details:null,motor:c.request.type};
  const pq={...scope,at:q.at,source:q.target,sourceCue:q.cue,detail:q.detail,motor:q.motor};
  return {q,strict:strict.sourceRead(q),enhanced:enhanced.sourceRead(q),strictP:strict.readMaterialProbability(q),enhancedP:enhanced.readMaterialProbability(q),strictAppearance:strictAppearance.read(pq),enhancedAppearance:enhancedAppearance.read(pq)};
 }
 return Object.freeze({receive,query,inspect:()=>({strict:strict.inspect(),enhanced:enhanced.inspect(),strictAppearance:strictAppearance.inspect(),enhancedAppearance:enhancedAppearance.inspect()}),close(){strict.close();enhanced.close();strictAppearance.close();enhancedAppearance.close();}});
}
