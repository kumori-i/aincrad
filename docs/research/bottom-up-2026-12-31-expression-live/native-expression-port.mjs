import {createExpressionAssociation} from './expression-association.mjs';
import {poseDelta,poseNorm,EXPRESSION_RULES} from './expression-pose.mjs';
import {createExpressionTemporal} from './expression-temporal.mjs';
const categories=new Set(['bodilyRelief','bodilyConcern','predictionSurprise']);
const own=(s,r)=>r&&r.actor===s.actor&&r.session===s.session&&r.epoch===s.epoch;
const validPose=p=>Array.isArray(p)&&p.length===6&&p.every(Number.isFinite);
export function createNativeExpressionPort(scope){
 let closed=false,scene=null,model=null,temporal=null,prior=null,ownChanges=[],permit=null,delayPermit=null;
 const counters={frames:0,scopeRejected:0,visibleChanges:0,calibrations:0,matches:0,witnesses:0,delayRecords:0,temporalHypotheses:0};
 function bindScene(x){if(scene===x)return;if(model)model.close();if(temporal)temporal.close();scene=x;prior=null;ownChanges=[];const s={...scope,scene};model=createExpressionAssociation(s,(a,r)=>a===scope.actor&&r===permit?r:null);temporal=createExpressionTemporal(s,(a,r)=>a===scope.actor&&r===delayPermit?r:null);}
 function body(r){if(closed||!own(scope,r)||typeof r.scene!=='string'){counters.scopeRejected++;return false;}bindScene(r.scene);delayPermit=r;let out;try{out=temporal.rememberOwn(r);}finally{delayPermit=null;}if(out)counters.delayRecords++;return !!out;}
 function stateEvents(es){if(closed)return;for(const e of es){if(!own(scope,e)||typeof e.scene!=='string'){counters.scopeRejected++;continue;}bindScene(e.scene);ownChanges.push({at:e.at,category:e.channel,identity:e.event});if(ownChanges.length>32)ownChanges.shift();}}
 function witness(r){if(closed||!own(scope,r)||typeof r.scene!=='string'){counters.scopeRejected++;return null;}bindScene(r.scene);const z=temporal.witness(r);if(z)counters.witnesses++;return z;}
 function frame(f,ownPose,peerPose){
  if(closed||f?.actor!==scope.actor||f.epoch!==scope.epoch||typeof f.scene!=='string'||!Number.isSafeInteger(f.t)||!Number.isFinite(f.at)){counters.scopeRejected++;return null;}
  bindScene(f.scene);const s={...scope,scene},changes=ownChanges.filter(e=>e.at<=f.at);ownChanges=ownChanges.filter(e=>e.at>f.at);
  const current={t:f.t,at:f.at,awake:f.awake,pose:validPose(ownPose)?[...ownPose]:null,peer:f.peer?.id??null,peerPose:validPose(peerPose)?[...peerPose]:null},contiguous=prior&&prior.t+15===f.t&&prior.awake&&f.awake;
  let observation=null,calibration=null;
  // Only numeric posture is present for the peer. No actual private event.
  if(contiguous&&current.peer&&current.peer===prior.peer&&current.peerPose&&prior.peerPose){
   const delta=poseDelta(prior.peerPose,current.peerPose);if(poseNorm(delta)>=EXPRESSION_RULES.minDelta){
    const result=model.interpret({...s,peer:current.peer,at:f.at,delta});counters.visibleChanges++;if(result.reason==='tentative-own-pose-match')counters.matches++;
    let hypothesis=null;if(result.reason==='tentative-own-pose-match'&&result.category==='bodilyConcern'){hypothesis=temporal.infer({...s,peer:current.peer,at:f.at,category:result.category,provenance:result.reason});if(hypothesis.reason==='tentative-temporal-source')counters.temporalHypotheses++;}
    observation={t:f.t,actor:scope.actor,peer:current.peer,result,norm:poseNorm(delta),hypothesis};
   }
  }
  // Interpret before own same-frame calibration.
  if(contiguous&&prior.pose&&current.pose&&changes.length===1&&categories.has(changes[0].category)){
   const e=changes[0],delta=poseDelta(prior.pose,current.pose),r={...s,at:f.at,identity:e.identity,category:e.category,delta};
   permit=r;let z;try{z=model.remember(r);}finally{permit=null;}
   if(z){counters.calibrations++;calibration={actor:scope.actor,t:f.t,category:z.category,identity:z.identity,norm:poseNorm(delta)};}
  }
  prior=current;counters.frames++;return {observation,calibration};
 }
 return Object.freeze({body,stateEvents,witness,frame,stats:()=>({...counters}),inspect:()=>closed?null:{calibration:model?.inspect()??[],temporal:temporal?.inspect()??null},close(){if(closed)return;closed=true;model?.close();temporal?.close();prior=null;ownChanges=[];}});
}
