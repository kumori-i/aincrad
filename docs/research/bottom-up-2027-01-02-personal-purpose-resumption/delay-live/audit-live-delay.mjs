// Exact replay of the live read-only paid-sample timing port.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createOwnDelayedEffectMemory} from './host/own-delayed-effect.mjs';
import {relevantNeeds} from '../../../../dna/experimental/body-relevance.mjs';
const [out,trace,personal]=process.argv.slice(2),d=JSON.parse(zlib.gunzipSync(fs.readFileSync(trace))),priorAudit=JSON.parse(fs.readFileSync(personal)),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),cue=o=>JSON.stringify(['shape','color','texture'].map(k=>o.appearance?.[k])),ports=new Map(),counts={},details=[];let checks=0;
function eq(x,y,msg){a.deepEqual(x,y,msg);checks++}function ok(x,msg){a.ok(x,msg);checks++}
eq(d.rawSha256,priorAudit.rawSha256);eq(d.chainReceipts.length,priorAudit.verifiedBodyChains);
const scope=r=>Object.fromEntries(['actor','session','epoch','scene'].map(k=>[k,r[k]]));
function port(s){const k=JSON.stringify(s),old=ports.get(s.actor);if(old?.k===k)return old.model;if(old)old.model.close();const model=createOwnDelayedEffectMemory(s,(_,x)=>x);ports.set(s.actor,{k,model});return model;}
const streams=[...d.delayQueries.map(x=>({kind:'query',x})),...d.delayTraining.map(x=>({kind:'train',x}))].sort((a,b)=>a.x.t-b.x.t||(a.kind===b.kind?0:a.kind==='query'?-1:1));
const performance={queries:0,supported:0,supportedLaterPositive:0,windowCovers:0,localError:0,globalError:0,pairedGlobal:0,currentlyNeeded:0,currentlyNeededWithLaterPositive:0,pendingReads:0,pendingBeforeWindow:0,pendingWithinWindow:0,pendingOutsideWindow:0};
for(const {x,kind} of streams){
 const m=port(x.scope);
 if(kind==='train'){
  const r=x.e.record,chain=d.chainReceipts.find(y=>y.t===x.t&&same(y.record,r));ok(chain,'actual authenticated native own chain');eq(scope(r),x.scope);
  const sample=d.metabolicReceipts.find(y=>y.actor===r.actor&&y.event===r.secondEvent&&y.receipt.token.session===r.session&&y.receipt.token.epoch===r.epoch&&y.request.targetId===r.outputTarget&&y.receipt.result.ingestionId===r.ingestionId&&y.receipt.result.ok&&y.receipt.result.durationSeconds>0);ok(sample);
  const req=d.rows.find(y=>y.row.kind==='request'&&same(y.row.token,sample.receipt.token)),query=d.delayQueries.find(y=>y.actor===r.actor&&y.t===req?.t&&y.scope.session===r.session&&y.scope.epoch===r.epoch&&y.target===r.outputTarget);ok(req&&query&&query.t<x.t);eq(query.cue,r.outputCue);eq(query.detail,x.e.detail);
  const f=d.authenticBodyFeedback.find(y=>y.t<=x.t&&y.actor===r.actor&&y.epoch===r.epoch&&y.authentic&&y.feedback.id===r.feedbackId&&y.feedback.ingestionId===r.ingestionId&&y.feedback.actionId===r.secondEvent);ok(f);for(const k of ['effect','hunger','thirst','energy','pain'])eq(f.feedback[k],r[k]);
  eq(m.receive(x.e),x.accepted,'exact live received wave');
 }else{
  const dec=d.decisions.find(y=>y.actor===x.actor&&y.epoch===x.scope.epoch&&y.t===x.t),snap=d.goalSnapshots.find(y=>y.actor===x.actor&&y.epoch===x.scope.epoch&&y.scene===x.scope.scene&&y.t===x.t&&y.phase==='decision');
  ok(dec&&snap&&same(dec.action,x.action)&&dec.action.type==='sample'&&x.action.targetId===x.target&&snap.inventory.includes(x.target));eq(dec.at,x.at);eq(snap.body,x.body);eq(x.view.inventory,snap.inventory);const o=x.view.objects.find(y=>y.id===x.target&&y.scene===x.scope.scene);ok(o&&cue(o)===x.cue);eq(o.appearance.details??null,x.detail);
  const paid=d.metabolicReceipts.find(y=>y.actor===x.actor&&same(y.request,x.action)&&y.receipt.token.session===x.scope.session&&y.receipt.token.epoch===x.scope.epoch&&d.rows.some(r=>r.t===x.t&&r.row.kind==='request'&&same(r.row.token,y.receipt.token)));
  const future=paid?d.chainReceipts.filter(y=>y.record.actor===x.actor&&y.record.session===x.scope.session&&y.record.epoch===x.scope.epoch&&y.record.ingestionId===paid.receipt.result.ingestionId):[];
  for(const f of x.forecasts){
   const q={...x.scope,at:x.at,target:x.target,cue:x.cue,detail:x.detail,motor:x.action.type,need:f.q.need};eq(f.q,q);const z=m.query(q);eq(z,f.result,'exact live prior-only timing read');performance.queries++;counts[z.reason]=(counts[z.reason]??0)+1;
   const needed=relevantNeeds(x.body).includes(q.need);if(needed)performance.currentlyNeeded++;
   if(z.forecast){performance.supported++;const actual=future.filter(y=>y.record[q.need]==='easing'&&y.record.pain==='none'&&y.record.effect!=='discomfort').sort((a,b)=>a.record.recognizedAt-b.record.recognizedAt)[0];if(actual&&!future.some(y=>y.record.effect==='discomfort'||y.record.pain!=='none')){
     const delay=actual.record.recognizedAt-actual.record.sampledAt,cover=z.forecast.earliest-1e-6<=delay&&delay<=z.forecast.latest+1e-6;performance.supportedLaterPositive++;performance.windowCovers+=Number(cover);performance.localError+=Math.abs(delay-z.forecast.median);
     if(z.broad?.supported){performance.pairedGlobal++;performance.globalError+=Math.abs(delay-z.broad.median);}
     if(needed)performance.currentlyNeededWithLaterPositive++;
   }}
   if(f.pendingQuery){
    const b=f.pendingQuery,earlier=d.metabolicReceipts.find(y=>y.actor===x.actor&&y.t<x.t&&y.request.targetId===x.target&&y.receipt.result.ingestionId===b.ingestionId&&y.receipt.end.at===b.sampledAt&&y.receipt.result.ok&&y.receipt.result.durationSeconds>0);ok(earlier);eq(m.query(b),f.pending,'exact live pending timing read');performance.pendingReads++;if(f.pending.reason==='before-earlier-observed-window')performance.pendingBeforeWindow++;if(f.pending.reason==='within-earlier-observed-window')performance.pendingWithinWindow++;if(f.pending.reason==='outside-observed-window-uncertain')performance.pendingOutsideWindow++;
   }else eq(f.pending,null);
   details.push({actor:x.actor,t:x.t,at:x.at,target:x.target,need:q.need,reason:z.reason,pending:f.pending?.reason??null,needed});
  }
 }
}
eq(d.delayQueries.length+d.delaySkipped.filter(x=>x.kind==='sample-choice').length,d.decisions.filter(y=>y.action.type==='sample').length,'sample decision accounting');
eq(d.delayTraining.length+d.delaySkipped.filter(x=>x.kind==='body-wave').length,d.chainReceipts.length,'body feedback accounting');
eq(d.proofDiagnostics,[]);
const result={seed:d.site.ecologySeed,rawSha256:d.rawSha256,checks,sampleChoices:d.delayQueries.length,training:d.delayTraining.length,skipped:d.delaySkipped,counts,performance,details};fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({seed:result.seed,checks,sampleChoices:result.sampleChoices,training:result.training,skipped:result.skipped.length,counts,performance},null,2));
