// Shared genome mechanism: keep a tentative goal after an own paid physical
// result, based on distinct previous personal outcomes. It accepts a host's
// attested current sensation and known own actions, never executes an action.
export const LEARNED_OUTPUT_GOAL_RULES=Object.freeze({maxSeconds:60,minDistinct:2});
const keys=['actor','session','epoch','scene'],same=(s,r)=>r&&keys.every(k=>s[k]===r[k]),str=x=>typeof x==='string'&&x.length>0&&x.length<=512,int=x=>Number.isSafeInteger(x)&&x>=0,time=x=>Number.isFinite(x)&&x>=0;
const validScope=s=>s&&['actor','session','scene'].every(k=>str(s[k]))&&int(s.epoch);
export function formLearnedOutputGoal(scope,offer,custody,bodyRecords,completedTick){
 if(!validScope(scope)||!offer||!custody||!same(scope,offer.scope)||!same(scope,custody)||!int(offer.t)||!int(completedTick)||offer.t>=completedTick||
 !time(offer.at)||!time(custody.at)||!time(custody.started)||Math.abs(offer.at-custody.started)>1e-8||offer.at>=custody.at||
 !(Number.isFinite(custody.paid)&&custody.paid>0&&custody.paid<=custody.at-custody.started+1e-8)||
 !str(custody.target)||!str(custody.cue)||!str(custody.motor)||!int(custody.event)||custody.event===0||custody.outputState!=='held'||
 custody.target!==offer.gate?.origin?.output||custody.cue!==offer.gate.origin.outputCue||custody.motor!==offer.gate.choice?.action?.type||
 !int(offer.gate.origin.event)||!Array.isArray(offer.gate.needs)||!offer.gate.needs.every(str)||!Array.isArray(offer.gate.priorBody)||!Array.isArray(bodyRecords))return null;
 const evidence=bodyRecords.filter(r=>same(scope,r)&&r.outputTarget!==custody.target&&r.outputCue===custody.cue&&time(r.recognizedAt)&&r.recognizedAt<offer.at);
 if(evidence.some(r=>r.effect==='discomfort'||r.pain!=='none'))return null;
 const allowed=new Set(offer.gate.priorBody.map(r=>r.event)),paths=[];
 for(const need of new Set(offer.gate.needs)){
  const matching=evidence.filter(r=>allowed.has(r.recognitionEvent)&&int(r.recognitionEvent)&&str(r.outputTarget)&&r.effect==='sustained'&&r.pain==='none'&&r[need]==='easing'&&str(r.secondMotor));
  for(const motor of new Set(matching.map(r=>r.secondMotor))){
   const support=matching.filter(r=>r.secondMotor===motor);
   if(new Set(support.map(r=>r.outputTarget)).size<LEARNED_OUTPUT_GOAL_RULES.minDistinct)continue;
   paths.push({need,motor,support:support.map(r=>({event:r.recognitionEvent,target:r.outputTarget,at:r.recognizedAt}))});
  }
 }
 return paths.length?{...scope,target:custody.target,cue:custody.cue,acquisitionEvent:custody.event,formedAt:custody.at,completedTick,originEvent:offer.gate.origin.event,paths}:null;
}
export function queryLearnedOutputGoal(scope,goal,observation,bodyRecords,history){
 const no=reason=>({reason,paths:[],authority:false});
 if(!validScope(scope)||!same(scope,goal)||!same(scope,observation)||!time(observation.at)||!int(observation.t)||!time(goal.formedAt)||!int(goal.completedTick)||
 !(observation.at>goal.formedAt&&observation.at-goal.formedAt<=LEARNED_OUTPUT_GOAL_RULES.maxSeconds)||observation.t<=goal.completedTick||
 !Array.isArray(observation.needs)||!observation.needs.every(str)||!Array.isArray(bodyRecords)||!Array.isArray(history)||!Array.isArray(goal.paths))return no('scope-or-expired');
 if(observation.target!==goal.target||observation.held!==true||observation.cue!==goal.cue||observation.present!==true)return no('current-state-uncertain');
 if(history.some(d=>same(scope,d)&&d.target===goal.target&&d.t>goal.completedTick&&d.at<observation.at&&d.changesTarget===true))return no('own-intervening-action');
 const evidence=bodyRecords.filter(r=>same(scope,r)&&r.outputCue===goal.cue&&r.recognizedAt<observation.at);
 if(evidence.some(r=>r.effect==='discomfort'||r.pain!=='none'))return no('own-adverse');
 const paths=[];
 for(const p of goal.paths){
  if(!observation.needs.includes(p.need))continue;
  const matching=evidence.filter(r=>p.support.some(x=>x.event===r.recognitionEvent&&x.target===r.outputTarget&&x.at===r.recognizedAt)&&r.effect==='sustained'&&r.pain==='none'&&r[p.need]==='easing'&&r.secondMotor===p.motor);
  if(new Set(matching.map(r=>r.outputTarget)).size>=LEARNED_OUTPUT_GOAL_RULES.minDistinct)paths.push(structuredClone(p));
 }
 return {reason:paths.length?'tentative-own-goal':'need-or-support-insufficient',paths,authority:false};
}
