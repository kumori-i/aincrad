import {bodyAllows,cue,distance} from './peer-cue.mjs';
const motors=new Set(['grasp','pull','strike']);
export function custodyOpportunity(entry,records,attempts){
 const {trace:tr,view:v,body,lifecycle,t,at}=entry??{};
 if(!tr||!v||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2)return {reason:'priority'};
 const base=tr.choices[0],a=base.action;
 if(!motors.has(a?.type)||!Number.isFinite(base.score))return {reason:'not-physical-contact'};
 const target=v.objects.find(o=>o.id===a.targetId);
 if(!target||target.scene!==v.scene||target.motion!=='still'||!(target.count>0)||!cue(target)||distance(v.position,target.position)>80||v.inventory.includes(target.id))return {reason:'not-visible-feasible'};
 const prior=records.filter(r=>r.actor===v.actor&&r.epoch===v.epoch&&r.scene===v.scene&&r.at<at&&r.cue===cue(target));
 if(prior.some(r=>r.verb===a.type&&r.kind==='change'))return {reason:'preserve-known-success'};
 const tried=attempts.some(r=>r.actor===v.actor&&r.epoch===v.epoch&&r.t<t&&r.action?.targetId===a.targetId&&motors.has(r.action.type));
 if(tried)return {reason:'previous-motor-contact'};
 const candidates=[];
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],gap=base.score-c.score;
  if(i===tr.sequence||i===tr.freeHand||!motors.has(c.action?.type)||c.action.targetId!==a.targetId||c.action.type===a.type||!(gap>0&&gap<1.5))continue;
  const e=prior.filter(r=>r.verb===c.action.type).at(-1);
  if(e?.kind!=='change'||e.effect!=='custody-acquired'||e.target===target.id)continue;
  candidates.push({index:i,gap,choice:structuredClone(c),evidence:structuredClone(e)});
 }
 if(!candidates.length)return {reason:'no-custody-supported-near-tie'};
 return {reason:'eligible',...candidates.sort((x,y)=>x.gap-y.gap||x.index-y.index)[0],base:structuredClone(base)};
}
