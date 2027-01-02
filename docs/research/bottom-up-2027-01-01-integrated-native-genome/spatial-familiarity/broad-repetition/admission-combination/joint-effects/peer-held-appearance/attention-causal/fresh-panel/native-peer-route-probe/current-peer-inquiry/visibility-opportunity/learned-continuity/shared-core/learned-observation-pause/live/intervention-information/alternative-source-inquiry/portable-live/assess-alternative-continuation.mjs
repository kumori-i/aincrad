// A personally acquired prerequisite can justify testing an unresolved
// conditional expectation through an existing optional continuation.
// No edible label or forced procedure. Scope, physical ownership and
// current bodily priority are independently verified by the native host.
import {queryTentativeTransferGoal} from './tentative-transfer-goal.mjs';
import {relevantNeeds} from './body-relevance.mjs';
import {bodyAllows,cue} from './peer-cue.mjs';
const match=(s,r)=>r&&['actor','session','epoch','scene'].every(k=>s[k]===r[k]),no=reason=>({reason,authority:false});
export function assessAlternativeContinuation(scope,entry,ownChains,attempts,acq,goal){
 const v=entry?.view,tr=entry?.trace,at=entry?.at;
 if(!scope||!v||v.actor!==scope.actor||v.epoch!==scope.epoch||v.scene!==scope.scene||!Number.isFinite(at)||!Number.isSafeInteger(entry.t)||!Array.isArray(ownChains)||!Array.isArray(attempts)||!Array.isArray(entry.records)||entry.actualMatch===false||entry.need&&entry.need!=='understanding'||entry.protected===true||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||!bodyAllows(entry.body,entry.lifecycle))return no('priority-scope-or-body');
 if(!match(scope,acq)||acq.effect!=='custody-acquired'||acq.motor!=='grasp'||acq.source!==acq.output||!Number.isFinite(acq.at)||acq.at>=at||!Number.isSafeInteger(acq.endTick)||acq.endTick>=entry.t||!Number.isSafeInteger(acq.decisionTick)||acq.decisionTick>=acq.endTick||typeof acq.sourceCue!=='string'||typeof acq.outputCue!=='string'||!Number.isSafeInteger(acq.event)||!v.inventory.includes(acq.output))return no('no-own-completed-prerequisite');
 // Only unresolved and still physically held. Any intervening action on
 // this object, including a release/reacquisition, retires this offer.
 if(attempts.some(x=>x.actor===scope.actor&&x.epoch===scope.epoch&&x.t>acq.endTick&&x.t<entry.t&&x.action?.targetId===acq.output))return no('intervening-own-target-action');
 const object=v.objects.filter(x=>x.id===acq.output&&x.scene===scope.scene&&cue(x)===acq.outputCue&&x.count>0);
 if(object.length!==1)return no('no-current-matching-held-output');
 const needs=relevantNeeds(entry.body).filter(n=>['hunger','energy'].includes(n));
 if(!needs.length)return no('no-relevant-mild-need');
 const base=tr.choices[0];
 if(!['inspect_object','strike','pull','grasp'].includes(base?.action?.type)||base.action.targetId!==acq.output||!Number.isFinite(base.score))return no('preserve-other-ordinary-goal');
 if(entry.records.some(r=>match(scope,r)&&r.at<at&&r.target===base.action.targetId&&r.kind==='change'&&r.verb===base.action.type))return no('preserve-known-useful-base');
 const z=queryTentativeTransferGoal(scope,goal,{...scope,at,tick:entry.t,output:acq.output,outputCue:cue(object[0]),outputHeld:v.inventory.includes(acq.output),protected:false,needs},ownChains,attempts);
 if(z.reason!=='tentative-continuation-supported')return no('no-private-prerequisite-continuation-support');
 if(z.motor!=='sample'||z.target!==acq.output)return no('no-private-prerequisite-continuation-support');
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||c.action?.type!=='sample'||c.action.targetId!==acq.output||!(gap>0&&gap<1.5))continue;
  return {reason:'eligible-private-alternative-continuation',authority:false,index:i,source:acq.source,choice:structuredClone(c),base:structuredClone(base),gap,needs,evidence:structuredClone(z.support),acquisition:structuredClone(acq)};
 }
 return no('no-existing-near-tie-continuation');
}
