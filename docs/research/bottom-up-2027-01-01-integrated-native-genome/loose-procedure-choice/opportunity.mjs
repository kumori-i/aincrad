import {bodyAllows,cue,distance} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';
const same=(s,r)=>r&&['actor','session','epoch','scene'].every(k=>s[k]===r[k]),positive=r=>['material-detached','custody-acquired'].includes(r.effect);
const motor=new Set(['inspect_object','strike','pull','grasp']);
const no=reason=>({reason});
export function looseProcedureOpportunity(entry,scope,memory,direct,physical,history,used){
 const {trace:tr,view:v,body,lifecycle,at,t,need,actualMatch}=entry??{};
 if(!scope||!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!memory||used||!Number.isFinite(at)||!Number.isSafeInteger(t)||!bodyAllows(body,lifecycle)||need!=='understanding'||actualMatch!==true||tr?.selected!==0||tr.sequence===0||tr.freeHand===0)return no('protected-or-scope');
 const needs=relevantNeeds(body);if(!needs.length)return no('no-current-body-need');
 const base=tr.choices?.[0],target=base?.action?.targetId;if(!base||!Number.isFinite(base.score)||!motor.has(base.action?.type)||!target)return no('not-object-incumbent');
 const objects=v.objects.filter(o=>o.id===target&&o.scene===v.scene),object=objects[0],visual=cue(object);
 if(objects.length!==1||object.motion!=='still'||!(object.count>0)||!visual||v.inventory.includes(target)||distance(v.position,object.position)>80)return no('not-current-feasible-source');
 const learned=physical.filter(r=>same(scope,r)&&r.at<at);
 const isPreferred=type=>memory.available({...scope,at,sourceCue:visual,sourceTarget:target,motor:type}).filter(r=>r.feedback?.effect!=='discomfort'&&r.feedback?.pain==='none'&&needs.some(n=>r.feedback[n]==='easing'));
 if(isPreferred(base.action.type).length)return no('natural-incumbent-longer-path');
 if(learned.some(r=>r.cue===visual&&r.motor===base.action.type&&positive(r)))return no('preserve-known-incumbent');
 const bodyRecords=direct.filter(r=>same(scope,r)&&r.recognizedAt<at&&r.sourceCue===visual);
 if(bodyRecords.some(r=>r.effect==='discomfort'||r.pain!=='none'))return no('own-adverse-direct');
 if(tr.choices.some(c=>c.action?.targetId===target&&bodyRecords.some(r=>r.sourceTarget!==target&&r.firstMotor===c.action.type&&needs.some(n=>r[n]==='easing'))))return no('preserve-available-simpler-path');
 if(memory.inspect().some(r=>r.origin.sourceCue===visual&&r.feedback.recognizedAt<at&&(r.feedback.effect==='discomfort'||r.feedback.pain!=='none')))return no('own-adverse-longer-path');
 const options=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],action=c.action,gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||action?.targetId!==target||action.type===base.action.type||!motor.has(action.type)||!(gap>0&&gap<1.5))continue;
  if(history.some(r=>r.actor===v.actor&&r.epoch===v.epoch&&r.at<at&&r.action?.targetId===target&&r.action.type===action.type))continue;
  const support=isPreferred(action.type);
  if(!support.length)continue;options.push({index:i,gap,choice:structuredClone(c),support:support.map(r=>({source:r.origin.source,output:r.origin.output,steps:r.steps,at:r.feedback.recognizedAt,need:needs.filter(n=>r.feedback[n]==='easing')}))});
 }
 options.sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return options.length?{reason:'eligible-tentative',base:structuredClone(base),target,visual,needs,...options[0]}:no('no-supported-alternative');
}
