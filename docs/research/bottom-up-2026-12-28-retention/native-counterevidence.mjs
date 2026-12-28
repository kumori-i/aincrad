import {validateNativeEvidence} from './native-evidence.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const finite=Number.isFinite, objId=x=>typeof x==='string'&&/^object:[1-9][0-9]{0,8}$/.test(x);
const exactRequest=(a,b)=>a?.type===b?.type&&a?.targetId===b?.targetId&&typeof a?.type==='string'&&objId(a?.targetId);
const sameLocation=(a,b)=>a?.scene===b?.scene&&finite(a?.position?.x)&&finite(a?.position?.y)&&a.position.x===b?.position?.x&&a.position.y===b?.position?.y;
const resultProjection=r=>({ok:r?.ok,code:r?.code,durationSeconds:r?.durationSeconds,materialId:r?.materialId,resultObjectId:r?.resultObjectId});
function validatePaidReceipt(actor,c){
 const {begin,dispatch,completion,start,end,liveExperiment:e,liveEvent:event,request:req}=c??{};
 const token=completion?.token,r=completion?.result,ev=event?.details?.result,finish=completion?.end,initial=begin?.start;
 const reject=reason=>({ok:false,reason});
 if(c?.actorId!==actor||token?.actor!==actor||start?.actor!==actor||end?.actor!==actor||
   typeof token?.session!=='string'||!Number.isSafeInteger(token?.epoch)||!Number.isSafeInteger(token?.sequence)||token.sequence<1||!same(token,begin?.token)||!same(token,dispatch?.token)||
   start.epoch!==token.epoch||end.epoch!==token.epoch||initial?.epoch!==token.epoch||finish?.epoch!==token.epoch)return reject('actor-or-token');
 if(begin?.kind!=='request'||dispatch?.kind!=='dispatch-return'||dispatch.admitted!==true||dispatch.threw!==false||completion?.kind!=='completion'||completion.link!=='exact-active-or-synchronous-request'||
    !exactRequest(req,dispatch.normalizedRequest)||!exactRequest(req,completion.request)||
    !Number.isSafeInteger(begin.recordSequence)||!(begin.recordSequence<dispatch.recordSequence&&dispatch.recordSequence<completion.recordSequence))return reject('admission-or-request');
 if(typeof r?.ok!=='boolean')return reject('no-native-result');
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
 return {ok:true,token,req,r,clock:{startedAt:initial.at,endedAt:finish.at,wallSeconds,paidSeconds,exactClockEquality:wallSeconds===paidSeconds}};
}
const cue=o=>{const a=o?.appearance;return a&&['shape','color','texture'].every(k=>typeof a[k]==='string')?JSON.stringify([a.shape,a.color,a.texture]):null;};
// Adapter-specific proof of physically executed contact, not a learner reward.
// Every other failed status (out of reach, full hands, missing object, etc.)
// remains unknown even when an attempted action consumed time.
const failedPhysical={pull:new Set(['nothing_detached','object_resists_pull']),grasp:new Set(['object_still_attached','object_resists_grasp','object_too_heavy'])};
const completedContact={inspect_object:new Set(['OBJECT_OBSERVED','object_observed']),strike:new Set(['object_struck','object_recoiled'])};
export function classifyNativeOutcome(actor,c){
 if(!c)return {ok:false,reason:'no-contact'};
 if(!Array.isArray(c.start?.objects)||!Array.isArray(c.end?.objects))return {ok:false,reason:'missing-observations'};
 const positive=validateNativeEvidence(actor,c);
 if(positive.ok)return {...positive,kind:'change'};
 const paid=validatePaidReceipt(actor,c);if(!paid.ok)return paid;
 const {r,req,token,clock}=paid;
 if(!(r.ok?completedContact[req.type]?.has(r.code):failedPhysical[req.type]?.has(r.code)))return {ok:false,reason:'no-proven-completed-contact'};
 const duration=DISCOVERY_RULES.durations[req.type];
 if(!finite(duration)||clock.paidSeconds+1e-8<duration*DISCOVERY_RULES.minimumCostMultiplier||clock.paidSeconds>duration+1e-8)return {ok:false,reason:'incomplete-native-motor-work'};
 // This is a narrowly observed non-detachment, not a claim nothing else changed:
 // no successor returned, unchanged visible count/cue and source position,
 // no new visible body, and no inventory change. A receipt cannot prove invisible outcomes.
 if([r,c.liveExperiment,c.liveEvent.details.result].some(x=>x.materialId!==undefined||x.resultObjectId!==undefined||x.ingestionId!==undefined))return {ok:false,reason:'returned-output-or-ingestion'};
 if(!Array.isArray(c.start.objects)||!Array.isArray(c.end.objects)||!Array.isArray(c.start.inventory)||!Array.isArray(c.end.inventory))return {ok:false,reason:'missing-observations'};
 const before=c.start.objects.find(o=>o.id===req.targetId),after=c.end.objects.find(o=>o.id===req.targetId);
 if(!before||!after||before.scene!==c.start.scene||after.scene!==c.end.scene)return {ok:false,reason:'unobserved-source'};
 if(!Number.isFinite(before.count)||before.count<=0||before.count!==after.count||!cue(before)||cue(before)!==cue(after)||!sameLocation(before,after))return {ok:false,reason:'changed-or-unusable-source'};
 if(c.end.objects.some(o=>!c.start.objects.some(p=>p.id===o.id))||!same(c.start.inventory,c.end.inventory))return {ok:false,reason:'ambiguous-observed-change'};
 return {ok:true,kind:'unchanged',actor,token:structuredClone(token),eventId:c.completion.eventId,request:structuredClone(req),clock,
 evidence:{sourceBefore:structuredClone(before),sourceAfter:structuredClone(after)},contactCode:r.code,contactOk:r.ok};
}
export function createOutcomeMemory(actor,session,epoch,limit=64){
 if(typeof actor!=='string'||typeof session!=='string'||!Number.isSafeInteger(epoch)||!Number.isInteger(limit)||limit<1)throw Error('invalid scope');
 const records=[];let sequence=0,event=0,lastAt=-Infinity,closed=false;
 function receive(c){
  const t=c?.completion?.token;
  if(closed||t?.actor!==actor||t.session!==session||t.epoch!==epoch)return {ok:false,reason:'wrong-scope'};
  const x=classifyNativeOutcome(actor,c);if(!x.ok)return x;
  if(t.sequence<=sequence||x.eventId<=event||x.clock.startedAt<lastAt)return {ok:false,reason:'duplicate-or-stale'};
  sequence=t.sequence;event=x.eventId;lastAt=x.clock.endedAt;
  const before=x.evidence.sourceBefore,after=x.evidence.sourceAfter,k=cue(before);
  if(!k||k!==cue(after))return {ok:false,reason:'unusable-cue'};
  const previous=records.filter(r=>r.cue===k&&r.verb===x.request.type).at(-1);
  const record={actor,session,epoch,sequence,event,at:x.clock.endedAt,cue:k,verb:x.request.type,target:x.request.targetId,kind:x.kind,paidSeconds:x.clock.paidSeconds,wallSeconds:x.clock.wallSeconds};
  if(x.kind==='change')record.successor=x.successor;
  // The immediate previous supported expectation alone can be contradicted.
  // A neutral observation with no prior positive association is not surprise.
  const contradiction=x.kind==='unchanged'&&previous?.kind==='change'?{priorEvent:previous.event,priorTarget:previous.target}:null;
  records.push(record);if(records.length>limit)records.shift();
  return {ok:true,record:structuredClone(record),contradiction};
 }
 return Object.freeze({receive,inspect:()=>structuredClone(records),close(){closed=true;records.length=0;}});
}
