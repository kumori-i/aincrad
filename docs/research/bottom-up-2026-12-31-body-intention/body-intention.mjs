// A bounded prospective association follows a personally verified outcome;
// the host supplies certified physical receipt and current eligible menu.
import {appraiseBodyPaths} from './body-relevance.mjs';
export const INTENTION_RULES=Object.freeze({maxSeconds:60,nearTie:1.5});
export function formBodyIntention(scope,p,acquisition){
 if(!scope||!p||!acquisition||p.proposal?.kind!=='acquisition'||p.actor!==scope.actor||p.scope.session!==scope.session||p.epoch!==scope.epoch||acquisition.actor!==scope.actor||acquisition.session!==scope.session||acquisition.epoch!==scope.epoch||p.scene!==acquisition.scene||
 p.t>=acquisition.completedTick||p.at>=acquisition.acquiredAt||p.proposal.choice.action.targetId!==acquisition.sourceTarget||p.proposal.choice.action.type!==acquisition.firstMotor)return null;
 const paths=p.proposal.assessment.support.filter(x=>x.outputCue===acquisition.outputCue&&new Set(x.supports.map(r=>r.sourceTarget)).size>=2&&x.supports.every(r=>r.sourceTarget!==acquisition.sourceTarget&&r.recognizedAt<p.at));
 if(!paths.length||p.proposal.assessment.adverse)return null;
 return {...structuredClone(acquisition),formedAt:acquisition.acquiredAt,paths:structuredClone(paths)};
}
export function appraiseIntention(intent,scope,view,body,at,memory,history){
 if(!intent||scope?.actor!==intent.actor||scope.session!==intent.session||scope.epoch!==intent.epoch||view?.actor!==scope.actor||view.epoch!==scope.epoch||view.scene!==intent.scene||!(at>intent.formedAt&&at-intent.formedAt<=INTENTION_RULES.maxSeconds)||!view.inventory.includes(intent.outputTarget))return [];
 if(history.some(d=>d.actor===scope.actor&&d.epoch===scope.epoch&&d.t>intent.completedTick&&d.at<at&&d.action?.targetId===intent.outputTarget&&['sample','release','catch','grasp','pull','strike'].includes(d.action.type)))return [];
 const expectation=memory.expect({...scope,scene:intent.scene,sourceTarget:intent.sourceTarget,sourceCue:intent.sourceCue,firstMotor:intent.firstMotor,at});
 return [...new Set(intent.paths.map(p=>p.secondMotor))].flatMap(motor=>{
  const assessment=appraiseBodyPaths(expectation,body,{outputCue:intent.outputCue,motor});
  const support=assessment.support.filter(s=>intent.paths.some(p=>p.need===s.need&&p.secondMotor===s.secondMotor&&p.outputCue===s.outputCue));
  return !assessment.adverse&&support.length?[{motor,assessment:{...assessment,support,eligible:true}}]:[];
 });
}
