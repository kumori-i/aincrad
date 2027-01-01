// Research-only bounded choice on an actually available contact. The
// retained output identity was created/witnessed by this individual;
// its motor is learned from separate prior paid custody, and relevance
// from separate earlier sampled bodily consequences. No source species or
// fixed second-step action is encoded. Unknown intervening history is not
// treated as continuous ownership.
import {bodyAllows,cue,distance} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';
const same=(s,r)=>r&&['actor','session','epoch','scene'].every(k=>s[k]===r[k]);
const contact=new Set(['inspect_object','strike','grasp','pull']),positive=r=>['material-detached','custody-acquired'].includes(r.effect);
const no=reason=>({reason});
export function outputContinuationOpportunity(entry,scope,origins,custody,bodyRecords,physical,history,used){
 const {trace:tr,view:v,body,lifecycle,t,at,need,actualMatch}=entry??{};
 if(!scope||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||used||!Number.isSafeInteger(t)||!Number.isFinite(at)||!bodyAllows(body,lifecycle)||need!=='understanding'||actualMatch!==true||tr?.selected!==0||tr.sequence===0||tr.freeHand===0)return no('protected-or-scope');
 const needs=relevantNeeds(body);if(!needs.length)return no('no-current-need');
 const base=tr.choices?.[0],baseCue=cue(v.objects.find(o=>o.id===base?.action?.targetId));
 if(!base||!contact.has(base.action?.type)||!Number.isFinite(base.score))return no('noncontact-incumbent');
 if(physical.some(r=>same(scope,r)&&r.at<at&&r.cue===baseCue&&r.motor===base.action.type&&positive(r))||
 bodyRecords.some(r=>same(scope,r)&&r.recognizedAt<at&&r.sourceCue===baseCue&&r.firstMotor===base.action.type&&needs.some(n=>r[n]==='easing')))return no('preserve-known-incumbent');
 const candidates=[];
 for(const origin of origins.filter(o=>same(scope,o)&&o.at<at)){
  const target=origin.output,objs=v.objects.filter(o=>o.id===target&&o.scene===v.scene),o=objs[0],visual=cue(o);
  if(objs.length!==1||o.motion!=='still'||!(o.count>0)||visual!==origin.outputCue||v.inventory.includes(target)||distance(v.position,o.position)>80)continue;
  const support=custody.filter(r=>same(scope,r)&&r.at<at&&r.target!==target&&r.cue===visual),motors=new Set(support.map(r=>r.motor));
  const feedback=bodyRecords.filter(r=>same(scope,r)&&r.recognizedAt<at&&r.outputTarget!==target&&r.outputCue===visual);
  if(!support.length||feedback.some(r=>r.effect==='discomfort'||r.pain!=='none'))continue;
  const benefit=feedback.filter(r=>r.effect==='sustained'&&r.pain==='none'&&needs.some(n=>r[n]==='easing'));
  if(!benefit.length||custody.some(r=>same(scope,r)&&r.target===target&&r.at<at))continue;
  if(base.action.targetId===target&&motors.has(base.action.type))continue;
  for(let index=1;index<tr.choices.length;index++){
   const c=tr.choices[index],gap=base.score-c.score;
   if(index===tr.sequence||index===tr.freeHand||c.action?.targetId!==target||!motors.has(c.action.type)||!contact.has(c.action.type)||!(gap>0&&gap<1.5))continue;
   if(history.some(r=>r.actor===scope.actor&&r.epoch===scope.epoch&&r.at<at&&r.action?.targetId===target&&r.action.type===c.action.type))continue;
   candidates.push({index,gap,choice:structuredClone(c),origin:{source:origin.source,output:origin.output,event:origin.event,at:origin.at,sourceCue:origin.sourceCue,outputCue:origin.outputCue},priorGrip:support.filter(r=>r.motor===c.action.type).map(r=>({event:r.event,target:r.target,at:r.at, motor:r.motor})),priorBody:benefit.map(r=>({event:r.recognitionEvent,target:r.outputTarget,at:r.recognizedAt,need:needs.filter(n=>r[n]==='easing')}))});
  }
 }
 candidates.sort((a,b)=>a.index-b.index||a.origin.event-b.origin.event);
 return candidates.length?{reason:'eligible-tentative',base:structuredClone(base),needs,...candidates[0],continuityGuaranteed:false}:no('no-supported-output-continuation');
}
