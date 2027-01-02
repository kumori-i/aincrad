// Learn empirical bodily-feedback timing without a prescribed duration.
// Every training chain was independently verified by audit-personal.mjs.
// Query at actual sample decision, before receiving its paid consequence;
// evaluate only later authenticated waves, grouped by unique ingestion.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createOwnDelayedEffectMemory} from '../../../dna/experimental/own-delayed-effect.mjs';
import {relevantNeeds} from '../../../dna/experimental/body-relevance.mjs';
import {groupEpisodes} from './body-episode-groups.mjs';
const [out,...pairs]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),results=[],scope=r=>Object.fromEntries(['actor','session','epoch','scene'].map(k=>[k,r[k]]));a.equal(pairs.length%2,0);
for(let i=0;i<pairs.length;i+=2){
 const d=read(pairs[i]),audit=JSON.parse(fs.readFileSync(pairs[i+1]));a.equal(d.rawSha256,audit.rawSha256);a.equal(d.chainReceipts.length,audit.verifiedBodyChains);
 const rows=d.chainReceipts.map(x=>{
  const r=x.record,c=d.contacts.find(y=>y.actorId===r.actor&&y.completion.eventId===r.firstEvent&&y.completion.token.session===r.session&&y.completion.token.epoch===r.epoch),o=c?.end.objects.find(o=>o.id===r.outputTarget);a.ok(o&&c.end.inventory.includes(r.outputTarget));
  const sample=d.metabolicReceipts.find(y=>y.actor===r.actor&&y.event===r.secondEvent&&y.receipt.token.session===r.session&&y.receipt.token.epoch===r.epoch);a.ok(sample);
  const request=d.rows.find(y=>y.actorId===r.actor&&y.row.kind==='request'&&same(y.row.token,sample.receipt.token));a.ok(request&&sample.receipt.result.ok&&sample.receipt.result.durationSeconds>0);
  const feedback=d.authenticBodyFeedback.find(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.authentic&&y.feedback.id===r.feedbackId&&y.feedback.ingestionId===r.ingestionId);a.ok(feedback);
  return {t:x.t,feedbackTick:feedback.t,record:r,detail:o.appearance.details??null,decisionTick:request.t,decision:d.goalSnapshots.find(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.scene===r.scene&&y.t===request.t&&y.phase==='decision'&&same(y.action,sample.request))};
 });
 const episodes=groupEpisodes(rows),episodeKeys=new Set(episodes.map(x=>JSON.stringify([x.record.actor,x.record.session,x.record.epoch,x.record.ingestionId]))),paidSamples=[...new Map(d.metabolicReceipts.filter(x=>x.request.type==='sample'&&x.receipt.result.ok&&x.receipt.result.durationSeconds>0&&x.receipt.result.ingestionId).map(x=>[JSON.stringify([x.actor,x.receipt.token.session,x.receipt.token.epoch,x.receipt.result.ingestionId]),x])).entries()],withoutChain=paidSamples.filter(([key])=>!episodeKeys.has(key)),unlinkedRecognized=withoutChain.filter(([_,x])=>d.authenticBodyFeedback.some(f=>f.authentic&&f.actor===x.actor&&f.epoch===x.receipt.token.epoch&&f.feedback.ingestionId===x.receipt.result.ingestionId&&f.feedback.actionId===x.event)).length,scopes=new Map(),counters={paidSampleIngestions:paidSamples.length,paidSamplesWithoutVerifiedChain:withoutChain.length,unlinkedRecognized,withoutTracedAuthenticFeedbackByHorizon:withoutChain.length-unlinkedRecognized,receipts:rows.length,ingestions:episodes.length,multiWave:episodes.filter(x=>x.episodeRows.length>1).length,queries:0,positiveLater:0,localSupportedPositive:0,localWindowCovers:0,absoluteErrorLocal:0,absoluteErrorGlobalPaired:0,globalWindowCoversPaired:0,globalPaired:0,localSupportedNoLaterPositive:0,currentlyNeededQueries:0,currentlyNeededSupportedPositive:0,currentlyNeededWindowCovers:0,currentlyNeededNoLaterPositive:0},ledger=[],repeat=[];
 for(const x of episodes.sort((a,b)=>a.decisionTick-b.decisionTick)){
  const r=x.record,dec=x.decision;if(!dec)continue;const s=scope(r),k=JSON.stringify(s);
  if(!scopes.has(k))scopes.set(k,{model:createOwnDelayedEffectMemory(s,(_,x)=>x),i:0,past:rows.filter(y=>same(scope(y.record),s)).sort((a,b)=>a.record.recognitionEvent-b.record.recognitionEvent)});
  const p=scopes.get(k);
  while(p.i<p.past.length){const y=p.past[p.i];if(y.t>=x.decisionTick||y.feedbackTick>=x.decisionTick||y.record.recognizedAt>=dec.at)break;a.ok(p.model.receive({record:y.record,detail:y.detail}),'strict earlier body feedback');p.i++;}
  const current=relevantNeeds(dec.body),q0={...s,target:r.outputTarget,cue:r.outputCue,detail:x.detail,motor:r.secondMotor,at:dec.at};
  for(const need of ['hunger','thirst','energy']){
   const q={...q0,need},z=p.model.query(q),positive=x.actual.waves.filter(w=>w[need]==='easing'&&w.pain==='none'&&w.effect!=='discomfort'),resolved=positive.length>0&&!x.actual.adverse,delay=resolved?Math.min(...positive.map(y=>y.delay)):null,needed=current.includes(need);
   counters.queries++;if(needed)counters.currentlyNeededQueries++;if(resolved)counters.positiveLater++;
   if(z.forecast?.supported){
    if(resolved){const cover=z.forecast.earliest-1e-6<=delay&&delay<=z.forecast.latest+1e-6;counters.localSupportedPositive++;counters.localWindowCovers+=Number(cover);counters.absoluteErrorLocal+=Math.abs(z.forecast.median-delay);
     if(z.broad?.supported){counters.globalPaired++;counters.absoluteErrorGlobalPaired+=Math.abs(z.broad.median-delay);counters.globalWindowCoversPaired+=Number(z.broad.earliest-1e-6<=delay&&delay<=z.broad.latest+1e-6);}
     if(needed){counters.currentlyNeededSupportedPositive++;counters.currentlyNeededWindowCovers+=Number(cover);}
    }else{counters.localSupportedNoLaterPositive++;if(needed)counters.currentlyNeededNoLaterPositive++;}
   }
   ledger.push({actor:r.actor,ingestion:r.ingestionId,target:r.outputTarget,t:x.decisionTick,at:dec.at,need,needed,resolved,actualDelay:delay,actualWaves:x.actual.waves,reason:z.reason,selected:z.selected??null,local:z.forecast?{distinct:z.forecast.distinct,earliest:z.forecast.earliest,median:z.forecast.median,latest:z.forecast.latest}:null,broad:z.broad?.supported?{distinct:z.broad.distinct,earliest:z.broad.earliest,median:z.broad.median,latest:z.broad.latest}:null});
   // Diagnostic only: repeated actually paid sample prior to earlier
   // positive effect. Do not assume waiting would be superior; dose matters.
   if(needed){
    const predecessor=episodes.filter(y=>same(scope(y.record),s)&&y.record.outputTarget===r.outputTarget&&y.record.sampledAt<dec.at&&y.record.ingestionId!==r.ingestionId).sort((a,b)=>b.record.sampledAt-a.record.sampledAt)[0];
    if(predecessor){
     const f=predecessor.actual.waves.filter(w=>w[need]==='easing'&&w.pain==='none'&&w.effect!=='discomfort').sort((a,b)=>a.recognizedAt-b.recognizedAt)[0];
     if(f&&f.recognizedAt>dec.at){const w=p.model.query({...q,sampledAt:predecessor.record.sampledAt,ingestionId:predecessor.record.ingestionId});repeat.push({actor:r.actor,target:r.outputTarget,need,earlier:predecessor.record.ingestionId,repeated:r.ingestionId,elapsed:dec.at-predecessor.record.sampledAt,priorLearnedReason:w.reason,forecast:w.forecast?{earliest:w.forecast.earliest,latest:w.forecast.latest}:null,actualEarlierReliefAt:f.recognizedAt,repeatDecisionAt:dec.at});}
    }
   }
  }
 }
 counters.localMAE=counters.localSupportedPositive?counters.absoluteErrorLocal/counters.localSupportedPositive:null;
 counters.globalMAEPaired=counters.globalPaired?counters.absoluteErrorGlobalPaired/counters.globalPaired:null;
 const row={seed:d.site.ecologySeed,rawSha256:d.rawSha256,counters,repeat,ledger};results.push(row);console.log(JSON.stringify({seed:row.seed,counters,repeat:repeat.length},null,2));
}
fs.writeFileSync(out,JSON.stringify(results,null,2)+'\n');
