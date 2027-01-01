// Trusted host adapter. Only own capture tokens, actual selected menus,
// sensor-visible objects, prior attested own outcomes and body sensations.
import {cue,bodyAllows,distance} from './peer-cue.mjs';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {formPreparedInquiryGoal,queryPreparedInquiryGoal,PREPARED_INQUIRY_RULES} from './prepared-inquiry-goal.mjs';
import {attest} from './native-prediction-port.mjs';
const key=JSON.stringify,same=(a,b)=>key(a)===key(b);
const scoped=(s,r)=>r&&r.actor===s.actor&&r.session===s.session&&r.epoch===s.epoch&&r.scene===s.scene;
export function inquiryObservation(scope,m,body,lifecycle,target,need='hunger'){
 const v=m.view,obj=v.objects.filter(o=>o.id===target&&o.scene===scope.scene),o=obj[0],ba=v.objects.filter(x=>x.id===m.trace.choices[0]?.action?.targetId&&x.scene===scope.scene);
 return {...scope,t:m.t,at:m.at,target,cue:obj.length===1?cue(o):null,present:obj.length===1&&o.motion==='still'&&o.count>0&&distance(v.position,o.position)<=DISCOVERY_RULES.reach&&!v.inventory.includes(target),inventory:[...v.inventory],need,needActive:scope.actor===v.actor&&scope.epoch===v.epoch&&scope.scene===v.scene&&bodyAllows(body,lifecycle)&&body[need]==='hungry'&&body.thirst==='quenched'&&body.pain==='none',baseCue:ba.length===1?cue(ba[0]):null};
}
export function attestPreparedRelease(scope,offer,m,menus,decisions,rows){
 if(!scoped(scope,offer.scope)||offer.actual?.type!=='release'||!same(offer.actual,offer.offer.choice.action))return null;
 const actor=scope.actor,start=menus.find(x=>x.t===offer.t&&x.view.actor===actor&&x.view.epoch===scope.epoch&&x.view.scene===scope.scene);
 if(!start||!start.actualMatch||start.need!=='understanding'||!same(start.actual,offer.actual)||start.trace.selected!==offer.offer.index)return null;
 const own=rows.filter(x=>x.actorId===actor&&x.row.token?.actor===actor&&x.row.token.session===scope.session&&x.row.token.epoch===scope.epoch&&x.t<m.t);
 const req=own.find(x=>x.t===offer.t&&x.row.kind==='request'),rs=req?own.filter(x=>same(x.row.token,req.row.token)):[],dis=rs.find(x=>x.row.kind==='dispatch-return'),end=rs.find(x=>x.row.kind==='completion');
 if(!req||!dis||!end||rs.length!==3||dis.t!==req.t||dis.row.admitted!==true||dis.row.threw||!same(dis.row.normalizedRequest,offer.actual)||
 !same(end.row.request,offer.actual)||end.row.result?.ok!==true||end.row.result.code!=='object_released'||
 !(end.row.result.durationSeconds>0&&end.row.result.durationSeconds<=DISCOVERY_RULES.durations.release+1e-8&&end.row.result.durationSeconds+1e-8>=DISCOVERY_RULES.durations.release*DISCOVERY_RULES.minimumCostMultiplier)||
 req.row.start.scene!==scope.scene||end.row.end.scene!==scope.scene||req.row.start.at!==start.at||!same(req.row.start.position,start.view.position)||
 !(req.t<end.t&&end.t<m.t&&end.row.end.at<m.at&&end.row.end.at-req.row.start.at+1e-8>=end.row.result.durationSeconds)||
 decisions.some(x=>x.actor===actor&&x.epoch===scope.epoch&&x.t>req.t&&x.t<m.t)||own.some(x=>x.row.kind==='request'&&x.t>req.t&&x.t<m.t))return null;
 return {...scope,verified:true,motor:offer.actual.type,released:offer.actual.targetId,event:end.row.eventId,completedTick:end.t,startedAt:req.row.start.at,completedAt:end.row.end.at,paid:end.row.result.durationSeconds,before:[...start.view.inventory],token:structuredClone(req.row.token)};
}
export function nativeFormPreparedGoal(scope,offer,m,body,lifecycle,menus,decisions,rows){
 const proof=attestPreparedRelease(scope,offer,m,menus,decisions,rows);if(!proof)return {reason:'no-exact-own-preparation'};
 const o=inquiryObservation(scope,m,body,lifecycle,offer.offer.target.id);
 const goal=formPreparedInquiryGoal(scope,offer,proof,o);return goal?{reason:'formed',goal,proof,observation:o}:{reason:'formation-state-or-prior'};
}
export function ownInquiryHistory(scope,goal,m,decisions,contacts){
 const history=decisions.filter(x=>x.actor===scope.actor&&x.epoch===scope.epoch&&x.t>=goal.formedTick&&x.t<m.t),attempts=[];
 // This first mechanism handles uninterrupted, distinct paid attempts only.
 // An intervening unrelated decision or unobservable consequence retires it;
 // the general dormant-intention problem remains separate.
 for(const x of history){
  if(x.action?.targetId!==goal.target||!goal.motors.includes(x.action.type))return {reason:'intervening-other-decision',attempts};
  const cs=contacts.filter(c=>c.actorId===scope.actor&&c.t===x.t&&c.endTick<m.t&&c.request?.targetId===goal.target&&c.request?.type===x.action.type&&c.completion?.token.session===scope.session&&c.completion.token.epoch===scope.epoch),r=cs.length===1?attest(scope.actor,cs[0]):null;
  if(!scoped(scope,r)||r.at>=m.at)return {reason:'unverified-own-attempt',attempts};
  attempts.push({...scope,t:x.t,at:r.at,target:r.target,motor:r.motor,event:r.event,effect:r.effect});
 }
 return {reason:'attested',attempts};
}
export function nativeQueryPreparedGoal(scope,goal,m,body,lifecycle,model,decisions,contacts){
 const o=inquiryObservation(scope,m,body,lifecycle,goal.target,goal.need),prior=ownInquiryHistory(scope,goal,m,decisions,contacts);
 if(prior.reason!=='attested')return {...prior,authority:false,observation:o};
 const physical=model.inspect();
 return {...queryPreparedInquiryGoal(scope,goal,o,m.trace,prior.attempts,physical,model),attempts:prior.attempts,observation:o,priorOutcomes:physical};
}
