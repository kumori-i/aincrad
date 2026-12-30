// Research-only short-term, cue-specific persistence pressure. In this
// version it refers only to witnessed no-detachment after paid motor contact,
// not a belief that the action is useless or a subjective emotional state.
import {bodyAllows,cue,distance} from './peer-cue.mjs';
const motors=new Set(['grasp','pull','strike']);
export const RULES=Object.freeze({window:90,minDistinct:2,nearTie:1.5,maxPressure:4});
export function pressure(records,actor,epoch,scene,at,key,verb){
 if(!motors.has(verb)||!key)return {value:0,evidence:[],reset:null};
 const prior=records.filter(r=>r.actor===actor&&r.epoch===epoch&&r.scene===scene&&r.at<at&&at-r.at<=RULES.window&&r.cue===key&&r.verb===verb&&r.paidSeconds>0);
 // A genuine observed material change resets the pressure; unknown is never a failure.
 const reset=prior.filter(r=>r.kind==='change').at(-1);
 const seen=new Map();
 for(const r of prior)if(r.kind==='unchanged'&&(!reset||r.at>reset.at))seen.set(r.target,r);
 const evidence=[...seen.values()].slice(-RULES.maxPressure);
 return {value:evidence.length/RULES.maxPressure,evidence,reset:reset?.event??null};
}
export function candidate(entry,records,attempts){
 const {trace:tr,view:v,body,lifecycle,t}=entry??{};
 if(!tr||!v||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2)return {reason:'priority-or-no-alternative'};
 const base=tr.choices[0],a=base.action;
 if(!motors.has(a?.type)||!Number.isFinite(base.score))return {reason:'not-physical-contact'};
 const target=v.objects.find(o=>o.id===a.targetId);
 if(!target||target.scene!==v.scene||target.motion!=='still'||!(target.count>0)||!cue(target)||distance(v.position,target.position)>80||v.inventory.includes(target.id))return {reason:'no-visible-feasible-source'};
 const p=pressure(records,v.actor,v.epoch,v.scene,entry.at,cue(target),a.type);
 if(p.evidence.length<RULES.minDistinct)return {reason:'insufficient-pressure',value:p.value};
 // Even an older positive record must not be discarded simply because a
 // newer recent panel contains non-detachments. Known-success logic belongs to the learner.
 if(records.some(r=>r.actor===v.actor&&r.epoch===v.epoch&&r.scene===v.scene&&r.at<entry.at&&r.cue===cue(target)&&r.verb===a.type&&r.kind==='change'))return {reason:'preserve-observed-success',value:p.value};
 const feasible=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||!motors.has(c.action?.type)||c.action.targetId!==a.targetId||c.action.type===a.type||!(gap>0&&gap<RULES.nearTie))continue;
  if(attempts.some(x=>x.actor===v.actor&&x.epoch===v.epoch&&x.t<t&&x.action?.targetId===a.targetId&&x.action.type===c.action.type))continue;
  feasible.push({index:i,gap,choice:structuredClone(c)});
 }
 if(!feasible.length)return {reason:'no-untested-near-tie',value:p.value};
 const next=feasible.sort((x,y)=>x.gap-y.gap||x.index-y.index)[0];
 return {reason:'eligible',...next,base:structuredClone(base),value:p.value,evidence:structuredClone(p.evidence)};
}
