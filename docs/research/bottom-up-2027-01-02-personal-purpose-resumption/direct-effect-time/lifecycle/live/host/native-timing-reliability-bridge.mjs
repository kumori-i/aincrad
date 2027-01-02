// Native opt-in shadow attestation. The inherited genome owns all timing
// and learned expert histories; this bridge only binds actual visible
// choices, native paid receipts and the individual's own body feedback.
import a from 'node:assert/strict';
import {createTimingRepresentationsModule,TIMING_REPRESENTATION_NAMES} from './own-timing-representations.mjs';
import {createTimedExpertModule} from './own-timed-expert-assembly.mjs';
import {TIME_TO_EFFECT_RULES} from './own-time-to-effect.mjs';
import {relevantNeeds} from './body-relevance.mjs';
const channels=['hunger','thirst','energy'],horizons=[30,60,120,240],keys=['actor','session','epoch','scene'],key=x=>JSON.stringify(x),same=(x,y)=>key(x)===key(y),matches=(s,x)=>s&&x&&keys.every(k=>s[k]===x[k]);
export function createNativeTimingReliabilityBridge(){
 let permit=null,receiptCursor=0,feedbackCursor=0,previousTick=-1,closed=false;
 const slots=new Map(),events=[];
 const attest=(scope,x)=>permit&&matches(scope,permit.scope)&&same(x,permit.record)?x:null;
 const invoke=(scope,record,fn)=>{a.equal(permit,null);permit={scope,record};try{return fn(record);}finally{permit=null;}};
 const modules=[createTimingRepresentationsModule(channels,attest,attest),createTimedExpertModule(channels.flatMap(channel=>horizons.map(horizon=>({channel,horizonTicks:horizon*60,names:TIMING_REPRESENTATION_NAMES}))),()=>({forecast:attest,paid:attest,coverage:attest}))];
 function slot(genome,sx){
  const k=key(sx);let p=slots.get(k);if(p)return p;
  const life=genome.get(sx.actor)?.lifetime,rep=life?.timingRepresentations?.get(sx),timed=life?.timedExpert?.get(sx);
  a.ok(rep&&timed,'private inherited timing port');
  p={sx:structuredClone(sx),rep,timed,queries:new Map(),samples:new Map(),targets:new Set(),active:new Map()};
  slots.set(k,p);return p;
 }
 // Called from the actual native held-sample decision before dispatch.
 function forecast(genome,r){
  if(closed)return;
  a.equal(r.action.type,'sample');a.equal(r.action.targetId,r.target);a.ok(r.view.inventory.includes(r.target));
  const sx=r.scope,p=slot(genome,sx),choices=[],novel=!p.targets.has(r.target),needs=relevantNeeds(r.body);
  for(const channel of channels)for(const horizon of horizons){
   const q={...sx,at:r.at,target:r.target,cue:r.cue,detail:r.detail,motor:r.action.type,channel,horizon},x=p.rep.query(q),base=x.timing.selected==='detail'?x.timing.detail:x.timing.selected==='coarse'?x.timing.coarse:null,paired=x.pairedForecasts;
   const source=key([r.t,r.target,channel,horizon]);let selected=null,port=null;
   if(paired){
    port=p.timed.get(channel,horizon*60);a.ok(port);
    const input={...sx,t:r.t,source,authority:false,observed:true,forecasts:paired};
    selected=invoke(sx,input,q=>port.forecast(q));
    a.ok(TIMING_REPRESENTATION_NAMES.includes(selected.selected),'actual predispatch forecast');
   }
   choices.push({channel,horizon,source,novel,currentNeed:needs.includes(channel),reason:x.timing.reason,context:x.timing.selected,local:base?.supported?base.probability:null,global:x.timing.broad?.supported?x.timing.broad.probability:null,positiveOnly:x.positiveOnly?.p??null,paired,selected});
  }
  const q={t:r.t,at:r.at,target:r.target,cue:r.cue,detail:r.detail,action:r.action,choices};
  p.queries.set(key([r.t,r.target]),q);
  if(p.queries.size>TIME_TO_EFFECT_RULES.episodeLimit)p.queries.delete(p.queries.keys().next().value);
  events.push({kind:'forecast',t:r.t,scope:sx,target:r.target,choices});
 }
 function currentScope(n,scope){const s=scope.get(n.id);return s?{...s,scene:n.scene}:null;}
 function scopeAlive(p,agents,scope){const n=agents.find(x=>x.id===p.sx.actor),s=n&&scope.get(n.id);return s&&s.actor===p.sx.actor&&s.session===p.sx.session&&s.epoch===p.sx.epoch?n:null;}
 function resolveWindows(genome,t,agents,scope,isAwake){
  for(const [k,p] of slots){
   const n=scopeAlive(p,agents,scope);
   if(!n){for(const w of p.active.values())events.push({kind:'retired-window',t,scope:p.sx,source:w.source,receipt:w.receipt});slots.delete(k);continue;}
   for(const [stream,w] of p.active){
    if(t>w.startTick){w.observedTicks++;if(!matches(p.sx,currentScope(n,scope))||previousTick!==t-1)w.complete=false;if(!isAwake(n))w.asleepTicks++;}
    if(t<w.endTick)continue;
    a.equal(t,w.endTick,'exact mature clock');
    const r={...p.sx,source:w.source,receipt:w.receipt,startTick:w.startTick,recognizedTick:w.endTick,deliveredAt:t,complete:w.complete&&w.observedTicks===w.endTick-w.startTick,eventOccurred:w.complete&&w.observedTicks===w.endTick-w.startTick?w.eventOccurred:null,authority:false};
    const result=invoke(p.sx,r,z=>w.port.resolve(z));a.equal(result.reason,r.complete?'retained-own-expert-calibration':'incomplete-window-unscored');
    events.push({kind:'mature',t,scope:p.sx,channel:w.channel,horizon:w.horizon,record:r,observedTicks:w.observedTicks,asleepTicks:w.asleepTicks,witnesses:w.witnesses,result});
    p.active.delete(stream);
   }
  }
 }
 function captureFeedback(t,x,agents,scope){
  if(!x.authentic)return;
  const f=x.feedback,n=agents.find(y=>y.id===x.actor),sx=n&&currentScope(n,scope),p=sx&&slots.get(key(sx));
  if(!p||x.epoch!==p.sx.epoch)return;
  const ep=p.samples.get(f.ingestionId);
  if(!ep||f.actionId!==ep.event||f.objectId!==ep.target||f.at<=ep.paidAt)return;
  const e={...p.sx,identity:f.ingestionId,event:f.id,at:f.at,positive:channels.filter(k=>f[k]==='easing'),adverse:f.effect==='discomfort'||f.pain!=='none'};
  const accepted=invoke(p.sx,e,z=>p.rep.observe(z));a.ok(accepted,'actual authenticated own effect wave');
  events.push({kind:'feedback',t,scope:p.sx,record:e,accepted});
  for(const w of p.active.values())if(w.ingestion===f.ingestionId&&t<=w.endTick&&e.positive.includes(w.channel)&&!e.adverse){w.eventOccurred=true;w.witnesses.push(e.event);}
 }
 function capturePaid(genome,t,r,rows,agents,scope){
  if(r.request.type!=='sample'||!r.receipt.result.ok||!(r.receipt.result.durationSeconds>0)||!r.receipt.result.ingestionId)return;
  const n=agents.find(x=>x.id===r.actor),sx=n&&currentScope(n,scope),p=sx&&slots.get(key(sx));
  if(!p||r.receipt.token.session!==sx.session||r.receipt.token.epoch!==sx.epoch){events.push({kind:'unbound-paid',t,actor:r.actor,reason:'missing-current-private-scope'});return;}
  const rr=rows.filter(x=>same(x.row.token,r.receipt.token)),req=rr.find(x=>x.row.kind==='request'),dispatch=rr.find(x=>x.row.kind==='dispatch-return'),completion=rr.find(x=>x.row.kind==='completion'&&x.row.eventId===r.event);
  const q=req&&p.queries.get(key([req.t,r.request.targetId]));
  if(!q){events.push({kind:'unbound-paid',t,scope:sx,reason:'no-owned-visible-forecast',target:r.request.targetId});return;}
  a.ok(req&&dispatch&&completion&&dispatch.row.admitted&&!dispatch.row.threw&&same(dispatch.row.normalizedRequest,r.request)&&same(completion.row,r.receipt)&&r.receipt.link==='exact-active-or-synchronous-request'&&r.receipt.result.durationSeconds<=r.receipt.end.at-req.row.start.at+1e-8);
  const e={...sx,identity:r.receipt.result.ingestionId,target:q.target,cue:q.cue,detail:q.detail,motor:r.request.type,receipt:key([r.receipt.token,r.event]),startedAt:req.row.start.at,paidAt:r.receipt.end.at,paid:r.receipt.result.durationSeconds};
  const accepted=invoke(sx,e,z=>p.rep.register(z));a.ok(accepted,'actual paid own sample');
  p.targets.add(e.target);p.samples.set(e.identity,{...e,event:r.event});
  if(p.samples.size>TIME_TO_EFFECT_RULES.episodeLimit)p.samples.delete(p.samples.keys().next().value);
  const opened=[];
  for(const c of q.choices){if(!c.paired)continue;const port=p.timed.get(c.channel,c.horizon*60),stream=key([c.channel,c.horizon]),z={...sx,source:c.source,receipt:e.receipt,forecastTick:q.t,startTick:r.t,paid:e.paid,admitted:true,authority:false};
   const result=invoke(sx,z,raw=>port.paid(raw));a.equal(result.reason,p.active.has(stream)?'overlapping-or-unresolved-window':'opened-paid-observation-window');
   if(result.reason==='opened-paid-observation-window')p.active.set(stream,{port,source:c.source,receipt:e.receipt,ingestion:e.identity,channel:c.channel,horizon:c.horizon,startTick:r.t,endTick:result.endTick,complete:true,observedTicks:0,asleepTicks:0,eventOccurred:false,witnesses:[]});
   opened.push({channel:c.channel,horizon:c.horizon,record:z,result});
  }
  events.push({kind:'paid',t,scope:sx,forecastTick:q.t,record:e,accepted,opened});
 }
 // End of actual native tick: actual feedback first, complete observation
 // windows next, then matching new paid receipts. A forecast at this tick
 // already ran before these events; future data cannot enter it.
 function advance(genome,t,agents,scope,rows,metabolicReceipts,authenticBodyFeedback,isAwake){
  if(closed)return;
  for(;feedbackCursor<authenticBodyFeedback.length;feedbackCursor++)captureFeedback(t,authenticBodyFeedback[feedbackCursor],agents,scope);
  resolveWindows(genome,t,agents,scope,isAwake);
  for(;receiptCursor<metabolicReceipts.length;receiptCursor++)capturePaid(genome,t,metabolicReceipts[receiptCursor],rows,agents,scope);
  previousTick=t;
 }
 function finish(){return [...slots.values()].map(p=>({scope:p.sx,retained:p.rep.inspect(),active:[...p.active.values()].map(({port,...r})=>r),experts:channels.flatMap(channel=>horizons.map(horizon=>({channel,horizon,history:p.timed.get(channel,horizon*60).inspect().history})))}));}
 return Object.freeze({modules,forecast,advance,events,finish,close(){closed=true;slots.clear();}});
}
