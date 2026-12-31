// Opt-in research decision signal: test competing learned expectations,
// not maximization of generic surprise, a specified physical effect or reward.
import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {outcomes} from './native-prediction-port.mjs';
const motors=new Set(['grasp','pull','strike']);
export const CURIOSITY_RULES=Object.freeze({nearTie:1.5,epsilon:1e-12,reach:80});
const modal=p=>{const mx=Math.max(...p);return p.filter(x=>x===mx).length===1?p.indexOf(mx):null;};
const js=(a,b)=>{const m=a.map((x,i)=>(x+b[i])/2);return .5*a.reduce((s,x,i)=>s+x*Math.log(x/m[i])+b[i]*Math.log(b[i]/m[i]),0);};
export function conflict(model,q){
 const p=model.predict(q);if(!p)return {reason:'no-prediction'};
 const h=p.hierarchical;
 if(!h.specificCount||!h.otherCount)return {reason:'unsupported',specific:h.specificCount,other:h.otherCount};
 const own=model.inspect().filter(r=>r.actor===q.actor&&r.session===q.session&&r.epoch===q.epoch&&r.scene===q.scene&&r.target!==q.target&&r.at<q.at&&r.sequence<q.sequence&&r.motor===q.motor);
 const specific=own.filter(r=>h.specificEvents.includes(r.event)&&r.cue===q.cue),other=own.filter(r=>h.otherEvents.includes(r.event)&&r.cue!==q.cue&&!specific.some(s=>s.target===r.target));
 if(specific.length!==h.specificCount||other.length!==h.otherCount||new Set([...specific,...other].map(r=>r.target)).size!==specific.length+other.length)return {reason:'invalid-support'};
 const a=p.cueMotor.probabilities,b=outcomes.map(k=>(1+other.filter(r=>r.effect===k).length)/(outcomes.length+other.length));
 const x=modal(a),y=modal(b);
 if(x===null||y===null||x===y)return {reason:'no-modal-conflict',specific:specific.length,other:other.length};
 return {reason:'conflict',divergence:js(a,b),specific:structuredClone(specific),other:structuredClone(other),specificForecast:a,generalForecast:b,combined:h.probabilities};
}
export function opportunity(entry,model,scope,attempts){
 const {trace:tr,view:v,body,lifecycle,t,at}=entry??{};
 if(!tr||!v||!model||!scope||scope.actor!==v.actor||scope.epoch!==v.epoch||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2)return {reason:'priority-or-scope'};
 const base=tr.choices[0],a=base.action;
 if(!motors.has(a?.type)||!Number.isFinite(base.score))return {reason:'not-motor'};
 const targets=v.objects.filter(o=>o.id===a.targetId),target=targets[0],key=cue(target);
 if(targets.length!==1||target.scene!==v.scene||target.motion!=='still'||!(target.count>0)||!key||distance(v.position,target.position)>CURIOSITY_RULES.reach||v.inventory.includes(target.id))return {reason:'not-feasible'};
 const rs=model.inspect(),own=rs.filter(r=>r.actor===v.actor&&r.session===scope.session&&r.scene===v.scene&&r.epoch===v.epoch&&r.at<at);
 if(own.some(r=>r.cue===key&&r.motor===a.type&&['material-detached','custody-acquired'].includes(r.effect)))return {reason:'preserve-known-success'};
 const sequence=1+Math.max(0,...own.map(r=>r.sequence));
 const query=motor=>({actor:v.actor,session:scope.session,epoch:v.epoch,scene:v.scene,target:target.id,cue:key,motor,sequence,at});
 const baseline=conflict(model,query(a.type)),options=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||!motors.has(c.action?.type)||c.action.targetId!==a.targetId||c.action.type===a.type||!(gap>0&&gap<CURIOSITY_RULES.nearTie))continue;
  if(attempts.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<t&&d.action?.targetId===a.targetId&&d.action.type===c.action.type))continue;
  const q=query(c.action.type),z=conflict(model,q);
  options.push({index:i,gap,choice:structuredClone(c),query:q,conflict:z});
 }
 const eligible=options.filter(x=>x.conflict.reason==='conflict'&&x.conflict.divergence>(baseline.divergence??0)+CURIOSITY_RULES.epsilon).sort((a,b)=>b.conflict.divergence-a.conflict.divergence||a.gap-b.gap||a.index-b.index);
 return eligible.length?{reason:'eligible',...eligible[0],baseline,base:structuredClone(base)}:{reason:options.length?'no-stronger-conflict':'no-near-tie',baseline,options};
}
