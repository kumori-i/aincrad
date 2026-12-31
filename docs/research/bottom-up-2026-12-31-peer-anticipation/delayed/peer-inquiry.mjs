// A witnessed possibility guides personal inquiry, never imports a technique.
// Every motor forecast is earned by the observer's own paid experience.
import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {outcomes} from '../../native-local-contact/native/native-prediction-port.mjs';
export const INQUIRY_RULES=Object.freeze({nearTie:1.5,reach:80,epsilon:1e-12,maxAgeTicks:3600});
const motors=new Set(['grasp','pull','strike']),custody=outcomes.indexOf('custody-acquired');
export function peerInquiry(entry,model,scope,attempts,hypotheses){
 const {trace:tr,view:v,body,lifecycle,t,at}=entry??{};
 if(!tr||!v||!model||!scope||scope.actor!==v.actor||scope.epoch!==v.epoch||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2)return {reason:'priority-or-scope'};
 const base=tr.choices[0],a=base.action;
 if(!motors.has(a?.type)||!Number.isFinite(base.score))return {reason:'not-motor'};
 const ts=v.objects.filter(o=>o.id===a.targetId),target=ts[0],k=cue(target);
 if(ts.length!==1||target.scene!==v.scene||target.motion!=='still'||!(target.count>0)||!k||distance(v.position,target.position)>INQUIRY_RULES.reach||v.inventory.includes(target.id))return {reason:'not-feasible'};
 const hs=(hypotheses??[]).filter(h=>h.observer===v.actor&&h.peer!==v.actor&&h.epoch===v.epoch&&h.scene===v.scene&&h.effect==='custody-observed'&&h.provenance==='tentative-observation'&&h.motor===null&&h.cue===k&&h.source!==a.targetId&&h.t<t&&t-h.t<=INQUIRY_RULES.maxAgeTicks&&h.at<at);
 if(!hs.length)return {reason:'no-matching-peer-state'};
 const own=model.inspect().filter(r=>r.actor===v.actor&&r.session===scope.session&&r.scene===v.scene&&r.epoch===v.epoch&&r.at<at);
 if(own.some(r=>r.cue===k&&r.effect==='custody-acquired'))return {reason:'already-own-custody'};
 if(own.some(r=>r.cue===k&&r.motor===a.type&&r.effect==='material-detached'))return {reason:'preserve-known-success'};
 if(attempts.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<t&&d.action?.targetId===a.targetId&&motors.has(d.action.type)))return {reason:'already-tried-target'};
 const sequence=1+Math.max(0,...own.map(r=>r.sequence));
 const query=motor=>({actor:v.actor,session:scope.session,epoch:v.epoch,scene:v.scene,target:target.id,cue:k,motor,sequence,at});
 const p=model.predict(query(a.type));if(!p)return {reason:'no-baseline-forecast'};
 const baseline=p.hierarchical.probabilities[custody],options=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||!motors.has(c.action?.type)||c.action.targetId!==a.targetId||c.action.type===a.type||!(gap>0&&gap<INQUIRY_RULES.nearTie))continue;
  const q=query(c.action.type),forecast=model.predict(q);
  const evidence=own.filter(r=>r.motor===q.motor&&r.target!==q.target&&r.cue!==k&&r.effect==='custody-acquired'&&forecast?.hierarchical.otherEvents.includes(r.event));
  const probability=forecast?.hierarchical.probabilities[custody];
  options.push({index:i,gap,choice:structuredClone(c),query:q,evidence,probability});
 }
 const good=options.filter(o=>o.evidence.length&&o.probability>baseline+INQUIRY_RULES.epsilon).sort((a,b)=>b.probability-a.probability||a.gap-b.gap||a.index-b.index);
 return good.length?{reason:'eligible',...good[0],baseline,base:structuredClone(base),hypothesis:structuredClone(hs.at(-1))}:{reason:options.length?'no-better-own-evidence':'no-near-tie',baseline,options};
}
