import {bodyAllows,distance} from './peer-cue.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),motors=new Set(['grasp','pull','strike']),str=x=>typeof x==='string'&&x.length>0,err=reason=>({reason});
function validFrame(f,actor,epoch,scene){return f?.awake&&f.actor===actor&&f.epoch===epoch&&f.scene===scene&&str(f.peer?.id)&&f.peer.id!==actor&&Array.isArray(f.grips);}
const held=(f,id)=>f.grips.filter(g=>g.visibility==='occupied'&&g.body?.id===id).length===1;
export function attestAccess(c,f){
 const b=c?.begin,d=c?.dispatch,e=c?.completion,t=b?.token,r=c?.request;
 if(!b||!d||!e||!t||!r||!motors.has(r.type)||!str(r.targetId)||c.actorId!==t.actor||!same(t,d.token)||!same(t,e.token)||b.kind!=='request'||d.kind!=='dispatch-return'||e.kind!=='completion'||!d.admitted||d.threw||!same(r,d.normalizedRequest)||!same(r,e.request)||!(b.recordSequence<d.recordSequence&&d.recordSequence<e.recordSequence)||e.link!=='exact-active-or-synchronous-request'||e.result?.code!=='HELD_BY_ANOTHER'||!Number.isFinite(e.result.durationSeconds)||!(e.result.durationSeconds>0)||b.start.epoch!==t.epoch||e.end.epoch!==t.epoch||b.start.scene!==e.end.scene||!(e.end.at>b.start.at)||e.result.durationSeconds>e.end.at-b.start.at+1e-8||!Number.isSafeInteger(e.eventId)||c.liveEvent?.details?.result?.handling?.source!=='experienced'||c.liveEvent.details.result.handling.activeActionSeconds!==e.result.durationSeconds||c.liveExperiment?.actionId!==e.eventId)return null;
 if(!validFrame(f,t.actor,t.epoch,e.end.scene)||!Number.isSafeInteger(c.endTick)||!Number.isSafeInteger(f.t)||f.t<c.endTick||f.t-c.endTick>15||!held(f,r.targetId))return null;
 return {actor:t.actor,session:t.session,epoch:t.epoch,scene:e.end.scene,event:e.eventId,observedAt:f.t,at:f.at,target:r.targetId,motor:r.type,peer:f.peer.id,paid:e.result.durationSeconds};
}
export function accessOpportunity(entry,body,lifecycle,scope,prior,frame,intentions=[]){
 const v=entry?.view,tr=entry?.trace;
 if(!v||!tr||!scope||scope.actor!==v.actor||scope.epoch!==v.epoch||!entry.actualMatch||entry.need!=='understanding'||tr.selected!==0||tr.sequence===0||tr.freeHand===0||!bodyAllows(body,lifecycle))return err('priority-or-scope');
 if(intentions.some(i=>i.actor===v.actor&&i.t<entry.t&&entry.t-i.t<=3600))return err('recent-body-intention');
 const base=tr.choices?.[0],a=base?.action;if(!motors.has(a?.type)||!str(a.targetId)||!Number.isFinite(base.score))return err('not-contact');
 if(!validFrame(frame,v.actor,v.epoch,v.scene)||frame.t>=entry.t||entry.t-frame.t>15||!held(frame,a.targetId))return err('not-currently-visible-held');
 const evidence=prior.filter(r=>r.actor===v.actor&&r.session===scope.session&&r.epoch===scope.epoch&&r.scene===v.scene&&r.observedAt<entry.t&&r.at<entry.at&&r.target!==a.targetId&&r.paid>0);
 if(!evidence.length)return err('no-own-distinct-access-experience');
 const candidates=[];
 for(let index=1;index<tr.choices.length;index++){
  const x=tr.choices[index],m=x.action,gap=base.score-x.score;
  if(index===tr.sequence||index===tr.freeHand||m?.type!==a.type||!str(m.targetId)||m.targetId===a.targetId||!(gap>0&&gap<1.5)||held(frame,m.targetId)||v.inventory.includes(m.targetId))continue;
  const os=v.objects.filter(o=>o.id===m.targetId&&o.scene===v.scene&&o.motion==='still'&&o.count>0&&distance(v.position,o.position)<=80);
  if(os.length!==1)continue;
  candidates.push({index,gap,choice:structuredClone(x),target:structuredClone(os[0])});
 }
 if(!candidates.length)return err('no-existing-near-tie-available-same-motor');
 candidates.sort((a,b)=>a.gap-b.gap||a.index-b.index);return {reason:'eligible',...candidates[0],base:structuredClone(base),grip:structuredClone(frame.grips.find(g=>g.visibility==='occupied'&&g.body?.id===a.targetId)),seenAt:frame.t,peer:frame.peer.id,evidence:structuredClone(evidence.at(-1))};
}
