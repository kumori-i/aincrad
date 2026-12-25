import {attestedChange} from './outcome-rule.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const finite=Number.isFinite, objId=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x);
const exactRequest=(a,b)=>a?.type===b?.type&&a?.targetId===b?.targetId&&typeof a?.type==='string'&&objId(a?.targetId);
const sameLocation=(a,b)=>a?.scene===b?.scene&&finite(a?.position?.x)&&finite(a?.position?.y)&&a.position.x===b?.position?.x&&a.position.y===b?.position?.y;
const resultProjection=r=>({ok:r?.ok,code:r?.code,durationSeconds:r?.durationSeconds,materialId:r?.materialId,resultObjectId:r?.resultObjectId});
export function validateNativeEvidence(actor,c){
 const {begin,dispatch,completion,start,end,liveExperiment:e,liveEvent:event,request:req}=c??{};
 const token=completion?.token,r=completion?.result,ev=event?.details?.result,finish=completion?.end,initial=begin?.start;
 const reject=reason=>({ok:false,reason});
 if(c.actorId!==actor||token?.actor!==actor||start?.actor!==actor||end?.actor!==actor||
   typeof token?.session!=='string'||!Number.isSafeInteger(token?.epoch)||!Number.isSafeInteger(token?.sequence)||token.sequence<1||!same(token,begin?.token)||!same(token,dispatch?.token)||
   start.epoch!==token.epoch||end.epoch!==token.epoch||initial?.epoch!==token.epoch||finish?.epoch!==token.epoch)return reject('actor-or-token');
 if(begin?.kind!=='request'||dispatch?.kind!=='dispatch-return'||dispatch.admitted!==true||dispatch.threw!==false||completion?.kind!=='completion'||completion.link!=='exact-active-or-synchronous-request'||
    !exactRequest(req,dispatch.normalizedRequest)||!exactRequest(req,completion.request)||
    !Number.isSafeInteger(begin.recordSequence)||!(begin.recordSequence<dispatch.recordSequence&&dispatch.recordSequence<completion.recordSequence))return reject('admission-or-request');
 if(r?.ok!==true)return reject('no-successful-native-action');
 if(!finite(r.durationSeconds)||r.durationSeconds<=0||!finite(initial?.at)||!finite(finish?.at)||!finite(start.elapsed)||!finite(end.elapsed)||
   initial.at!==start.elapsed||finish.at!==end.elapsed||!sameLocation(initial,start)||!sameLocation(finish,end)||initial.scene!==finish.scene||!(finish.at>initial.at))return reject('clock-or-observation-site');
 if(!e||!event||!Number.isSafeInteger(completion.eventId)||completion.eventId<=0||e.actionId!==completion.eventId||event.id!==completion.eventId||event.type!=='action'||
    e.at!==finish.at||event.at!==finish.at||e.primitive!==req.type||e.targetId!==req.targetId||
    !exactRequest(req,event.details?.action)||!same(resultProjection(r),resultProjection(ev))||!same(resultProjection(r),resultProjection(e)))return reject('native-experiment-event');
 // Payment is asserted independently by the actual completed action and
 // authoritative action event's recorded handling work, not inferred from
 // the animation or observation clock.
 if(ev?.handling?.source!=='experienced'||ev.handling.activeActionSeconds!==r.durationSeconds)return reject('paid-work-proof');
 const wallSeconds=finish.at-initial.at,paidSeconds=r.durationSeconds;
 if(paidSeconds>wallSeconds+1e-8)return reject('impossible-clock-order');
 const id=r.materialId??r.resultObjectId;
 if(!objId(id)||id===req.targetId||r.materialId&&r.resultObjectId)return reject('no-distinct-output');
 const evidence=attestedChange({id:actor,discovery:{experiments:[e]}},c);
 if(!evidence)return reject('no-witnessed-count-and-successor');
 return {ok:true,actor,token:structuredClone(token),eventId:completion.eventId,request:structuredClone(req),successor:id,
   clock:{startedAt:initial.at,endedAt:finish.at,wallSeconds,paidSeconds,exactClockEquality:wallSeconds===paidSeconds},
   evidence:{sourceBefore:structuredClone(evidence.before),sourceAfter:structuredClone(evidence.after),successor:structuredClone(c.end.objects.find(x=>x.id===id))}};
}
export function newNativeEvidenceLedger(actor){
 let session=null,epoch=null,lastSequence=0,lastEventId=0;
 return Object.freeze({receive(c){
  const r=validateNativeEvidence(actor,c);if(!r.ok)return r;
  if(session!==null&&(r.token.session!==session||r.token.epoch!==epoch))return {ok:false,reason:'different-capture-scope'};
  if(r.token.sequence<=lastSequence||r.eventId<=lastEventId)return {ok:false,reason:'duplicate-or-stale'};
  session=r.token.session;epoch=r.token.epoch;lastSequence=r.token.sequence;lastEventId=r.eventId;return r;
 }});
}
