import {bodyAllows,cue} from '../native-long-life/peer-cue.mjs';
const contact=new Set(['inspect_object','strike','grasp','pull']);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),err=reason=>({reason});
export function agencyInquiry(entry,body,lifecycle,onsets,history,used,priorIntentions=[]){
 const v=entry?.view,tr=entry?.trace;
 if(!v||!tr||!entry.actualMatch||entry.need!=='understanding'||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!bodyAllows(body,lifecycle))return err('priority-or-scope');
 if(priorIntentions.some(i=>i.actor===v.actor&&i.t<entry.t&&entry.t-i.t<=3600))return err('recent-body-intention');
 const base=tr.choices?.[0];if(!base||!contact.has(base.action?.type)||!base.action.targetId||!Number.isFinite(base.score))return err('not-contact');
 const recent=onsets.filter(e=>e.actor===v.actor&&e.epoch===v.epoch&&e.scene===v.scene&&e.observedAt<entry.t&&entry.t-e.observedAt<=600&&!used.has(e.id)).sort((a,b)=>b.observedAt-a.observedAt)[0];
 if(!recent)return err('no-unused-discrepancy');
 const object=v.objects.find(o=>o.id===base.action.targetId),c=cue(object);
 if(c&&entry.records?.some(r=>r.actor===v.actor&&r.epoch===v.epoch&&r.kind==='change'&&r.verb===base.action.type&&r.cue===c&&r.at<entry.at))return err('preserve-known-success');
 const choices=[];
 for(let index=1;index<tr.choices.length;index++){
  const x=tr.choices[index],a=x.action,o=x.origin;
  if(index===tr.sequence||index===tr.freeHand||a?.type!=='move'||!o||o.scene!==v.scene||o.objectId===base.action.targetId||!(o.observedAt<=entry.at)||!(x.score>0))continue;
  const gap=base.score-x.score;if(!(gap>0&&gap<1.5))continue;
  const target=v.objects.filter(z=>z.id===o.objectId&&z.scene===v.scene&&z.motion==='still'&&same(z.position,o.position));if(target.length!==1)continue;
  if(history.some(d=>d.actor===v.actor&&d.epoch===v.epoch&&d.t<entry.t&&entry.t-d.t<=3600&&d.action?.type==='move'&&same(d.action.target,a.target)))continue;
  choices.push({index,gap,choice:structuredClone(x)});
 }
 if(!choices.length)return err('no-feasible-near-tie-observed-move');
 choices.sort((a,b)=>a.gap-b.gap||a.index-b.index);return {reason:'eligible',signal:structuredClone(recent),...choices[0]};
}
