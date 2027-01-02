// Pure prior-only direct paid sample timing calibration. An exact earlier
// acquisition chain is unnecessary for timing the individual's OWN paid
// held-output sample and recognized bodily consequence. No peer data.
// Unrecognized previous effects are right-censored, not failed ingestion.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createOwnTimeToEffect} from './host/own-time-to-effect.mjs';
import {relevantNeeds} from '../../../../dna/experimental/body-relevance.mjs';
const [out,...files]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),key=x=>JSON.stringify(x),channels=['hunger','thirst','energy'],horizons=[30,60,120,240],reports=[];
for(const file of files){
 const d=read(file),samples=[],unknown=[],byToken=new Map();let checks=0;
 const eq=(x,y,msg)=>{a.deepEqual(x,y,msg);checks++;},ok=(x,msg)=>{a.ok(x,msg);checks++;};
 for(const x of d.rows){const k=key(x.row.token);if(!byToken.has(k))byToken.set(k,[]);byToken.get(k).push(x);}
 for(const r of d.metabolicReceipts.filter(x=>x.request.type==='sample'&&x.receipt.result.ok&&x.receipt.result.durationSeconds>0&&x.receipt.result.ingestionId)){
  const rows=byToken.get(key(r.receipt.token)),req=rows?.find(x=>x.row.kind==='request'),b=rows?.find(x=>x.row.kind==='dispatch-return'),c=rows?.find(x=>x.row.kind==='completion'&&x.row.eventId===r.event);ok(req&&b&&c&&b.row.admitted&&!b.row.threw&&same(b.row.normalizedRequest,r.request)&&same(c.row,r.receipt)&&r.receipt.link==='exact-active-or-synchronous-request'&&r.receipt.result.durationSeconds<=r.receipt.end.at-req.row.start.at+1e-8,'native actual own paid sample');eq(c.t,r.t);
  const q=d.delayQueries.find(x=>x.actor===r.actor&&x.scope.session===r.receipt.token.session&&x.scope.epoch===r.receipt.token.epoch&&x.t===req.t&&x.target===r.request.targetId);if(!q){unknown.push({actor:r.actor,ingestion:r.receipt.result.ingestionId,reason:'no-visible-own-sample-query'});continue;}
  const snap=d.goalSnapshots.find(x=>x.actor===r.actor&&x.epoch===q.scope.epoch&&x.scene===q.scope.scene&&x.phase==='decision'&&x.t===q.t&&same(x.action,r.request));ok(snap&&snap.inventory.includes(q.target));eq(snap.body,q.body);eq(snap.at,q.at);
  const evidence={...q.scope,identity:r.receipt.result.ingestionId,target:q.target,cue:q.cue,detail:q.detail,motor:r.request.type,receipt:key([r.receipt.token,r.event]),startedAt:req.row.start.at,paidAt:r.receipt.end.at,paid:r.receipt.result.durationSeconds};
  const feedback=d.authenticBodyFeedback.filter(x=>x.authentic&&x.actor===r.actor&&x.epoch===q.scope.epoch&&x.feedback.ingestionId===evidence.identity&&x.feedback.actionId===r.event&&x.feedback.objectId===q.target&&x.feedback.at>evidence.paidAt&&x.t>=r.t);
  const effects=feedback.map(x=>({t:x.t,row:{...q.scope,identity:evidence.identity,event:x.feedback.id,at:x.feedback.at,positive:channels.filter(k=>x.feedback[k]==='easing'),adverse:x.feedback.effect==='discomfort'||x.feedback.pain!=='none'}}));
  samples.push({q,t:r.t,evidence,effects,recognizedChain:d.chainReceipts.some(y=>y.record.actor===r.actor&&y.record.session===q.scope.session&&y.record.epoch===q.scope.epoch&&y.record.ingestionId===evidence.identity)});
 }
 const states=new Map(),stream=[],stats={paidSamples:samples.length+unknown.length,registered:samples.length,unverifiedVisibility:unknown.length,withFeedback:samples.filter(x=>x.effects.length).length,withChain:samples.filter(x=>x.recognizedChain).length,directFeedbackWithoutChain:samples.filter(x=>x.effects.length&&!x.recognizedChain).length,noFeedbackByEnd:samples.filter(x=>!x.effects.length).length,novelSampleDecisions:0,eligibleScores:0,localSupported:0,paired:0,localBrierSum:0,globalBrierSum:0,positiveOnlyPaired:0,positiveOnlyBrierSum:0,localAgainstPositiveOnlySum:0,needPaired:0,needLocalSum:0,needGlobalSum:0,censoredEvaluation:0},ledger=[];
 const byHorizon=Object.fromEntries(horizons.map(h=>[h,{paired:0,local:0,global:0,localAgainstPositiveOnly:0,positiveOnly:0,positiveOnlyPaired:0,actualPositive:0}]));
 for(const x of samples){stream.push({kind:'query',t:x.q.t,x},{kind:'register',t:x.t,x});for(const f of x.effects)stream.push({kind:'feedback',t:f.t,x,f});}
 stream.sort((x,y)=>x.t-y.t||({query:0,register:1,feedback:2}[x.kind]-{query:0,register:1,feedback:2}[y.kind]));
 function port(s){const k=key(s);if(!states.has(k))states.set(k,{model:createOwnTimeToEffect(s,channels,(_,x)=>x,(_,x)=>x),targets:new Set()});return states.get(k);}
 // Comparison ignoring pending/censored earlier episodes entirely:
 // equal weight per distinct observed prior output identity.
 function positiveOnly(model,q,detail){
  const groups=new Map();for(const [_,r] of model.inspect()){
   if(r.target===q.target||r.motor!==q.motor||r.cue!==q.cue||detail&&r.detail!==q.detail||r.paidAt>=q.at||r.waves.some(x=>x.at<q.at&&x.adverse))continue;
   const w=r.waves.find(x=>x.at<q.at&&x.positive.includes(q.channel)&&!x.adverse);if(!w)continue;
   if(!groups.has(r.target))groups.set(r.target,[]);groups.get(r.target).push(w.at-r.paidAt);
  }
  return groups.size>=2?{p:[...groups.values()].reduce((s,v)=>s+v.filter(x=>x<=q.horizon+1e-6).length/v.length,0)/groups.size,count:groups.size}:null;
 }
 for(const row of stream){
  const x=row.x,s=x.q.scope,p=port(s);
  if(row.kind==='register'){ok(p.model.register(x.evidence),'native direct registration');p.targets.add(x.q.target);continue;}
  if(row.kind==='feedback'){ok(p.model.observe(row.f.row),'exact own recognized feedback');continue;}
  const novel=!p.targets.has(x.q.target);if(novel)stats.novelSampleDecisions++;
  const needs=relevantNeeds(x.q.body);
  for(const ch of channels)for(const h of horizons){
   // Score an observable-by-time event only if entire future evaluation
   // horizon was observed. Unknown after life horizon stays censored.
   if(x.evidence.paidAt+h>d.seconds+1e-6){stats.censoredEvaluation++;continue;}
   stats.eligibleScores++;const q={...s,at:x.q.at,target:x.q.target,cue:x.q.cue,detail:x.q.detail,motor:x.q.action.type,channel:ch,horizon:h},z=p.model.query(q);
   const label=Number(x.effects.some(f=>f.row.at-x.evidence.paidAt<=h+1e-6&&f.row.positive.includes(ch)&&!f.row.adverse)),local=z.selected==='detail'?z.detail:z.selected==='coarse'?z.coarse:null;
   if(z.reason!=='own-adverse-or-older-adverse-unresolved'&&local?.supported){stats.localSupported++;if(z.broad.supported){
    const a=(local.probability-label)**2,b=(z.broad.probability-label)**2,K=byHorizon[h];stats.paired++;stats.localBrierSum+=a;stats.globalBrierSum+=b;K.paired++;K.local+=a;K.global+=b;K.actualPositive+=label;if(needs.includes(ch)){stats.needPaired++;stats.needLocalSum+=a;stats.needGlobalSum+=b;}
    const positiveResult=positiveOnly(p.model,q,z.selected==='detail'),positive=positiveResult?.p??null;if(positive!==null){stats.positiveOnlyPaired++;stats.positiveOnlyBrierSum+=(positive-label)**2;stats.localAgainstPositiveOnlySum+=a;K.positiveOnlyPaired++;K.positiveOnly+=(positive-label)**2;K.localAgainstPositiveOnly+=a;}
    ledger.push({scope:s,actor:s.actor,at:q.at,t:x.q.t,completionTick:x.t,novel,paidAt:x.evidence.paidAt,receipt:x.evidence.receipt,representation:z.selected,positiveOnlyDistinct:positiveResult?.count??0,target:q.target,channel:ch,horizon:h,currentNeed:needs.includes(ch),actualRecognizedByHorizon:!!label,local:local.probability,global:z.broad.probability,positiveOnly:positive,localDistinct:local.distinct,priorCensored:local.censored,priorObserved:local.observed});
   }}
  }
 }
 stats.localBrier=stats.paired?stats.localBrierSum/stats.paired:null;stats.globalBrier=stats.paired?stats.globalBrierSum/stats.paired:null;stats.positiveOnlyBrier=stats.positiveOnlyPaired?stats.positiveOnlyBrierSum/stats.positiveOnlyPaired:null;stats.localAgainstPositiveOnly=stats.positiveOnlyPaired?stats.localAgainstPositiveOnlySum/stats.positiveOnlyPaired:null;
 const report={seed:d.site.ecologySeed,rawSha256:d.rawSha256,checks,stats,byHorizon,unknown,ledger};reports.push(report);console.log(JSON.stringify({seed:report.seed,checks,stats,byHorizon},null,2));
}
fs.writeFileSync(out,JSON.stringify(reports,null,2)+'\n');
