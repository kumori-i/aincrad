// Experience-based timing of physical consequences. One paid individual
// episode may have several distinct later sensations. A non-observation
// never becomes a punishment or a failed biological effect.
export const DELAYED_EFFECT_RULES=Object.freeze({episodeLimit:128,maxWaves:16,minDistinct:2});
const R=DELAYED_EFFECT_RULES,K=['actor','session','epoch','scene'],str=x=>typeof x==='string'&&x.length>0&&x.length<=512,stamp=x=>Number.isSafeInteger(x)&&x>0,time=x=>Number.isFinite(x)&&x>=0,same=(s,x)=>x&&K.every(k=>s[k]===x[k]),needs=['hunger','thirst','energy'],harm=r=>r.pain!=='none'||r.effect==='discomfort',benefit=(r,need)=>r[need]==='easing'&&!harm(r),no=(reason,extra={})=>({reason,authority:false,guaranteed:false,...extra});
const median=xs=>{const a=[...xs].sort((x,y)=>x-y),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2;};
export function createOwnDelayedEffectMemory(scope,attest){
 if(!scope||!['actor','session','scene'].every(k=>str(scope[k]))||!Number.isSafeInteger(scope.epoch)||scope.epoch<0||typeof attest!=='function')throw TypeError('invalid private effect scope');
 const s=structuredClone(scope),episodes=new Map();let lastEvent=0,lastAt=-1,closed=false,discardedAdverse=false;
 function receive(raw){
  if(closed)return null;let x;try{x=attest(s,raw);}catch{return null;}
  const r=x?.record,d=x?.detail??null;
  if(!same(s,r)||!['ingestionId','outputTarget','outputCue','secondMotor','feedbackId','effect','pain'].every(k=>str(r[k]))||d!==null&&!str(d)||!stamp(r.secondEvent)||!stamp(r.recognitionEvent)||r.recognitionEvent<=r.secondEvent||r.recognitionEvent<=lastEvent||!time(r.sampledAt)||!time(r.recognizedAt)||r.recognizedAt<=r.sampledAt||r.recognizedAt<lastAt||!needs.every(k=>['easing','unchanged'].includes(r[k]))||!['none','aching','hurting'].includes(r.pain)||!['sustained','water relief','discomfort','no noticeable change'].includes(r.effect))return null;
  const old=episodes.get(r.ingestionId);if(old&&(old.target!==r.outputTarget||old.cue!==r.outputCue||old.detail!==d||old.motor!==r.secondMotor||old.sampledAt!==r.sampledAt||old.sampleEvent!==r.secondEvent||old.waves.length>=R.maxWaves||old.waves.some(w=>w.feedbackId===r.feedbackId||w.effect===r.effect)))return null;
  const e=old??{target:r.outputTarget,cue:r.outputCue,detail:d,motor:r.secondMotor,sampledAt:r.sampledAt,sampleEvent:r.secondEvent,waves:[]};
  e.waves.push(structuredClone(r));episodes.set(r.ingestionId,e);lastEvent=r.recognitionEvent;lastAt=r.recognizedAt;
  if(episodes.size>R.episodeLimit){const id=episodes.keys().next().value;if(episodes.get(id).waves.some(harm))discardedAdverse=true;episodes.delete(id);}
  return structuredClone(r);
 }
 function query(q){
  if(closed||!same(s,q)||!time(q.at)||!['target','cue','motor'].every(k=>str(q[k]))||q.detail!==null&&!str(q.detail)||!needs.includes(q.need)||(q.sampledAt===undefined)!==(q.ingestionId===undefined)||q.sampledAt!==undefined&&(!time(q.sampledAt)||q.sampledAt>q.at||!str(q.ingestionId)))return no('invalid-context');
  const current=q.ingestionId?episodes.get(q.ingestionId):null;if(current&&(current.target!==q.target||current.cue!==q.cue||current.detail!==q.detail||current.motor!==q.motor||current.sampledAt!==q.sampledAt))return no('current-episode-contradiction');
  const seen=current?.waves.filter(w=>w.recognizedAt<q.at)??[];
  if(seen.some(harm))return no('current-observed-adverse');
  if(seen.some(w=>benefit(w,q.need)))return no('current-positive-feedback-observed',{events:seen.filter(w=>benefit(w,q.need)).map(w=>w.recognitionEvent)});
  const candidates=[...episodes.entries()].filter(([id,e])=>id!==q.ingestionId&&e.target!==q.target&&e.motor===q.motor&&e.sampledAt<q.at).map(([id,e])=>({id,...e,waves:e.waves.filter(w=>w.recognizedAt<q.at)})).filter(e=>e.waves.length);
  const local=candidates.filter(e=>e.cue===q.cue),specific=local.filter(e=>e.detail===q.detail);
  if(local.some(e=>e.waves.some(harm)))return no('prior-own-adverse');
  if(discardedAdverse)return no('older-adverse-evidence-unresolved');
  function estimate(es){
   const groups=new Map();
   for(const e of es){if(e.waves.some(harm))continue;const xs=e.waves.filter(w=>benefit(w,q.need));if(!xs.length)continue;const f=xs.reduce((a,b)=>a.recognizedAt<b.recognizedAt?a:b),delay=f.recognizedAt-e.sampledAt;if(!groups.has(e.target))groups.set(e.target,[]);groups.get(e.target).push({ingestion:e.id,event:f.recognitionEvent,delay});}
   const instances=[...groups].map(([target,xs])=>({target,delay:median(xs.map(x=>x.delay)),examples:xs}));
   if(instances.length<R.minDistinct)return {supported:false,distinct:instances.length,instances};
   const delays=instances.map(x=>x.delay);return {supported:true,distinct:instances.length,median:median(delays),earliest:Math.min(...instances.flatMap(x=>x.examples.map(y=>y.delay))),latest:Math.max(...instances.flatMap(x=>x.examples.map(y=>y.delay))),instances};
  }
  const broad=estimate(candidates),coarse=estimate(local),detail=estimate(specific),selected=detail.supported?'detail':coarse.supported?'coarse':null,forecast=selected==='detail'?detail:selected==='coarse'?coarse:null;
  const result={broad,coarse,detail,selected,forecast};
  if(!forecast)return no('insufficient-local-timing-evidence',result);
  if(q.sampledAt===undefined)return no('conditional-observed-delay',result);
  const elapsed=q.at-q.sampledAt;
  return no(elapsed<forecast.earliest-1e-6?'before-earlier-observed-window':elapsed<=forecast.latest+1e-6?'within-earlier-observed-window':'outside-observed-window-uncertain',{...result,elapsed});
 }
 return Object.freeze({receive,query,inspect:()=>structuredClone([...episodes]),close(){closed=true;episodes.clear();}});
}
