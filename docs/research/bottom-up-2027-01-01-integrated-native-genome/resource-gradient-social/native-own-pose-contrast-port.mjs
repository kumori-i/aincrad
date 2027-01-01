// Parallel research-only observer. It never returns a decision and receives
// the existing numeric proprioceptive/visible peer pose projection only.
import {createOwnPoseContrast} from './own-pose-contrast.mjs';
import {createOwnDelaySourceHypothesis} from './own-delay-source-hypothesis.mjs';
import {poseDelta,poseNorm,EXPRESSION_RULES} from './expression-pose.mjs';
const categories=new Set(['bodilyRelief','bodilyConcern','predictionSurprise']);
const own=(s,r)=>r&&r.actor===s.actor&&r.session===s.session&&r.epoch===s.epoch;
const validPose=p=>Array.isArray(p)&&p.length===6&&p.every(Number.isFinite);
export function createNativeOwnPoseContrastPort(scope){
 let closed=false,scene=null,model=null,temporal=null,prior=null,ownChanges=[],permit=null,delayPermit=null,witnessPermit=null,bodyEvidence=new Map();
 const stats={frames:0,calibrations:0,observations:0,classifications:0,sourceHypotheses:0,ownDelay:0,witnesses:0,scopeRejected:0};
 function bind(x){
  if(x===scene)return;model?.close();temporal?.close();scene=x;prior=null;ownChanges=[];bodyEvidence.clear();const s={...scope,scene};
  model=createOwnPoseContrast(s,(a,x)=>a===scope.actor&&x===permit?x:null);
  temporal=createOwnDelaySourceHypothesis(s,(a,x)=>a===scope.actor&&x===delayPermit?x:null,(a,x)=>a===scope.actor&&x===witnessPermit?x:null);
 }
 function body(r){if(closed||!own(scope,r)||typeof r.scene!=='string'){stats.scopeRejected++;return false;}bind(r.scene);bodyEvidence.set(r.recognitionEvent,structuredClone(r));if(bodyEvidence.size>128)bodyEvidence.delete(bodyEvidence.keys().next().value);return true;}
 function stateEvents(es){
  if(closed)return;
  for(const e of es){if(!own(scope,e)||typeof e.scene!=='string'){stats.scopeRejected++;continue;}bind(e.scene);ownChanges.push({at:e.at,category:e.channel,identity:e.event});if(ownChanges.length>32)ownChanges.shift();
   if(!['bodilyConcern','bodilyRelief'].includes(e.channel))continue;const r=bodyEvidence.get(e.proof.recognitionEvent);
   if(!r||r.ingestionId!==e.proof.ingestion||r.recognizedAt!==e.at)continue;
   const z={...scope,scene,category:e.channel,identity:e.channel+':'+e.event,sourceTarget:r.outputTarget,eventAt:r.sampledAt,observedAt:r.recognizedAt};
   delayPermit=z;try{if(temporal.remember(z))stats.ownDelay++;}finally{delayPermit=null;}
  }
 }
 function witness(r,id){
  if(closed||!own(scope,r)||typeof r.scene!=='string'||!Number.isSafeInteger(id)||id<=0){stats.scopeRejected++;return null;}bind(r.scene);
  const z={...scope,scene,identity:'witness:'+id,peer:r.peer,sourceTarget:r.sourceTarget,sourceCue:r.sourceCue,at:r.at};witnessPermit=z;
  try{const q=temporal.observe(z);if(q)stats.witnesses++;return q;}finally{witnessPermit=null;}
 }
 function frame(f,ownPose,peerPose){
  if(closed||f?.actor!==scope.actor||f.epoch!==scope.epoch||typeof f.scene!=='string'||!Number.isSafeInteger(f.t)||!Number.isFinite(f.at)){stats.scopeRejected++;return null;}
  bind(f.scene);const s={...scope,scene},changes=ownChanges.filter(e=>e.at<=f.at);ownChanges=ownChanges.filter(e=>e.at>f.at);
  const current={t:f.t,at:f.at,awake:f.awake,pose:validPose(ownPose)?[...ownPose]:null,peer:f.peer?.id??null,peerPose:validPose(peerPose)?[...peerPose]:null},contiguous=prior&&prior.t+15===f.t&&prior.awake&&f.awake;let observation=null,calibration=null;
  if(contiguous&&current.peer&&current.peer===prior.peer&&current.peerPose&&prior.peerPose){
   const delta=poseDelta(prior.peerPose,current.peerPose),norm=poseNorm(delta);
   if(norm>=EXPRESSION_RULES.minDelta){
    const result=model.interpret({...s,peer:current.peer,at:f.at,delta});stats.observations++;
    if(result.reason==='tentative-own-pose-match')stats.classifications++;
    // Diagnostic only; source attribution can be wrong even with a correct
    // visible state interpretation. Never supplied to a decision.
    let hypothesis=null;if(result.reason==='tentative-own-pose-match'&&['bodilyRelief','bodilyConcern'].includes(result.category)){
     hypothesis=temporal.infer({...s,peer:current.peer,at:f.at,category:result.category,provenance:result.reason});
     if(hypothesis.reason==='tentative-visible-source')stats.sourceHypotheses++;
    }
    observation={t:f.t,actor:scope.actor,peer:current.peer,result,norm,hypothesis};
   }
  }
  if(contiguous&&prior.pose&&current.pose&&changes.length===1&&categories.has(changes[0].category)){
   const e=changes[0],delta=poseDelta(prior.pose,current.pose),r={...s,at:f.at,identity:e.identity,category:e.category,delta};
   permit=r;let z;try{z=model.remember(r);}finally{permit=null;}if(z){stats.calibrations++;calibration={actor:scope.actor,t:f.t,category:z.category,identity:z.identity,norm:poseNorm(delta)};}
  }
  prior=current;stats.frames++;return {observation,calibration};
 }
 return Object.freeze({body,stateEvents,witness,frame,stats:()=>({...stats}),inspect:()=>closed?null:{calibration:model?.inspect()??[],temporal:temporal?.inspect()??null},close(){if(closed)return;closed=true;model?.close();temporal?.close();bodyEvidence.clear();prior=null;ownChanges=[];}});
}
