// Compare earlier generic own delay, grouping its visible witnesses by
// source identity, and cue-specific timing learned from only FIRST actual
// outward relief events. Ground truth is read separately after prediction:
// actual peer's private event, paid sample/ingestion and visible receipt.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {appraiseVisibleDelayedRelief} from './host/visible-delayed-relief.mjs';
import {createOwnDelayedEffectMemory} from './host/own-delayed-effect.mjs';
const [out,...triples]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),scope=x=>Object.fromEntries(['actor','session','epoch','scene'].map(k=>[k,x[k]])),key=x=>JSON.stringify(x),results=[];
a.equal(triples.length%3,0);
for(let i=0;i<triples.length;i+=3){
 const d=read(triples[i]),p=JSON.parse(fs.readFileSync(triples[i+1])).out[0],verified=JSON.parse(fs.readFileSync(triples[i+2]));a.equal(d.rawSha256,verified.rawSha256);a.equal(d.chainReceipts.length,verified.verifiedBodyChains);a.equal(p.stats.seed,d.site.ecologySeed);
 const frames=new Map(d.frames.map(f=>[key([f.actor,f.t]),f])),life=new Map();for(const r of d.rows){const k=key([r.actorId,r.row.token.epoch]);if(!life.has(k))life.set(k,{session:r.row.token.session,first:r.t});}
 const scopeOf=f=>{const p=life.get(key([f.actor,f.epoch]));return p&&p.first<=f.t?{actor:f.actor,session:p.session,epoch:f.epoch,scene:f.scene}:null;};
 const training=[],witnesses=[],actors=new Set(d.decisions.map(x=>x.actor));
 for(const e of d.appraisalEvents.filter(x=>x.channel==='bodilyRelief')){
  const row=d.chainReceipts.find(y=>same(scope(y.record),scope(e))&&y.record.recognitionEvent===e.proof.recognitionEvent&&y.record.ingestionId===e.proof.ingestion&&y.record.recognizedAt===e.at);if(!row)continue;
  const r=row.record,c=d.contacts.find(x=>x.actorId===r.actor&&x.completion.token.session===r.session&&x.completion.token.epoch===r.epoch&&x.completion.eventId===r.firstEvent),output=c?.end.objects.find(o=>o.id===r.outputTarget);a.ok(output);
  const f=d.authenticBodyFeedback.find(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.authentic&&x.feedback.id===r.feedbackId&&x.feedback.actionId===r.secondEvent&&x.feedback.ingestionId===r.ingestionId);a.ok(f);
  training.push({scope:scope(r),t:row.t,feedbackTick:f.t,record:r,detail:output.appearance.details??null});
 }
 for(const w of d.expressionWitnesses){
  const f=frames.get(key([w.actor,w.t]))??d.frames.findLast(f=>f.actor===w.actor&&f.t<=w.t),s=f?scopeOf(f):null;if(!s)continue;
  if(!actors.has(w.peer)){witnesses.push({t:w.t,scope:s,w:{...s,identity:'witness:'+w.id,peer:w.peer,target:w.sourceTarget,cue:w.sourceCue,motor:'sample',at:w.at},audit:null});continue;}
  const receipt=d.rows.filter(x=>x.actorId===w.peer&&x.t===w.t&&x.row.kind==='completion'&&x.row.request?.type==='sample'&&x.row.request.targetId===w.sourceTarget&&x.row.result?.ok&&x.row.result.durationSeconds>0);a.equal(receipt.length,1,'visible actual paid sample witness');
  const rr=receipt[0];const local=[f,frames.get(key([w.actor,Math.ceil(w.t/15)*15]))],sampledVisible=local.some(x=>x?.awake&&x.epoch===s.epoch&&x.scene===s.scene&&x.peer?.id===w.peer);
  witnesses.push({t:w.t,scope:s,w:{...s,identity:'witness:'+w.id,peer:w.peer,target:w.sourceTarget,cue:w.sourceCue,motor:'sample',at:w.at},audit:{event:rr.row.eventId,ingestionId:rr.row.result.ingestionId,token:rr.row.token,sampledVisible}});
 }
 const state=new Map(),records=[],counts={};
 function count(k){counts[k]=(counts[k]??0)+1;}
 // Reconstructed actual pose audit guarantees own calibrated category
 // came only from visible numeric delta and earlier own evidence.
 for(const z of p.forecasts.filter(y=>y.prediction.category==='bodilyRelief')){
  const f=frames.get(key([z.actor,z.t])),s=scopeOf(f);a.ok(s);const k=key(s);let slot=state.get(k);
  if(!slot){slot={model:createOwnDelayedEffectMemory(s,(_,r)=>r),past:training.filter(y=>same(y.scope,s)).sort((a,b)=>a.record.recognitionEvent-b.record.recognitionEvent),i:0};state.set(k,slot);}
  while(slot.i<slot.past.length){const y=slot.past[slot.i];if(y.t>=z.t||y.feedbackTick>=z.t||y.record.recognizedAt>=z.at)break;a.ok(slot.model.receive({record:y.record,detail:y.detail}));slot.i++;}
  const ww=witnesses.filter(y=>same(y.scope,s)&&y.t<=z.t).slice(-64),q={...s,at:z.at,peer:z.peer,pose:z.prediction,channels:['hunger','thirst','energy'],sensorUncertainty:.25+1/60,witnesses:ww.map(x=>x.w)},result=appraiseVisibleDelayedRelief(s,q,slot.model);
  const groundEvent=z.ground&&z.categoryCorrect?d.appraisalEvents.find(e=>e.actor===z.peer&&e.channel==='bodilyRelief'&&e.event===z.ground.event&&e.at===z.ground.at):null;
  const actual=groundEvent&&d.chainReceipts.find(y=>same(scope(y.record),scope(groundEvent))&&y.record.recognitionEvent===groundEvent.proof.recognitionEvent&&y.record.ingestionId===groundEvent.proof.ingestion)?.record;
  const truth=actual?{target:actual.outputTarget,ingestionId:actual.ingestionId,secondEvent:actual.secondEvent,recognizedAt:actual.recognizedAt,sampledAt:actual.sampledAt,effect:actual.effect}:null;
  function coverage(low,high){
   const first=Math.ceil((z.at-high)*60/15-1e-8)*15,last=Math.floor((z.at-low)*60/15+1e-8)*15;let expected=0,visible=0;
   for(let j=first;j<=last;j+=15){expected++;const r=frames.get(key([s.actor,j]));if(r?.awake&&r.peer?.id===z.peer&&r.epoch===s.epoch&&r.scene===s.scene)visible++;}
   return {expected,visible,complete:expected>0&&first>=15&&visible===expected};
  }
  function validate(target,candidates,low,high){
   if(!target)return {proposed:false};
   const matches=candidates.map(w=>ww.find(y=>y.w.identity===w.identity&&y.w.target===w.target&&y.w.at===w.at)).filter(Boolean);
   a.equal(matches.length,candidates.length);
   const linked=truth?matches.some(w=>w.w.target===truth.target&&w.audit.token.actor===z.peer&&w.audit.event===truth.secondEvent&&w.audit.ingestionId===truth.ingestionId):null;
   return {proposed:true,target,identityCorrect:truth?target===truth.target:null,exactVisibleReceipt:truth?linked:null,coverage:coverage(low,high),matchingWitnesses:matches.map(x=>({id:x.w.identity,t:x.t,target:x.w.target,localVisibilitySample:x.audit.sampledVisible}))};
  }
  const baseline=z.hypothesis,candidates=baseline?.candidates??[],btargets=[...new Set(candidates.map(x=>x.sourceTarget))],oldCandidates=candidates.map(x=>({identity:x.identity,target:x.sourceTarget,at:x.at}));
  const old=validate(baseline?.reason==='tentative-visible-source'?btargets[0]:null,oldCandidates,baseline?.low,baseline?.high),grouped=validate(btargets.length===1?btargets[0]:null,oldCandidates,baseline?.low,baseline?.high);
  let local={proposed:false},strict={proposed:false};
  if(result.candidate){
   const c=result.candidate,w=c.witnesses,low=Math.min(...w.flatMap(x=>x.axes.map(a=>a.forecast.earliest-q.sensorUncertainty))),high=Math.max(...w.flatMap(x=>x.axes.map(a=>a.forecast.latest+q.sensorUncertainty)));
   local=validate(c.target,w,low,high);if(result.reason==='tentative-cue-delayed-visible-source')strict=local;
  }
  count(result.reason);
  records.push({actor:s.actor,peer:z.peer,t:z.t,at:z.at,poseCategoryCorrect:z.categoryCorrect,truth,old,grouped,local,strict,reason:result.reason,read:result});
 }
 const stats={};
 for(const kind of ['old','grouped','local','strict']){
  const v=records.map(x=>x[kind]).filter(x=>x.proposed);
  stats[kind]={proposals:v.length,identityCorrect:v.filter(x=>x.identityCorrect===true).length,identityWrong:v.filter(x=>x.identityCorrect===false).length,unknownGround:v.filter(x=>x.identityCorrect===null).length,exactVisibleReceipt:v.filter(x=>x.exactVisibleReceipt===true).length,identityCorrectWithoutExactReceipt:v.filter(x=>x.identityCorrect===true&&!x.exactVisibleReceipt).length,fullSampledCoverage:v.filter(x=>x.coverage.complete).length,fullCoverageExact:v.filter(x=>x.coverage.complete&&x.exactVisibleReceipt===true).length,fullCoverageWrong:v.filter(x=>x.coverage.complete&&x.identityCorrect===false).length};
 }
 const result={seed:d.site.ecologySeed,rawSha256:d.rawSha256,actualVisibleReliefMatches:records.length,actualPoseCorrect:records.filter(x=>x.poseCategoryCorrect===true).length,actualPoseWrong:records.filter(x=>x.poseCategoryCorrect===false).length,unknownGround:records.filter(x=>!x.truth).length,trainedOwnOutwardEvents:training.length,actualPaidVisibleWitnesses:witnesses.filter(x=>x.audit).length,otherCreatureWitnesses:witnesses.filter(x=>!x.audit).length,counts,stats,records};results.push(result);
 console.log(JSON.stringify({seed:result.seed,visibleRelief:result.actualVisibleReliefMatches,correctPose:result.actualPoseCorrect,unknownGround:result.unknownGround,trained:training.length,witnesses:witnesses.length,counts,stats},null,2));
}
fs.writeFileSync(out,JSON.stringify(results,null,2)+'\n');
