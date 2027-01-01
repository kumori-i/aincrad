// A purpose-level stall is not an instruction to abandon a known source.
// A bounded alternative requires a genuinely visible source, own prior
// evidence or an untried opportunity, and a cheaper existing native route.
// The host attests the route/availability and retains all care/admission
// authority. No object type, nutrient data, hidden terrain or task rewards.
import {bodyAllows,cue,distance} from './peer-cue.mjs';
import {appraiseBodyPaths,relevantNeeds} from './body-relevance.mjs';
const keys=['actor','session','epoch','scene'],scope=(x,y)=>x&&y&&keys.every(k=>x[k]===y[k]),pt=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y),samePt=(x,y)=>pt(x)&&pt(y)&&x.x===y.x&&x.y===y.y,finite=x=>Number.isFinite(x)&&x>=0,eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const MOTOR=['inspect_object','pull','grasp','strike'];
const no=reason=>({reason,authority:false});
function current(view,position,object,{reach,vision},near){
 if(!view||!pt(position)||!object||typeof object.id!=='string')return null;
 const xs=view.objects.filter(x=>x.id===object.id);
 if(xs.length!==1)return null;
 const o=xs[0];if(!pt(o.position))return null;const d=distance(o.position,position);
 if(o.scene!==view.scene||o.motion!=='still'||!(o.count>0)||!cue(o)||!samePt(o.position,object.position)||cue(o)!==cue(object)||view.inventory.includes(o.id)||!Number.isFinite(d)||d>vision||(near?d>reach:d<=reach))return null;
 return o;
}
function motorWitness(q,source,candidates,own,expect,body){
 // Body memory is actor-local. Exact past harm excludes an inquiry rather
 // than inferring a species-wide label or treating ignorance as danger.
 const prior=own.filter(r=>scope(q,r)&&r.recognizedAt<q.at);
 if(prior.some(r=>r.sourceTarget===source.id&&(r.effect==='discomfort'||r.pain!=='none')))return {available:[],supported:[]};
 const eligible=[],supported=[];
 for(const c of candidates){
  const motor=c.action?.type;
  if(!MOTOR.includes(motor)||c.action.targetId!==source.id||!Number.isSafeInteger(c.trial?.attempts)||c.trial.attempts<0)continue;
  const assessment=appraiseBodyPaths(expect({...q,sourceTarget:source.id,sourceCue:cue(source),firstMotor:motor}),body);
  if(assessment.adverse)continue;
  if(c.trial.attempts===0)eligible.push(motor);
  if(assessment.eligible)supported.push(motor);
 }
 return {available:[...new Set(eligible)],supported:[...new Set(supported)]};
}
const queryGood=(q,v,body,lifecycle)=>q&&v&&scope(q,v)&&finite(q.at)&&q.at===v.elapsed&&samePt(q.position,v.position)&&Array.isArray(v.objects)&&Array.isArray(v.inventory)&&bodyAllows(body,lifecycle)&&relevantNeeds(body).length>0;
const boundsGood=(reach,vision)=>Number.isFinite(reach)&&reach>0&&Number.isFinite(vision)&&vision>reach;
export function choosePurposeInquiry({query:q,signal,purpose,body,lifecycle,view:v,local,remote,own,expect,baseLength,reach=80,vision=400}={}){
 if(!boundsGood(reach,vision)||!queryGood(q,v,body,lifecycle)||!purpose||purpose.kind!=='learned-procedure'||typeof purpose.sourceId!=='string'||signal?.reason!=='reconsider-purpose'||signal.authority!==false||signal.requiresGenuineAlternative!==true||!Array.isArray(signal.evidence)||signal.evidence.length<3||!signal.evidence.every(r=>finite(r.endedAt)&&r.endedAt<q.at&&finite(r.paid)&&r.paid>0)||!Array.isArray(local)||!Array.isArray(remote)||!Array.isArray(own)||typeof expect!=='function'||!finite(baseLength)||baseLength<=0)return no('scope-body-or-purpose');
 const nearest={reach,vision};
 // No remote detour if the same test can already be tried locally.
 for(const o of v.objects){
  if(o.id===purpose.sourceId||!current(v,v.position,o,nearest,true))continue;
  const proof=motorWitness(q,o,local,own,expect,body);
  if(proof.available.length||proof.supported.length)return no('local-opportunity-precedes-route');
 }
 const candidates=[];
 for(let i=0;i<remote.length;i++){
  const item=remote[i],o=current(v,v.position,item.object,nearest,false);
  if(!o||o.id===purpose.sourceId||item.action?.type!=='move'||!pt(item.action.target)||distance(item.action.target,o.position)>reach||!finite(item.length)||item.length<=0||item.length>=baseLength||!Array.isArray(item.path)||!item.path.length||!item.path.every(pt)||!samePt(item.path.at(-1),item.action.target)||!Array.isArray(item.motors))continue;
  const proof=motorWitness(q,o,item.motors,own,expect,body);
  if(!proof.supported.length&&!proof.available.length)continue;
  candidates.push({index:i,source:{id:o.id,position:{...o.position},appearance:cue(o)},action:structuredClone(item.action),path:structuredClone(item.path),length:item.length,mode:proof.supported.length?'supported':'unknown',motors:proof.supported.length?proof.supported:proof.available});
 }
 candidates.sort((a,b)=>Number(b.mode==='supported')-Number(a.mode==='supported')||a.length-b.length||a.source.id.localeCompare(b.source.id));
 return candidates.length?{reason:'eligible',authority:false,kind:'approach',...candidates[0]}:no('no-cheaper-current-route-opportunity');
}
export function continuePurposeInquiry({query:q,purpose,body,lifecycle,view:v,local,own,expect,goal,reach=80,vision=400,maxSeconds=20}={}){
 if(!boundsGood(reach,vision)||!queryGood(q,v,body,lifecycle)||!goal||!scope(q,goal)||!goal.source||typeof goal.source.id!=='string'||!pt(goal.source.position)||!['supported','unknown'].includes(goal.mode)||!Number.isFinite(maxSeconds)||maxSeconds<=0||!goal.arrival||!scope(q,goal.arrival)||goal.purpose!==q.purpose||goal.sourceId!==purpose?.sourceId||!finite(goal.formedAt)||!finite(goal.arrival.endedAt)||!(goal.formedAt<goal.arrival.endedAt&&goal.arrival.endedAt<q.at&&q.at-goal.arrival.endedAt<=maxSeconds)||goal.arrival.success!==true||!finite(goal.arrival.paid)||goal.arrival.paid<=0||!pt(goal.arrival.position)||distance(goal.arrival.position,goal.source.position)>reach||goal.contactUsed||!Array.isArray(local)||!Array.isArray(own)||typeof expect!=='function')return no('scope-body-or-arrival');
 const obs=v.objects.find(x=>x.id===goal.source.id);
 if(!obs||!current(v,v.position,obs,{reach,vision},true)||cue(obs)!==goal.source.appearance||!samePt(obs.position,goal.source.position))return no('source-not-currently-local');
 const proof=motorWitness(q,obs,local,own,expect,body),motors=goal.mode==='supported'?proof.supported:proof.available;
 return motors.length?{reason:'eligible',authority:false,kind:'contact',source:{id:obs.id,position:obs.position,appearance:cue(obs)},motors}:no('no-available-local-operation');
}
