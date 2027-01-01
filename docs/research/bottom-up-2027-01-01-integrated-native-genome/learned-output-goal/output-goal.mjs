// A personal prospective intention extends a verified, successfully completed
// preparatory custody action. The next motor and relevant need come from
// distinct earlier own paid body histories, not an authored food recipe.
import {bodyAllows,cue} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';
import {INTENTION_RULES} from './body-intention.mjs';
const same=(s,r)=>r&&['actor','session','epoch','scene'].every(k=>s[k]===r[k]),contact=new Set(['inspect_object','strike','pull','grasp']),positive=r=>['material-detached','custody-acquired'].includes(r.effect);
export function formOutputGoal(scope,offer,custody,bodyRecords,completedTick){
 if(!scope||!offer||!custody||!same(scope,offer.scope)||!same(scope,custody)||!Number.isSafeInteger(completedTick)||offer.t>=completedTick||
 offer.at>=custody.at||offer.at>custody.started+1e-8||custody.target!==offer.gate.origin.output||custody.cue!==offer.gate.origin.outputCue||custody.motor!==offer.gate.choice.action.type||custody.outputState!=='held'||!(custody.paid>0))return null;
 const evidence=bodyRecords.filter(r=>same(scope,r)&&r.outputTarget!==custody.target&&r.outputCue===custody.cue&&r.recognizedAt<offer.at);
 if(evidence.some(r=>r.effect==='discomfort'||r.pain!=='none'))return null;
 const allowed=new Set(offer.gate.priorBody.map(r=>r.event)),paths=[];
 for(const need of offer.gate.needs){
  const matching=evidence.filter(r=>allowed.has(r.recognitionEvent)&&r.effect==='sustained'&&r.pain==='none'&&r[need]==='easing'&&typeof r.secondMotor==='string');
  for(const motor of new Set(matching.map(r=>r.secondMotor))){
   const support=matching.filter(r=>r.secondMotor===motor);
   if(new Set(support.map(r=>r.outputTarget)).size<2)continue;
   paths.push({need,motor,support:support.map(r=>({event:r.recognitionEvent,target:r.outputTarget,at:r.recognizedAt}))});
  }
 }
 return paths.length?{...scope,target:custody.target,cue:custody.cue,acquisitionEvent:custody.event,formedAt:custody.at,completedTick,originEvent:offer.gate.origin.event,paths}:null;
}
export function outputGoalOpportunity(entry,scope,goal,bodyRecords,physical,history,used){
 const {trace:tr,view:v,body,lifecycle,at,t,need,actualMatch}=entry??{};
 const no=reason=>({reason});
 if(used||!same(scope,goal)||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!Number.isSafeInteger(t)||!(at>goal.formedAt&&at-goal.formedAt<=INTENTION_RULES.maxSeconds)||!v.inventory.includes(goal.target)||!bodyAllows(body,lifecycle)||need!=='understanding'||actualMatch!==true||tr?.selected!==0||tr.sequence===0||tr.freeHand===0)return no('priority-or-goal-expired');
 const current=v.objects.find(o=>o.id===goal.target&&o.scene===scope.scene);if(cue(current)!==goal.cue||!(current.count>0))return no('current-target-uncertain');
 if(history.some(d=>d.actor===scope.actor&&d.epoch===scope.epoch&&d.t>goal.completedTick&&d.at<at&&d.action?.targetId===goal.target&&d.action.type!=='inspect_object'))return no('own-intervening-action');
 const needs=relevantNeeds(body),currentEvidence=bodyRecords.filter(r=>same(scope,r)&&r.outputCue===goal.cue&&r.recognizedAt<at);
 if(currentEvidence.some(r=>r.effect==='discomfort'||r.pain!=='none'))return no('own-adverse');
 const base=tr.choices[0],baseCue=cue(v.objects.find(o=>o.id===base?.action?.targetId));
 if(!base||!contact.has(base.action?.type)||base.action.targetId===goal.target||!baseCue)return no('noncontact-or-unrelated-incumbent');
 if(physical.some(r=>same(scope,r)&&r.at<at&&r.cue===baseCue&&r.motor===base.action.type&&positive(r))||
 bodyRecords.some(r=>same(scope,r)&&r.recognizedAt<at&&r.sourceCue===baseCue&&r.firstMotor===base.action.type&&needs.some(n=>r[n]==='easing')))return no('preserve-known-incumbent');
 const options=[];
 for(const p of goal.paths){
  if(!needs.includes(p.need))continue;
  const q=currentEvidence.filter(r=>p.support.some(x=>x.event===r.recognitionEvent&&x.target===r.outputTarget&&x.at===r.recognizedAt)&&r.effect==='sustained'&&r.pain==='none'&&r[p.need]==='easing'&&r.secondMotor===p.motor);
  if(new Set(q.map(r=>r.outputTarget)).size<2)continue;
  for(const [index,c] of tr.choices.entries()){
   const gap=base.score-c.score;
   if(index===0||index===tr.sequence||index===tr.freeHand||!(gap>0&&gap<INTENTION_RULES.nearTie)||c.action.targetId!==goal.target||c.action.type!==p.motor)continue;
   options.push({index,gap,choice:structuredClone(c),need:p.need,support:p.support});
  }
 }
 options.sort((a,b)=>a.index-b.index);
 return options.length?{reason:'eligible-tentative',base:structuredClone(base),goal:structuredClone(goal),...options[0]}:no('no-feasible-goal-continuation');
}
