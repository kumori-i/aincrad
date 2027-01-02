// Independent chronological audit of the actual native opt-in live
// shadow. The expert core is replayed directly, not through the live
// wrapper. No action authority; compare native receipts and exact
// same-identity bodily feedback plus frozen offline ledger.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createOwnSensoryExpertJudgment} from './host/own-sensory-expert-judgment.mjs';
const [out,tracePath,directPath,expertPath]=process.argv.slice(2),d=JSON.parse(zlib.gunzipSync(fs.readFileSync(tracePath))),[direct]=JSON.parse(fs.readFileSync(directPath)),[reference]=JSON.parse(fs.readFileSync(expertPath));
a.equal(d.site.ecologySeed,direct.seed);a.equal(reference.seed,direct.seed);
const key=x=>JSON.stringify(x),same=(x,y)=>key(x)===key(y),names=['censor-aware','positive-only'],checks={count:0},eq=(a0,b0,msg)=>{a.deepEqual(a0,b0,msg);checks.count++;},ok=(x,msg)=>{a.ok(x,msg);checks.count++;};
const receiptByKey=new Map(d.metabolicReceipts.map(r=>[key([r.receipt.token,r.event]),r])),queryMap=new Map(d.delayQueries.map(q=>[key([q.scope,q.t,q.target]),q])),rows=new Map();
for(const r of d.rows){const k=key(r.row.token);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(r);}
const directByKey=new Map(direct.ledger.map(x=>[key([x.scope,x.t,x.target,x.channel,x.horizon]),x])),referenceByKey=new Map(reference.ledger.map(x=>[key([x.scope,x.channel,x.horizon,x.t,x.source]),x]));
const privatePorts=new Map(),forecasts=new Map(),registrations=new Map(),observed=new Map(),active=new Map(),stats={nativeForecasts:0,pairedForecasts:0,paidRegistered:0,unboundPaid:0,feedback:0,opened:0,overlaps:0,mature:0,incomplete:0,retired:0,afterSleep:0,novelCompared:0,novelExpertDifferences:0,comparedAllPaid:0,probabilityDifferences:0,novelSelectedAlternative:0,novelNeedCompared:0,novelNeedSelectedAlternative:0},differences=[],novelLedger=[];
const stream=(s,c,h)=>key([s,c,h]);
function model(s,c,h){const k=stream(s,c,h);if(!privatePorts.has(k)){let permit=null;const p=createOwnSensoryExpertJudgment(s,h*60,names,(_,r)=>r===permit?r:null);privatePorts.set(k,{p,call(m,r){permit=r;try{return p[m](r);}finally{permit=null;}}});}return privatePorts.get(k);}
let last=-1;
for(const e of d.timingReliabilityEvents){
 ok(e.t>=last,'ordered actual native stream');last=e.t;
 if(e.kind==='forecast'){
  const q=queryMap.get(key([e.scope,e.t,e.target]));ok(q&&q.view.inventory.includes(e.target));
  stats.nativeForecasts++;
  for(const c of e.choices){
   const k=key([e.scope,e.t,e.target,c.channel,c.horizon]);ok(!forecasts.has(k));forecasts.set(k,{e,c});
   if(c.paired){stats.pairedForecasts++;const q0={...e.scope,t:e.t,source:c.source,authority:false,observed:true,forecasts:c.paired};const z=model(e.scope,c.channel,c.horizon).call('choose',q0);eq(z,c.selected,'strictly prior private expert replay');}
   const frozen=directByKey.get(k);if(!frozen)continue;
   stats.comparedAllPaid++;
   if(c.local!==frozen.local||c.global!==frozen.global||c.positiveOnly!==frozen.positiveOnly||c.context!==frozen.representation){stats.probabilityDifferences++;differences.push({kind:'probability',scope:e.scope,t:e.t,target:e.target,channel:c.channel,horizon:c.horizon,live:{local:c.local,global:c.global,positiveOnly:c.positiveOnly,context:c.context},frozen:{local:frozen.local,global:frozen.global,positiveOnly:frozen.positiveOnly,context:frozen.representation}});}
   if(frozen.novel&&frozen.positiveOnly!==null){
    const ref=referenceByKey.get(key([e.scope,c.channel,c.horizon,e.t,frozen.receipt]));ok(ref);
    stats.novelCompared++;if(c.currentNeed)stats.novelNeedCompared++;
    if(c.selected?.selected===names[1]){stats.novelSelectedAlternative++;if(c.currentNeed)stats.novelNeedSelectedAlternative++;}
    if(c.selected?.selected!==ref.selected||c.selected?.p!==ref.p)stats.novelExpertDifferences++;
    novelLedger.push({scope:e.scope,t:e.t,target:e.target,channel:c.channel,horizon:c.horizon,live:c.selected?.selected??null,p:c.selected?.p??null,frozen:ref.selected,frozenP:ref.p,actual:ref.actual,currentNeed:c.currentNeed});
   }
  }
 }else if(e.kind==='paid'){
  const r=receiptByKey.get(e.record.receipt);ok(r&&r.request.type==='sample'&&r.receipt.result.ok&&r.receipt.result.durationSeconds>0&&r.receipt.result.ingestionId===e.record.identity);
  eq(r.receipt.end.at,e.record.paidAt);eq(r.receipt.result.durationSeconds,e.record.paid);eq(r.t,e.t);eq(r.actor,e.scope.actor);eq(r.request.targetId,e.record.target);
  const rr=rows.get(key(r.receipt.token)),req=rr.find(x=>x.row.kind==='request'),b=rr.find(x=>x.row.kind==='dispatch-return'),c=rr.find(x=>x.row.kind==='completion'&&x.row.eventId===r.event);ok(req&&b&&c&&b.row.admitted&&!b.row.threw&&same(b.row.normalizedRequest,r.request)&&same(c.row,r.receipt));eq(req.t,e.forecastTick);
  const q=queryMap.get(key([e.scope,req.t,e.record.target]));ok(q&&q.view.inventory.includes(e.record.target));eq(q.cue,e.record.cue);eq(q.detail,e.record.detail);
  registrations.set(key([e.scope,e.record.identity]),{e,r});stats.paidRegistered++;
  for(const z of e.opened){
   const k=stream(e.scope,z.channel,z.horizon),f=forecasts.get(key([e.scope,req.t,e.record.target,z.channel,z.horizon]));ok(f?.c.paired);eq(z.record.forecastTick,req.t);eq(z.record.source,f.c.source);eq(z.record.receipt,e.record.receipt);eq(z.record.startTick,r.t);
   if(z.result.reason==='opened-paid-observation-window'){
    ok(!active.has(k));eq(z.result.endTick,r.t+z.horizon*60);active.set(k,{e,z,f,r});stats.opened++;
   }else{eq(z.result.reason,'overlapping-or-unresolved-window');ok(active.has(k));stats.overlaps++;}
  }
 }else if(e.kind==='feedback'){
  const ep=registrations.get(key([e.scope,e.record.identity]));ok(ep);
  const f=d.authenticBodyFeedback.find(z=>z.authentic&&z.actor===e.scope.actor&&z.epoch===e.scope.epoch&&z.feedback.id===e.record.event&&z.feedback.ingestionId===e.record.identity&&z.feedback.actionId===ep.r.event&&z.feedback.objectId===ep.e.record.target);ok(f);eq(f.t,e.t);eq(f.feedback.at,e.record.at);eq(e.record.positive,['hunger','thirst','energy'].filter(k=>f.feedback[k]==='easing'));eq(e.record.adverse,f.feedback.effect==='discomfort'||f.feedback.pain!=='none');
  const k=key([e.scope,e.record.identity]);if(!observed.has(k))observed.set(k,[]);observed.get(k).push(e);stats.feedback++;
 }else if(e.kind==='mature'){
  const k=stream(e.scope,e.channel,e.horizon),x=active.get(k);ok(x);const r=e.record;eq(r.source,x.z.record.source);eq(r.receipt,x.e.record.receipt);eq(r.startTick,x.e.t);eq(r.recognizedTick,x.e.t+e.horizon*60);eq(r.recognizedTick,e.t);eq(r.deliveredAt,e.t);
  const witness=(observed.get(key([e.scope,x.e.record.identity]))??[]).filter(y=>y.t<=e.t&&y.record.positive.includes(e.channel)&&!y.record.adverse);
  eq(e.witnesses,witness.map(y=>y.record.event));if(e.asleepTicks>0)stats.afterSleep++;
  if(r.complete){eq(e.observedTicks,e.horizon*60);eq(r.eventOccurred,witness.length>0);const z={...e.scope,source:r.receipt,startTick:r.startTick,recognizedTick:r.recognizedTick,forecasts:x.f.c.paired,eventOccurred:r.eventOccurred,complete:true,observedAtStart:true,provenance:'own-completed-sensory-expert-calibration',authority:false};eq(model(e.scope,e.channel,e.horizon).call('receive',z),e.result);stats.mature++;}
  else{eq(r.eventOccurred,null);eq(e.result.reason,'incomplete-window-unscored');stats.incomplete++;}
  active.delete(k);
 }else if(e.kind==='unbound-paid')stats.unboundPaid++;
 else if(e.kind==='retired-window'){stats.retired++;for(const [k,v] of active)if(same(v.e.scope,e.scope)&&v.e.record.receipt===e.receipt&&v.z.record.source===e.source)active.delete(k);}
 else throw Error('unknown log kind '+e.kind);
}
for(const end of d.timingReliabilityFinal)for(const x of end.experts){const p=model(end.scope,x.channel,x.horizon);eq(x.history,p.p.inspect(),'exact final inherited private history');}
ok(d.timingReliabilityFinal.length>0);const report={seed:d.site.ecologySeed,liveRawSha256:d.rawSha256,originalRawSha256:direct.rawSha256,checks:checks.count,stats,differences,novelLedger,closedByHorizon:active.size};
fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({seed:report.seed,checks:report.checks,stats,closedByHorizon:active.size},null,2));
