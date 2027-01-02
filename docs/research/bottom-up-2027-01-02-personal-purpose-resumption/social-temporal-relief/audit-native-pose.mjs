// Reconstruct ONLY the exact six-axis outward posture emitted by native
// physiology/appraisal. Verify historical recognizer output and own
// calibrations exactly before evaluating the generalized private recognizer.
// Private peer appraisal labels are used only after each prediction for
// independent ground truth; never passed to its memory.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createExpressionAssociation} from './host/expression-association.mjs';import {createOwnPoseContrast} from './host/own-pose-contrast.mjs';import {createOwnDelaySourceHypothesis} from './host/own-delay-source-hypothesis.mjs';
import {projectAppraisalPose,poseDelta,poseNorm,EXPRESSION_RULES} from './host/expression-pose.mjs';import {APPRAISAL_RULES} from './host/functional-appraisal.mjs';
const key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex'),categories=new Set(['bodilyRelief','bodilyConcern','predictionSurprise']),out=[];
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
for(const file of process.argv.slice(3)){
 const d=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))),frames=new Map(d.frames.map(f=>[key([f.actor,f.t]),f])),life=new Map(),models=new Map(),eventsByScope=new Map(),temporalByScope=new Map(),bodies=d.chainReceipts.map(x=>x.record);
 for(const x of d.rows){const k=key([x.actorId,x.row.token.epoch]),p=life.get(k);if(!p)life.set(k,{session:x.row.token.session,first:x.t});else eq(p.session,x.row.token.session);}
 const scopeOf=f=>{const p=life.get(key([f.actor,f.epoch]));return p&&p.first<=f.t?{actor:f.actor,session:p.session,epoch:f.epoch,scene:f.scene}:null;};
 const sk=s=>key([s.actor,s.session,s.epoch,s.scene]);
 for(const e of d.appraisalEvents){const k=sk(e);if(!eventsByScope.has(k))eventsByScope.set(k,[]);eventsByScope.get(k).push(e);}
 for(const e of d.appraisalEvents.filter(x=>['bodilyRelief','bodilyConcern'].includes(x.channel))){
  const x=bodies.find(r=>r.actor===e.actor&&r.session===e.session&&r.epoch===e.epoch&&r.scene===e.scene&&r.recognitionEvent===e.proof.recognitionEvent&&r.ingestionId===e.proof.ingestion);
  if(!x)continue;const k=sk(e);if(!temporalByScope.has(k))temporalByScope.set(k,[]);
  temporalByScope.get(k).push({type:'own',at:e.at,row:{actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene,identity:e.channel+':'+e.event,category:e.channel,sourceTarget:x.outputTarget,eventAt:x.sampledAt,observedAt:x.recognizedAt}});
 }
 for(const w of d.expressionWitnesses){
  const f=frames.get(key([w.actor,w.t]))??d.frames.findLast(f=>f.actor===w.actor&&f.t<=w.t),scope=f?scopeOf(f):null;if(!scope)continue;
  const k=sk(scope);if(!temporalByScope.has(k))temporalByScope.set(k,[]);
  temporalByScope.get(k).push({type:'witness',at:w.at,row:{...scope,identity:'witness:'+w.id,peer:w.peer,sourceTarget:w.sourceTarget,sourceCue:w.sourceCue,at:w.at}});
 }
 for(const v of temporalByScope.values())v.sort((a,b)=>a.at-b.at);
 const blank=()=>Object.fromEntries(Object.keys(APPRAISAL_RULES.halfLives).map(k=>[k,0]));
 function physicalPose(f){
  const s=scopeOf(f);if(!s)return null;const e=(eventsByScope.get(sk(s))??[]).findLast(x=>x.at<=f.at);
  const state=e?Object.fromEntries(Object.entries(APPRAISAL_RULES.halfLives).map(([k,h])=>[k,e.after[k]*2**(-(f.at-e.at)/h)])):blank();
  return projectAppraisalPose(state);
 }
 const oldObs=[],oldCal=[],newCal=[],liveObs=[],forecasts=[],counts={};const note=k=>{counts[k]=(counts[k]??0)+1;};
 for(const f of d.frames){
  const s=scopeOf(f);if(!s)continue;const k=sk(s);if(!models.has(k))models.set(k,{old:createExpressionAssociation(s,(_,r)=>r),model:createOwnPoseContrast(s,(_,r)=>r),temporal:createOwnDelaySourceHypothesis(s,(_,r)=>r,(_,r)=>r),temIndex:0,prev:null});
  const m=models.get(k),tem=temporalByScope.get(k)??[];
  while(m.temIndex<tem.length&&tem[m.temIndex].at<=f.at){const e=tem[m.temIndex++];const r=e.type==='own'?m.temporal.remember(e.row):m.temporal.observe(e.row);ok(r,'strictly prior own/witness event');}
  const peerFrame=f.peer?frames.get(key([f.peer.id,f.t])):null,cur={t:f.t,at:f.at,awake:f.awake,pose:physicalPose(f),peer:f.peer?.id??null,peerPose:peerFrame?.awake?physicalPose(peerFrame):null},prev=m.prev,contiguous=prev&&prev.t+15===cur.t&&prev.awake&&cur.awake;
  // This is the exact observed numeric peer vector (not the private state).
  if(contiguous&&cur.peer&&cur.peer===prev.peer&&cur.peerPose&&prev.peerPose){
   const delta=poseDelta(prev.peerPose,cur.peerPose),norm=poseNorm(delta);
   if(norm>=EXPRESSION_RULES.minDelta){
    const q={...s,peer:cur.peer,at:f.at,delta},baseline=m.old.interpret(q),test=m.model.interpret(q);
    oldObs.push({t:f.t,actor:f.actor,peer:cur.peer,result:baseline,norm});note(test.reason);
    // independent validation, never learner evidence of peer category
    const actual=peerFrame?scopeOf(peerFrame):null,peerEvents=actual?(eventsByScope.get(sk(actual))??[]).filter(e=>e.at>prev.at&&e.at<=f.at):[],ground=peerEvents.length===1?peerEvents[0]:null;
    if(test.reason==='tentative-own-pose-match'){
     const categoryCorrect=ground?ground.channel===test.category:null;
     const hypothesis=['bodilyRelief','bodilyConcern'].includes(test.category)?m.temporal.infer({...s,peer:cur.peer,at:f.at,category:test.category,provenance:test.reason}):null;
     let sourceValidation=null;
     liveObs.push({t:f.t,actor:f.actor,peer:cur.peer,result:test,norm,hypothesis});
     if(hypothesis?.reason==='tentative-visible-source'){
      const actualBody=ground&&ground.channel===test.category?bodies.find(x=>x.actor===ground.actor&&x.session===ground.session&&x.epoch===ground.epoch&&x.recognitionEvent===ground.proof.recognitionEvent&&x.ingestionId===ground.proof.ingestion):null;
      const candidate=hypothesis.candidates[0],observerPrior=bodies.filter(x=>x.actor===s.actor&&x.session===s.session&&x.epoch===s.epoch&&x.outputCue===candidate.sourceCue&&x.recognizedAt<f.at);
      // Conservative sampled visibility coverage: any absent peer frame
      // within the entire feasible earlier cause window defeats attribution.
      // This cannot certify every action between samples.
      const first=Math.ceil((f.at-hypothesis.high)*60/15-1e-8)*15,last=Math.floor((f.at-hypothesis.low)*60/15+1e-8)*15;
      let expected=0,visible=0;for(let tt=first;tt<=last;tt+=15){expected++;const z=frames.get(key([f.actor,tt]));if(z?.awake&&z.peer?.id===cur.peer&&z.epoch===f.epoch&&z.scene===f.scene)visible++;}
      const coverage=expected>0&&first>=15&&visible===expected;
      // Witness time is the observer's local clock; peer's receipt time
      // can differ by a fixed-step update order. Validate exact same native
      // completion tick, actor, source, action event and ingestion identity
      // instead of widening a temporal tolerance after seeing the result.
      const observed=d.expressionWitnesses.filter(w=>w.actor===s.actor&&w.peer===candidate.peer&&w.sourceTarget===candidate.sourceTarget&&w.sourceCue===candidate.sourceCue&&w.at===candidate.at&&'witness:'+w.id===candidate.identity);
      const linkedReceipt=actualBody&&observed.length===1?d.rows.filter(z=>z.actorId===cur.peer&&z.t===observed[0].t&&z.row.kind==='completion'&&z.row.request?.type==='sample'&&z.row.request.targetId===candidate.sourceTarget&&z.row.eventId===actualBody.secondEvent&&z.row.result?.ok===true&&z.row.result.ingestionId===actualBody.ingestionId&&z.row.end.at===actualBody.sampledAt):[];
      if(actualBody)ok(observed.length===1,'unique actual observer witness');
      sourceValidation={ground:actualBody?{target:actualBody.outputTarget,sampledAt:actualBody.sampledAt,effect:actualBody.effect,recognizedAt:actualBody.recognizedAt,event:actualBody.secondEvent,ingestionId:actualBody.ingestionId}:null,correct:actualBody?candidate.sourceTarget===actualBody.outputTarget&&linkedReceipt.length===1:null,exactReceiptTick:linkedReceipt.length===1?linkedReceipt[0].t:null,observerClockOffset:actualBody?candidate.at-actualBody.sampledAt:null,priorOwnBenefit:observerPrior.some(x=>x.effect==='sustained'),priorOwnAdverse:observerPrior.some(x=>x.effect==='discomfort'),sampledPeerCoverage:{expected,visible,complete:coverage}};
     }
     forecasts.push({t:f.t,at:f.at,actor:f.actor,peer:cur.peer,prediction:test,baseline,categoryCorrect,ground:ground?{channel:ground.channel,event:ground.event,at:ground.at}:null,hypothesis,sourceValidation});
    }else liveObs.push({t:f.t,actor:f.actor,peer:cur.peer,result:test,norm,hypothesis:null});
   }
  }
  const changes=(eventsByScope.get(k)??[]).filter(e=>e.at>(prev?.at??-1)&&e.at<=f.at);
  if(contiguous&&prev.pose&&cur.pose&&changes.length===1&&categories.has(changes[0].channel)){
   const e=changes[0],delta=poseDelta(prev.pose,cur.pose),r={...s,at:f.at,identity:e.event,category:e.channel,delta};
   const old=m.old.remember(r),new0=m.model.remember(r);
   if(old)oldCal.push({actor:f.actor,t:f.t,category:old.category,identity:old.identity,norm:poseNorm(delta)});
   if(new0)newCal.push({actor:f.actor,t:f.t,category:new0.category,identity:new0.identity,norm:poseNorm(delta)});
  }
  m.prev=cur;
 }
 eq(oldObs,d.expressionObservations.map(({hypothesis,...x})=>x),'exact previous visible recognizer output');
 eq(oldCal,d.expressionCalibrations,'exact previous own pose calibration');
 if(d.contrastObservations){eq(liveObs,d.contrastObservations,'all actual live generalized observations');eq(newCal,d.contrastCalibrations,'all actual live private contrast calibrations');}
 const src=forecasts.filter(x=>x.sourceValidation),body=forecasts.filter(x=>['bodilyRelief','bodilyConcern'].includes(x.prediction.category));
 const stats={seed:d.site.ecologySeed,arm:d.goalArm??d.residueArm,seconds:d.seconds,oldObservations:oldObs.length,oldCalibrations:oldCal.length,oldMatches:oldObs.filter(x=>x.result.reason==='tentative-own-pose-match').length,newCalibrations:newCal.length,counts,classified:forecasts.length,correct:forecasts.filter(x=>x.categoryCorrect===true).length,wrong:forecasts.filter(x=>x.categoryCorrect===false).length,uncertain:forecasts.filter(x=>x.categoryCorrect===null).length,bodyMatches:body.length,bodyCorrect:body.filter(x=>x.categoryCorrect===true).length,bodyWrong:body.filter(x=>x.categoryCorrect===false).length,bodyUncertain:body.filter(x=>x.categoryCorrect===null).length,bodySourceHypotheses:src.length,sourceCorrect:src.filter(x=>x.sourceValidation.correct===true).length,sourceWrong:src.filter(x=>x.sourceValidation.correct===false).length,sourceUncertain:src.filter(x=>x.sourceValidation.correct===null).length,correctSourceWithoutOwnBenefit:src.filter(x=>x.sourceValidation.correct===true&&!x.sourceValidation.priorOwnBenefit).length,coverageQualified:src.filter(x=>x.sourceValidation.sampledPeerCoverage.complete).length,coverageCorrect:src.filter(x=>x.sourceValidation.sampledPeerCoverage.complete&&x.sourceValidation.correct===true).length,coverageWrong:src.filter(x=>x.sourceValidation.sampledPeerCoverage.complete&&x.sourceValidation.correct===false).length,actualLive:d.contrastObservations!==undefined};
 out.push({stats,forecastHash:hash(forecasts),forecasts});console.log(JSON.stringify(stats));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,out},null,2)+'\n');
