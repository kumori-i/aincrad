// Independent attention mechanism: observed physical possibilities can
// make a different visible object worth approaching without a known motor.
import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {same} from './route-proof.mjs';
export const ATTENTION_RULES=Object.freeze({nearTie:1.5,reach:80,minProgress:20,maxAgeTicks:3600});
export function peerAttention(entry,model,scope,attempts,hypotheses){
 const {trace:tr,view:v,body,lifecycle,t,at}=entry??{};
 if(!tr||!v||!model||!scope||scope.actor!==v.actor||scope.epoch!==v.epoch||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2)return {reason:'priority-or-scope'};
 const base=tr.choices[0];
 if(base.action?.type!=='move'||!base.origin||!Number.isFinite(base.score))return {reason:'not-optional-object-route'};
 const hs=(hypotheses??[]).filter(h=>h.observer===v.actor&&h.peer!==v.actor&&h.epoch===v.epoch&&h.scene===v.scene&&h.effect==='custody-observed'&&h.provenance==='tentative-observation'&&h.motor===null&&h.t<t&&t-h.t<=ATTENTION_RULES.maxAgeTicks&&h.at<at);
 if(!hs.length)return {reason:'no-retained-peer-state'};
 const own=model.inspect().filter(r=>r.actor===v.actor&&r.session===scope.session&&r.scene===v.scene&&r.epoch===v.epoch&&r.at<at),options=[];
 const eligibleHypothesis=(o)=>hs.filter(h=>h.source!==o.id&&h.cue===cue(o)&&!own.some(r=>r.cue===h.cue&&r.effect==='custody-acquired'));
 // No diversion if native choice already investigates a relevant possibility.
 const incumbent=v.objects.find(o=>o.id===base.origin.objectId);
 if(incumbent&&eligibleHypothesis(incumbent).length)return {reason:'incumbent-already-relevant'};
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],origin=c.origin,gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||c.action?.type!=='move'||!origin||same(c.action,base.action)||origin.objectId===base.origin.objectId||!(gap>0&&gap<ATTENTION_RULES.nearTie))continue;
  const ts=v.objects.filter(o=>o.id===origin.objectId&&o.scene===v.scene),o=ts[0];
  if(ts.length!==1||origin.scene!==v.scene||!same(o.position,origin.position)||!Number.isFinite(origin.observedAt)||origin.observedAt>at||o.motion!=='still'||!(o.count>0)||v.inventory.includes(o.id))continue;
  const left=distance(v.position,o.position),progress=left-distance(c.action.target,o.position);
  if(!(left>ATTENTION_RULES.reach&&progress>ATTENTION_RULES.minProgress))continue;
  if(attempts.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<t&&d.action?.targetId===o.id))continue;
  const matching=eligibleHypothesis(o);
  if(!matching.length)continue;
  // Require unresolved firsthand evidence: agent actually attempted a
  // different similar object and observed noncustody, not inherited ignorance.
  const evidence=own.filter(r=>r.target!==o.id&&r.cue===cue(o)&&r.effect==='observed-nondetachment');
  if(!evidence.length)continue;
  options.push({index:i,gap,choice:structuredClone(c),hypothesis:structuredClone(matching.at(-1)),evidence,left,progress});
 }
 options.sort((a,b)=>a.gap-b.gap||a.index-b.index);
 return options.length?{reason:'eligible',...options[0],base:structuredClone(base)}:{reason:'no-qualifying-route'};
}
