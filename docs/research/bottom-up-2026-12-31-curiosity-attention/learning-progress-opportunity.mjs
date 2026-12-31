import {expectedPredictiveChange,LEARNING_PROGRESS_RULES} from './predictive-change.mjs';
import {bodyAllows,cue,distance} from './peer-cue.mjs';
const motors=new Set(['grasp','pull','strike']),positive=r=>['material-detached','custody-acquired'].includes(r.effect);
export function learningProgress(model,q){
 const p=model.predict(q);if(!p)return {reason:'no-prediction'};
 const h=p.hierarchical;if(!h||!Number.isInteger(h.specificCount)||!Number.isInteger(h.otherCount))return {reason:'invalid-prediction'};
 const earlier=model.inspect().filter(r=>r.actor===q.actor&&r.session===q.session&&r.epoch===q.epoch&&r.scene===q.scene&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence&&r.motor===q.motor);
 const specific=earlier.filter(r=>h.specificEvents.includes(r.event)&&r.cue===q.cue),other=earlier.filter(r=>h.otherEvents.includes(r.event)&&r.cue!==q.cue);
 if(specific.length!==h.specificCount||other.length!==h.otherCount||new Set([...specific,...other].map(r=>r.target)).size!==specific.length+other.length)return {reason:'invalid-evidence'};
 const all=[...specific,...other];
 if(all.length<2||new Set(all.map(r=>r.cue)).size<2||new Set(all.map(r=>r.effect)).size<2)return {reason:'insufficient-varied-motor-evidence'};
 const mass=LEARNING_PROGRESS_RULES.priorMass+specific.length,gain=expectedPredictiveChange(h.probabilities,mass);
 if(gain===null)return {reason:'invalid-probabilities'};
 return {reason:'estimated',gain,mass,probabilities:h.probabilities,specificCount:specific.length,otherCount:other.length,specific,other};
}
export function progressOpportunity(entry,model,scope,attempts){
 const {trace:tr,view:v,body,lifecycle,t,at}=entry??{};
 if(!tr||!v||!model||!scope||scope.actor!==v.actor||scope.epoch!==v.epoch||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||entry.actualMatch===false)return {reason:'priority-or-scope'};
 const base=tr.choices[0],a=base.action;
 if(!motors.has(a?.type)||!Number.isFinite(base.score))return {reason:'not-motor'};
 const targets=v.objects.filter(o=>o.id===a.targetId),target=targets[0],k=cue(target);
 if(targets.length!==1||target.scene!==v.scene||target.motion!=='still'||!(target.count>0)||!k||distance(v.position,target.position)>80||v.inventory.includes(target.id))return {reason:'not-feasible'};
 const own=model.inspect().filter(r=>r.actor===v.actor&&r.session===scope.session&&r.scene===v.scene&&r.epoch===v.epoch&&r.at<at);
 if(own.some(r=>r.cue===k&&r.motor===a.type&&positive(r)))return {reason:'preserve-known-success'};
 const query=motor=>({...scope,scene:v.scene,target:target.id,cue:k,motor,sequence:Number.MAX_SAFE_INTEGER,at});
 const baseline=learningProgress(model,query(a.type));
 if(baseline.reason!=='estimated')return {reason:'unsupported-incumbent',baseline};
 const opts=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score,b=c.action;
  if(i===tr.sequence||i===tr.freeHand||!motors.has(b?.type)||b.targetId!==target.id||b.type===a.type||!(gap>0&&gap<1.5))continue;
  if(attempts.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<t&&d.action?.targetId===target.id&&d.action.type===b.type))continue;
  if(own.some(r=>r.cue===k&&r.motor===b.type&&positive(r)))continue;
  const q=query(b.type),z=learningProgress(model,q);
  opts.push({index:i,gap,choice:structuredClone(c),query:q,progress:z});
 }
 const eligible=opts.filter(o=>o.progress.reason==='estimated'&&o.progress.specificCount<baseline.specificCount&&o.progress.gain>=LEARNING_PROGRESS_RULES.minimumGain&&o.progress.gain>LEARNING_PROGRESS_RULES.ratio*baseline.gain).sort((a,b)=>b.progress.gain-a.progress.gain||a.gap-b.gap||a.index-b.index);
 return eligible.length?{reason:'eligible',...eligible[0],baseline,base:structuredClone(base)}:{reason:opts.length?'no-higher-learning-progress':'no-near-tie',baseline,options:opts};
}
