import {bodyAllows,cue,distance} from './peer-cue.mjs';
const motors=new Set(['inspect_object','strike','pull','grasp','catch']),positive=r=>['material-detached','custody-acquired'].includes(r.effect);
export function directedInquiry(entry,scope,observed,attempts){
 const v=entry?.view,tr=entry?.trace,t=entry?.t,at=entry?.at,no=reason=>({reason});
 if(!v||scope.actor!==v.actor||scope.epoch!==v.epoch||scope.scene!==v.scene||!bodyAllows(entry.body,entry.lifecycle)||entry.actualMatch===false||entry.need!=='understanding'||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0)return no('priority-or-scope');
 const b=tr.choices?.[0],act=b?.action;if(!motors.has(act?.type)||!Number.isFinite(b.score)||v.inventory.includes(act.targetId))return no('no-visible-contact-incumbent');
 const xs=v.objects.filter(o=>o.id===act.targetId),o=xs[0],k=cue(o);if(xs.length!==1||o.motion!=='still'||o.scene!==scope.scene||o.count<=0||!k||distance(o.position,v.position)>80)return no('no-visible-contact-incumbent');
 const seen=observed.filter(h=>h.observer===v.actor&&h.peer!==v.actor&&h.epoch===v.epoch&&h.scene===v.scene&&h.source===o.id&&h.appearance===k&&h.reason==='visible-change-near-peer'&&h.provenance==='observed-not-experienced'&&h.uncertain===true&&h.t<t&&h.at<at&&t-h.t<=3600&&h.recognition?.reason==='tentative-own-motion-match'&&h.recognition.label===h.motor&&distance(o.position,h.anchor)<1e-8);
 if(!seen.length)return no('no-retained-directed-observation');
 const own=(entry.records??[]).filter(r=>r.actor===scope.actor&&r.epoch===scope.epoch&&r.session===scope.session&&r.scene===scope.scene&&r.at<at);
 if(own.some(r=>r.cue===k&&r.motor===act.type&&positive(r)))return no('preserve-own-success');
 let reason='no-supported-near-tie';
 for(const h of [...seen].reverse()){
  if(act.type===h.motor||own.some(r=>r.cue===k&&r.motor===h.motor&&positive(r))||attempts.some(d=>d.actor===scope.actor&&d.epoch===scope.epoch&&d.t<t&&d.action?.targetId===o.id&&d.action.type===h.motor)){reason='already-tried-or-owned-motor';continue;}
  const options=tr.choices.filter(c=>c.action?.targetId===o.id&&c.action.type===h.motor);
  if(!options.length){reason=v.inventory.length>=4&&['pull','grasp'].includes(h.motor)?'motor-unavailable-hands-full':'motor-unavailable';continue;}
  for(let i=1;i<tr.choices.length;i++){
   const c=tr.choices[i],gap=b.score-c.score;if(i===tr.sequence||i===tr.freeHand||c.action?.targetId!==o.id||c.action.type!==h.motor||!(gap>0&&gap<1.5))continue;
   return {reason:'eligible',index:i,gap,base:structuredClone(b),choice:structuredClone(c),hypothesis:structuredClone(h)};
  }
 }
 return no(reason);
}
