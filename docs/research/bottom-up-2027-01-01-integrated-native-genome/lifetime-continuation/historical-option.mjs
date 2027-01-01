// Frozen same-object optional historical evidence rule. No outcome target,
// actor, clock tick, goal reward or peer knowledge is supplied.
import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {outcomes} from './native-prediction-port.mjs';
const positive=r=>['custody-acquired','material-detached'].includes(r.effect),motors=new Set(['strike','pull','grasp']);
export function historicalOption(entry,model,hist,attempts){
 const {t,at,view:v,trace:tr,body,lifecycle}=entry??{},sc=hist?.scope();
 if(!v||!sc||sc.state!=='awake'||sc.actor!==v.actor||sc.epoch!==v.epoch||sc.scene!==v.scene||!tr||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0||entry.actualMatch===false||entry.need&&entry.need!=='understanding')return {reason:'priority'};
 const ba=tr.choices[0]?.action,o=v.objects.find(o=>o.id===ba?.targetId);
 if(!motors.has(ba?.type)||!o||o.scene!==v.scene||o.motion!=='still'||o.count<=0||!cue(o)||distance(o.position,v.position)>80||v.inventory.includes(o.id))return {reason:'no-feasible-incumbent-motor'};
 const rs=model.inspect(),own=rs.filter(r=>r.actor===v.actor&&r.epoch===v.epoch&&r.scene===v.scene&&r.at<at);
 if(own.some(r=>r.cue===cue(o)&&r.motor===ba.type&&positive(r)))return {reason:'preserve-current-success'};
 if(attempts.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<t&&d.action?.targetId===o.id&&motors.has(d.action.type)))return {reason:'already-tried-current-target'};
 function expectation(motor){
  const query={...sc,target:o.id,cue:cue(o),motor,at,sequence:1+Math.max(0,...rs.map(r=>r.sequence))},z=hist.query(query),f=model.predict(query);
  if(!z||!f)return null;
  const prior=z.reason==='historical-own-evidence'?outcomes.map(l=>(1+z.evidence.filter(r=>r.effect===l).length)/(outcomes.length+z.evidence.length)):null;
  const prob=prior??f.hierarchical.probabilities;
  return {query,z,prob,positive:prob[outcomes.indexOf('material-detached')]+prob[outcomes.indexOf('custody-acquired')]};
 }
 const base=expectation(ba.type),options=[];
 if(!base)return {reason:'no-baseline'};
 for(let index=1;index<tr.choices.length;index++){
  const c=tr.choices[index],act=c.action,gap=tr.choices[0].score-c.score;
  if(index===tr.sequence||index===tr.freeHand||act?.targetId!==o.id||act.type===ba.type||!motors.has(act.type)||!(gap>0&&gap<1.5))continue;
  const h=expectation(act.type);
  if(h?.z.reason!=='historical-own-evidence'||!positive(h.z.evidence.at(-1))||!(h.positive>base.positive))continue;
  options.push({index,action:act,gap,expectation:h,choice:structuredClone(c)});
 }
 if(!options.length)return {reason:'no-historical-option'};
 options.sort((a,b)=>b.expectation.positive-a.expectation.positive||a.gap-b.gap||a.index-b.index);
 return {reason:'eligible',kind:'historical-own-reuse',...options[0],base,options};
}
