import {bodyAllows,cue,distance} from './peer-cue.mjs';
export function directRank(entry,cues,reach=80){
 const {trace:tr,view:v,body,lifecycle,records,tried,t}=entry??{};
 if(!tr||!v||!bodyAllows(body,lifecycle)||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!Array.isArray(tr.choices)||tr.choices.length<2)return null;
 const base=tr.choices[0],a=base.action;
 if(!['inspect_object','grasp','strike','pull'].includes(a?.type)||!Number.isFinite(base.score))return null;
 for(const h of [...cues].reverse()){
  const {q,body:seen,prediction:p}=h??{};
  if(q?.reason!=='visible-change-near-peer'||seen?.reason!=='observed-source-and-new-carried-body'||p?.reason!=='tentative-own-motion-match'||!p.label||q.observer!==v.actor||q.epoch!==v.epoch||q.scene!==v.scene||q.t>=t||t-q.t>720||q.source!==a.targetId||a.type===p.label||tried.includes(q.source)||records.some(r=>r.cue===q.appearance))continue;
  const o=v.objects.find(x=>x.id===q.source);
  if(!o||o.scene!==v.scene||o.motion!=='still'||!(o.count>0)||cue(o)!==q.appearance||distance(o.position,v.position)>reach||distance(o.position,q.anchor)>1e-8)continue;
  for(let i=1;i<tr.choices.length;i++){
   const c=tr.choices[i],gap=base.score-c.score;
   if(i===tr.sequence||i===tr.freeHand||c.action?.targetId!==q.source||c.action?.type!==p.label||!(gap>0&&gap<1.5))continue;
   return {index:i,gap,base:structuredClone(base),choice:structuredClone(c),hypothesis:structuredClone(h)};
  }
 }
 return null;
}
