import {learningProgress} from './learning-progress-opportunity.mjs';
import {LEARNING_PROGRESS_RULES} from './predictive-change.mjs';
import {bodyAllows,cue,distance} from './peer-cue.mjs';
const motors=new Set(['grasp','pull','strike']),positive=r=>['material-detached','custody-acquired'].includes(r.effect);
export function attentionOpportunity(entry,model,scope,attempts){
 const {trace:tr,view:v,body,lifecycle,t,at}=entry??{};
 if(!tr||!v||!model||!scope||scope.actor!==v.actor||scope.epoch!==v.epoch||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||entry.actualMatch===false)return {reason:'priority-or-scope'};
 const base=tr.choices[0],a=base.action;
 if(!motors.has(a?.type)||!Number.isFinite(base.score))return {reason:'not-motor'};
 function target(action){
  if(!motors.has(action?.type))return null;
  const ts=v.objects.filter(o=>o.id===action.targetId),o=ts[0];
  return ts.length===1&&o.scene===v.scene&&o.motion==='still'&&o.count>0&&cue(o)&&distance(v.position,o.position)<=80&&!v.inventory.includes(o.id)?o:null;
 }
 const source=target(a);if(!source)return {reason:'incumbent-not-feasible'};
 const own=model.inspect().filter(r=>r.actor===v.actor&&r.session===scope.session&&r.scene===v.scene&&r.epoch===v.epoch&&r.at<at);
 if(own.some(r=>r.cue===cue(source)&&r.motor===a.type&&positive(r)))return {reason:'preserve-known-success'};
 const query=(o,motor)=>({...scope,scene:v.scene,target:o.id,cue:cue(o),motor,sequence:Number.MAX_SAFE_INTEGER,at});
 const baseline=learningProgress(model,query(source,a.type));if(baseline.reason!=='estimated')return {reason:'unsupported-incumbent',baseline};
 const options=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],b=c.action;if(i===tr.sequence||i===tr.freeHand||!(c.score>0)||b?.targetId===a.targetId)continue;
  const o=target(b);if(!o)continue;
  if(attempts.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<t&&d.action?.targetId===o.id&&d.action.type===b.type))continue;
  if(own.some(r=>r.cue===cue(o)&&r.motor===b.type&&positive(r)))continue;
  const q=query(o,b.type),progress=learningProgress(model,q);
  options.push({index:i,gap:base.score-c.score,choice:structuredClone(c),query:q,progress});
 }
 const eligible=options.filter(o=>o.progress.reason==='estimated'&&o.progress.specificCount<baseline.specificCount&&o.progress.gain>=LEARNING_PROGRESS_RULES.minimumGain&&o.progress.gain>LEARNING_PROGRESS_RULES.ratio*baseline.gain).sort((a,b)=>b.progress.gain-a.progress.gain||b.choice.score-a.choice.score||a.index-b.index);
 return eligible.length?{reason:'eligible',...eligible[0],baseline,base:structuredClone(base)}:{reason:options.length?'no-higher-learning-progress':'no-other-object',baseline,options};
}
