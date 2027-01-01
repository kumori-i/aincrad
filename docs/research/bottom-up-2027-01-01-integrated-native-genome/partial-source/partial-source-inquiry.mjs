import {bodyAllows,cue,distance} from './peer-cue.mjs';import {relevantNeeds} from './body-relevance.mjs';
const motors=new Set(['pull','grasp','strike','inspect_object']),acquire=new Set(['pull','grasp']);
export function partialSourceInquiry(entry,scope,ownChains,attempts){
 const v=entry?.view,tr=entry?.trace,at=entry?.at,t=entry?.t,body=entry?.body,no=reason=>({reason});
 if(!v||!scope||v.actor!==scope.actor||v.epoch!==scope.epoch||v.scene!==scope.scene||!Number.isFinite(at)||!Number.isSafeInteger(t)||!bodyAllows(body,entry.lifecycle)||entry.actualMatch===false||entry.need!=='understanding'||!tr||tr.selected!==0||tr.sequence===0||tr.freeHand===0)return no('priority-or-scope');
 const needs=relevantNeeds(body);if(!needs.length)return no('no-current-need');
 const base=tr.choices?.[0],act=base?.action;if(!motors.has(act?.type)||!Number.isFinite(base.score)||v.inventory.includes(act.targetId))return no('incumbent-not-physical');
 const xs=v.objects.filter(o=>o.id===act.targetId),o=xs[0],k=cue(o);if(xs.length!==1||o.scene!==v.scene||o.motion!=='still'||o.count<=0||!k||distance(o.position,v.position)>80)return no('incumbent-not-visible-stationary');
 const priorPhysical=(entry.records??[]).filter(r=>r.actor===scope.actor&&r.session===scope.session&&r.epoch===scope.epoch&&r.scene===scope.scene&&r.at<at);
 if(priorPhysical.some(r=>r.cue===k&&r.motor===act.type&&['material-detached','custody-acquired'].includes(r.effect)))return no('preserve-own-incumbent-success');
 const own=ownChains.filter(r=>r.actor===scope.actor&&r.session===scope.session&&r.epoch===scope.epoch&&r.scene===scope.scene&&r.recognizedAt<at&&r.sourceCue===k);
 if(own.some(r=>r.sourceTarget===o.id))return no('already-known-source');
 if(own.some(r=>r.effect==='discomfort'||r.pain!=='none'))return no('own-adverse');
 const current=own.filter(r=>needs.some(n=>r[n]==='easing')&&r.secondMotor==='sample'&&acquire.has(r.firstMotor));
 if(new Set(current.map(r=>r.sourceTarget)).size!==1)return no('no-single-source-support');
 if(current.some(r=>r.firstMotor===act.type))return no('incumbent-already-supported');
 for(let i=1;i<tr.choices.length;i++){
  const c=tr.choices[i],b=c.action,gap=base.score-c.score;if(i===tr.sequence||i===tr.freeHand||b?.targetId!==o.id||b.type===act.type||!acquire.has(b.type)||!(gap>0&&gap<1.5))continue;
  const ev=current.filter(r=>r.firstMotor===b.type);if(new Set(ev.map(r=>r.ingestionId)).size<2)continue;
  if(attempts.some(d=>d.actor===scope.actor&&d.epoch===scope.epoch&&d.t<t&&d.action?.targetId===o.id&&d.action.type===b.type))continue;
  if(priorPhysical.some(r=>r.target===o.id&&r.motor===b.type&&['material-detached','custody-acquired'].includes(r.effect)))continue;
  return {reason:'eligible',index:i,gap,choice:structuredClone(c),base:structuredClone(base),needs,cue:k,prior:structuredClone(ev),uncertain:true};
 }
 return no('no-supported-near-tie');
}
