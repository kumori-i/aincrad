// A temporarily unsupported intention does not disappear just because the
// current menu has no suitable near-tie. Preserve bounded purpose across
// exact nonphysical refusals (not observed physical failure). The host
// must still preserve care, actual visibility and own body state.
import {inquiryObservation} from './native-prepared-inquiry-port.mjs';
import {queryPreparedInquiryGoal,PREPARED_INQUIRY_RULES} from './prepared-inquiry-goal.mjs';
import {attest} from './native-prediction-port.mjs';
const key=JSON.stringify,same=(a,b)=>key(a)===key(b),scoped=(s,r)=>r&&r.actor===s.actor&&r.session===s.session&&r.epoch===s.epoch&&r.scene===s.scene;
export function attestOwnNoWorkRefusal(scope,d,rows){
 if(d?.actor!==scope.actor||d.epoch!==scope.epoch||!Number.isSafeInteger(d.t)||!Number.isFinite(d.at)||typeof d.action?.targetId!=='string')return null;
 const rs=rows.filter(x=>x.actorId===scope.actor&&x.t===d.t&&x.row.token.actor===scope.actor&&x.row.token.session===scope.session&&x.row.token.epoch===scope.epoch);
 const req=rs.find(x=>x.row.kind==='request'),dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
 if(rs.length!==3||!req||!dis||!end||!same(req.row.token,dis.row.token)||!same(req.row.token,end.row.token)||req.row.start.scene!==scope.scene||end.row.end.scene!==scope.scene||
 req.row.start.at!==d.at||end.row.end.at!==d.at||dis.row.admitted!==false||dis.row.synchronousCompletion!==true||dis.row.threw||dis.row.normalizedRequest!==null||
 !same(end.row.request,d.action)||end.row.result?.ok!==false||dis.row.result?.ok!==false||dis.row.result.eventId!==end.row.eventId||
 !Number.isSafeInteger(end.row.eventId)||end.row.eventId<=0||
 (end.row.result.durationSeconds!==undefined&&end.row.result.durationSeconds!==0))return null;
 return {...scope,t:d.t,at:d.at,target:d.action.targetId,motor:d.action.type,event:end.row.eventId,code:end.row.result.code,token:structuredClone(req.row.token),provenance:'own-no-work-refusal',physicalOutcome:null};
}
export function dormantInquiryHistory(scope,goal,m,decisions,contacts,rows){
 const history=decisions.filter(x=>x.actor===scope.actor&&x.epoch===scope.epoch&&x.t>=goal.formedTick&&x.t<m.t),attempts=[],refusals=[];
 for(const x of history){
  if(x.action?.targetId!==goal.target||!goal.motors.includes(x.action.type))return {reason:'intervening-other-decision',attempts,refusals};
  const cs=contacts.filter(c=>c.actorId===scope.actor&&c.t===x.t&&c.endTick<m.t&&c.request?.targetId===goal.target&&c.request?.type===x.action.type&&c.completion?.token.session===scope.session&&c.completion.token.epoch===scope.epoch),r=cs.length===1?attest(scope.actor,cs[0]):null;
  if(scoped(scope,r)&&r.at<m.at){attempts.push({...scope,t:x.t,at:r.at,target:r.target,motor:r.motor,event:r.event,effect:r.effect});continue;}
  const refusal=attestOwnNoWorkRefusal(scope,x,rows);
  if(!refusal)return {reason:'unverified-own-attempt',attempts,refusals};
  if(refusals.some(r=>r.motor===refusal.motor)||refusals.length>=PREPARED_INQUIRY_RULES.maxAttempts)return {reason:'repeated-no-work-refusal',attempts,refusals};
  refusals.push(refusal);
 }
 return {reason:'attested',attempts,refusals};
}
export function nativeDormantInquiry(scope,goal,m,body,lifecycle,model,decisions,contacts,rows){
 const o=inquiryObservation(scope,m,body,lifecycle,goal.target,goal.need);if(!scoped(scope,goal)||!Number.isFinite(m.at)||m.at-goal.preparedAt>PREPARED_INQUIRY_RULES.maxSeconds)return {reason:'scope-or-expired',authority:false,observation:o};
 const prior=dormantInquiryHistory(scope,goal,m,decisions,contacts,rows);
 if(prior.reason!=='attested')return {...prior,authority:false,observation:o};
 const physical=model.inspect();
 if(prior.attempts.some(r=>['material-detached','custody-acquired'].includes(r.effect)))return {reason:'physical-purpose-achieved',authority:false,attempts:prior.attempts,refusals:prior.refusals,observation:o,priorOutcomes:physical};
 const q=queryPreparedInquiryGoal(scope,goal,o,m.trace,prior.attempts,physical,model);
 if(['eligible','native-already-supported'].includes(q.reason)&&prior.refusals.some(r=>r.motor===q.choice.action.type))return {reason:'known-no-work-refusal',authority:false,attempts:prior.attempts,refusals:prior.refusals,observation:o,priorOutcomes:physical};
 return {...q,attempts:prior.attempts,refusals:prior.refusals,observation:o,priorOutcomes:physical};
}
export const suspendableInquiryReason=reason=>['no-supported-near-tie','ambiguous-equal-inquiry','known-no-work-refusal','preserve-known-incumbent'].includes(reason);
