import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {outcomes} from './native-prediction-port.mjs';
const motors=new Set(['grasp','pull','strike']),positive=r=>['material-detached','custody-acquired'].includes(r.effect);
const change=h=>outcomes.reduce((n,e,i)=>n+(e==='observed-nondetachment'?0:h.probabilities[i]),0);
export function peerStableInquiry(entry,model,scope,attempts,signals){
 const {trace:tr,view:v,body,lifecycle,t,at}=entry??{};
 if(!tr||!v||!model||!scope||scope.actor!==v.actor||scope.epoch!==v.epoch||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2||entry.actualMatch===false)return {reason:'priority-or-scope'};
 const base=tr.choices[0],a=base.action;
 if(!motors.has(a?.type)||!Number.isFinite(base.score))return {reason:'not-motor'};
 const ts=v.objects.filter(o=>o.id===a.targetId),target=ts[0],k=cue(target);
 if(ts.length!==1||target.scene!==v.scene||target.motion!=='still'||!(target.count>0)||!k||distance(v.position,target.position)>80||v.inventory.includes(target.id))return {reason:'not-feasible'};
 const hs=(signals??[]).filter(o=>o.observer===v.actor&&o.peer!==v.actor&&o.epoch===v.epoch&&o.scene===v.scene&&o.effect==='no-visible-detachment-or-custody'&&o.provenance==='tentative-observation'&&o.cue===k&&o.motor===a.type&&o.source!==target.id&&o.t<t&&t-o.t<=3600&&o.at<at);
 if(!hs.length)return {reason:'no-matching-observed-attempt'};
 const own=model.inspect().filter(r=>r.actor===v.actor&&r.session===scope.session&&r.epoch===v.epoch&&r.scene===v.scene&&r.at<at);
 if(own.some(r=>r.cue===k&&r.motor===a.type))return {reason:'own-comparable-experience'};
 const tried=motor=>attempts.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<t&&d.action?.targetId===target.id&&d.action.type===motor);
 if(tried(a.type))return {reason:'own-target-trial'};
 const query=motor=>({...scope,scene:v.scene,target:target.id,cue:k,motor,sequence:Number.MAX_SAFE_INTEGER,at});
 const inc=model.predict(query(a.type));if(!inc?.hierarchical.otherCount)return {reason:'unsupported-incumbent'};
 const baseline=change(inc.hierarchical),opts=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],b=c.action,gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||!motors.has(b?.type)||b.targetId!==target.id||b.type===a.type||!(gap>0&&gap<1.5)||tried(b.type))continue;
  if(own.some(r=>r.cue===k&&r.motor===b.type&&positive(r)))continue;
  const q=query(b.type),f=model.predict(q),support=own.filter(r=>r.motor===b.type&&r.cue!==k&&r.target!==target.id&&positive(r)&&f?.hierarchical.otherEvents.includes(r.event));
  const probability=f?change(f.hierarchical):null;
  opts.push({index:i,gap,choice:structuredClone(c),query:q,probability,support});
 }
 const candidates=opts.filter(x=>x.support.length&&x.probability>baseline+1e-12).sort((a,b)=>b.probability-a.probability||a.gap-b.gap||a.index-b.index);
 return candidates.length?{reason:'eligible',...candidates[0],baseline,observed:structuredClone(hs.at(-1))}:{reason:opts.length?'no-better-own-supported-inquiry':'no-near-tie',baseline,options:opts};
}
