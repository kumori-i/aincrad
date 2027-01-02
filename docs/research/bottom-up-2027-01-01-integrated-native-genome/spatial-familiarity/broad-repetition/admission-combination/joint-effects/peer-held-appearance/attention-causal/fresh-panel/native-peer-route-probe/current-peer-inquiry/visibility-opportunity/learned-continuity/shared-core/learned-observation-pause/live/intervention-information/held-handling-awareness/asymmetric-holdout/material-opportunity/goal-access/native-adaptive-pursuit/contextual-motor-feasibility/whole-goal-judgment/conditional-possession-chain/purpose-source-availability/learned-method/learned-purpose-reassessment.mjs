// A learned purpose need not be abandoned when the current means fails.
// Compare the same individual's earlier, actually received body effects and
// current host-projected alternatives. No task reward or action authority.
export const PURPOSE_REASSESSMENT_RULES=Object.freeze({maximumMethods:25,minimumFailedAttempts:3,minimumRepeatedBase:2,maximumKnownApproachRatio:1});
const R=PURPOSE_REASSESSMENT_RULES,K=['actor','session','epoch','scene'],same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),scoped=(s,x)=>x&&K.every(k=>s[k]===x[k]),str=x=>typeof x==='string'&&x.length>0,pt=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y),finite=Number.isFinite,no=(reason,extra={})=>({reason,authority:false,index:0,...extra});
export function purposeNeeds(body){if(!body||!['settled','uncomfortable'].includes(body.overall)||body.energy==='depleted'||['winded','exhausted'].includes(body.stamina)||['weary','exhausted'].includes(body.fatigue)||['sleepy','struggling to stay awake','groggy'].includes(body.sleepiness)||body.sleep!=='awake'||['hurting','severe'].includes(body.pain)||['parched','desperate thirst'].includes(body.thirst)||['shivering','overheated'].includes(body.thermal)||body.thermal.startsWith('dangerously'))return [];return ['energy','hunger'].filter(k=>k==='energy'?['waning','low'].includes(body.energy):['peckish','hungry'].includes(body.hunger));}
function methodOk(m){return m&&str(m.id)&&str(m.source)&&str(m.firstMotor)&&str(m.sourceCue)&&str(m.secondMotor)&&m.anchor?.source===m.source&&pt(m.anchor.position)&&finite(m.anchor.seenAt)&&m.action&&['local','approach'].includes(m.kind)&&finite(m.cost)&&m.cost>=0&&(m.kind==='local'?m.cost===0&&m.action.type===m.firstMotor&&m.action.targetId===m.source&&m.initialMotor===null:m.cost>0&&m.action.type==='move'&&pt(m.action.target)&&m.initialMotor?.motor==='move'&&pt(m.initialMotor.target)&&pt(m.initialMotor.start));}
export function purposeAccessSignal(scope,query,access,history){
 if(!scope||!scoped(scope,query)||!finite(query.at)||!access||!Array.isArray(history)||!['eligible-reassessment','uncertain-no-viable-alternative'].includes(access.reason))return null;
 const z=access.signal;if(!z||!Array.isArray(z.events)||z.events.length<R.minimumFailedAttempts||!Array.isArray(z.baseFailures)||z.baseFailures.length<R.minimumRepeatedBase||z.closure>0||!finite(z.paid)||z.paid<=0)return null;
 const hs=z.events.map(i=>history.find(x=>x.event===i));if(hs.some(x=>!scoped(scope,x)||x.goal!==query.goal||!same(x.anchor,query.anchor)||x.ok!==false||x.outcome!=='paid-uncompleted'||!finite(x.paid)||x.paid<=0||x.endAt>=query.at)||new Set(z.events).size!==z.events.length||z.baseFailures.some(i=>!z.events.includes(i)))return null;
 return {events:[...z.events],baseFailures:[...z.baseFailures],paid:z.paid,closure:z.closure};
}
function bodySupport(s,at,method,bodyEvidence,needs){
 const own=bodyEvidence.filter(r=>scoped(s,r)&&r.recognizedAt<at&&r.sourceTarget===method.source&&r.sourceCue===method.sourceCue&&r.firstMotor===method.firstMotor&&r.secondMotor===method.secondMotor);
 if(own.some(r=>r.effect==='discomfort'||r.pain!=='none'))return [];
 return needs.flatMap(need=>{const prior=own.filter(r=>r.effect==='sustained'&&r[need]==='easing'&&str(r.ingestionId)&&Number.isSafeInteger(r.recognitionEvent));const unique=[...new Map(prior.map(r=>[r.ingestionId,r])).values()];return unique.length?[{need,events:unique.map(r=>r.recognitionEvent),count:unique.length}]:[];});
}
export function reassessLearnedPurpose(scope,{query,access,history,body,methods,forecasts,bodyEvidence}={}){
 const signal=purposeAccessSignal(scope,query,access,history);if(!signal)return no('no-own-repeated-access-loss');
 const needs=purposeNeeds(body);if(!needs.length)return no('body-priority-or-no-current-need',{signal});
 if(!Array.isArray(methods)||methods.length<1||methods.length>R.maximumMethods||!Array.isArray(forecasts)||forecasts.length!==methods.length||!Array.isArray(bodyEvidence)||methods.some(m=>!methodOk(m)||m.anchor.seenAt>query.at)||new Set(methods.map(m=>m.id)).size!==methods.length)return no('invalid-observed-method-menu',{signal});
 const base=methods[0];if(base.id!==query.goal||base.source!==query.anchor.source||base.kind!=='approach'||!same(base.action,query.options[0].action)||!same(base.anchor,query.anchor))return no('base-mismatch',{signal});
 const baseSupport=bodySupport(scope,query.at,base,bodyEvidence,needs);if(!baseSupport.length)return no('base-purpose-not-authenticated',{signal});
 const actualNeeds=baseSupport.map(r=>r.need),evaluations=[],candidates=[];
 for(let i=1;i<methods.length;i++){
  const m=methods[i],support=bodySupport(scope,query.at,m,bodyEvidence,actualNeeds),f=forecasts[i];let reason='eligible';
  if(m.source===base.source)reason='not-different-source';
  else if(!support.length)reason='no-matching-own-body-consequence';
  else if(m.kind==='approach'){
   const initial=m.initialMotor,b=base.initialMotor;
   if(same(initial.target,b.target)&&initial.motor===b.motor)reason='same-initial-physical-prerequisite';
   else if(history.some(x=>scoped(scope,x)&&x.anchor.source===m.source&&x.ok===false&&x.endAt<query.at&&query.at-x.endAt<60&&same(x.action,m.action)&&Math.hypot(x.start.x-query.position.x,x.start.y-query.position.y)<40))reason='own-recent-alternative-failure';
   else if(!f||f.authority!==false||!['local-reached','context-reached'].includes(f.reason)||!finite(f.estimate))reason='no-supported-initial-approach';
   else if(m.cost>base.cost*R.maximumKnownApproachRatio)reason='longer-current-approach';
  }
  evaluations.push({index:i,reason,support,forecast:f?.reason??null});
  if(reason==='eligible')candidates.push({index:i,kind:m.kind,cost:m.cost,support});
 }
 candidates.sort((a,b)=>Number(b.kind==='local')-Number(a.kind==='local')||b.support.length-a.support.length||a.cost-b.cost||b.support.reduce((v,r)=>v+r.count,0)-a.support.reduce((v,r)=>v+r.count,0)||a.index-b.index);
 return candidates.length?{reason:'eligible-learned-purpose-reassessment',authority:false,index:candidates[0].index,signal,baseSupport,actualNeeds,evaluations,candidates}:no('no-supported-alternative-method',{signal,baseSupport,actualNeeds,evaluations});
}
