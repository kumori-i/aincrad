import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {projectAppraisalPose,poseDelta,poseNorm,EXPRESSION_RULES as R} from './expression-pose.mjs';
import {createExpressionAssociation} from './expression-association.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const j=read('../native-appraisal-live/unified-unified-shadow-0.json'),proof=read('../native-appraisal-live/appraisal-live-results.json');
const events=j.appraisalEvents.slice().sort((a,b)=>a.at-b.at||a.actor.localeCompare(b.actor)||a.channel.localeCompare(b.channel)||a.event.localeCompare(b.event));
a.equal(hash(events),proof.eventHash);a.equal(j.seconds,480);a.equal(j.proofDiagnostics.length,0);
const half={predictionSurprise:20,controlDiscrepancy:15,bodilyRelief:60,bodilyConcern:60},blank=Object.fromEntries(Object.keys(half).map(k=>[k,0])),allowed=new Set(['bodilyRelief','bodilyConcern','predictionSurprise']);
const actors=['mira','aster'],framesBy=new Map(),models=new Map(),modelScopes=new Map(),stats={},reports=[],ownCalibration=[],byActor={};let checks=3;
for(const actor of actors){
 const fs0=j.frames.filter(f=>f.actor===actor).sort((a,b)=>a.t-b.t),rs=events.filter(e=>e.actor===actor),sessions=[...new Set(rs.map(e=>e.session))],epochs=[...new Set(fs0.map(f=>f.epoch))],scenes=[...new Set(fs0.map(f=>f.scene))];
 a.equal(sessions.length,1);a.equal(epochs.length,1);a.equal(scenes.length,1);checks+=3;
 const scope={actor,session:sessions[0],epoch:epochs[0],scene:scenes[0]},model=createExpressionAssociation(scope,(_,r)=>r);
 modelScopes.set(actor,scope);models.set(actor,model);byActor[actor]={};const map=new Map();framesBy.set(actor,map);
 let i=0,lastEvent=null,prev=null;
 for(const f of fs0){
  const newEvents=[];while(i<rs.length&&rs[i].at<=f.at){lastEvent=rs[i++];newEvents.push(lastEvent);}
  const v=lastEvent?Object.fromEntries(Object.keys(half).map(k=>[k,lastEvent.after[k]*2**(-(f.at-lastEvent.at)/half[k])])):blank;
  const pose=projectAppraisalPose(v);a(pose);checks++;
  const contiguous=prev&&prev.f.t+15===f.t&&prev.f.awake&&f.awake&&prev.f.epoch===f.epoch&&prev.f.scene===f.scene;
  const row={f,pose,delta:contiguous?poseDelta(prev.pose,pose):null,changes:contiguous?newEvents:[],contiguous:!!contiguous};map.set(f.t,row);prev=row;
 }
}
// Each tick: predictions come before any same-tick personal calibration.
const ticks=[...new Set(j.frames.map(f=>f.t))].sort((a,b)=>a-b);
for(const t of ticks){
 for(const actor of actors){
  const map=framesBy.get(actor),row=map.get(t),pre=map.get(t-15),model=models.get(actor),s=modelScopes.get(actor),counts=byActor[actor];if(!row||!pre||!row.contiguous||!row.f.peer||row.f.peer.id!==pre.f.peer?.id)continue;
  const peer=row.f.peer.id,other=framesBy.get(peer)?.get(t),otherPrev=framesBy.get(peer)?.get(t-15);
  if(!other||!otherPrev||!other.contiguous)continue;
  const delta=poseDelta(otherPrev.pose,other.pose);if(!delta||poseNorm(delta)<R.minDelta)continue;
  const q={...s,peer,at:row.f.at,delta},z=model.interpret(q),masked=model.interpret({...q,delta:[0,0,0,0,0,0]});a.notEqual(masked.reason,'tentative-own-pose-match');checks++;
  const blank=createExpressionAssociation(s,(_,x)=>x);a.notEqual(blank.interpret(q).reason,'tentative-own-pose-match');checks++;
  // Validation only after prediction; never provided to the observer.
  const labels=other.changes.length===1&&allowed.has(other.changes[0].channel)?other.changes[0].channel:'mixed-or-unknown';
  inc(counts,'visible-pose-change');inc(counts,'actual:'+labels);inc(counts,'prediction:'+z.reason);
  if(z.reason==='tentative-own-pose-match'){a(z.ownAt<q.at);checks++;inc(counts,z.category===labels?'verified-match':'wrong-or-unqualified-match');}
  if(labels==='bodilyConcern'){inc(counts,'concern:'+z.reason);}
  if(labels==='bodilyConcern'||z.reason==='tentative-own-pose-match')reports.push({t,actor,peer,actual:labels,result:z,deltaNorm:poseNorm(delta),ownCalibration:model.inspect().map(e=>({category:e.category,identity:e.identity,at:e.at})),validation:other.changes.map(e=>({channel:e.channel,event:e.event,at:e.at}))});
 }
 for(const actor of actors){
  const row=framesBy.get(actor).get(t),model=models.get(actor),s=modelScopes.get(actor),counts=byActor[actor];if(!row?.contiguous||!row.delta)continue;
  if(row.changes.length!==1||!allowed.has(row.changes[0].channel)||poseNorm(row.delta)<R.minDelta)continue;
  const e=row.changes[0],r=model.remember({...s,category:e.channel,identity:e.event,at:row.f.at,delta:row.delta});
  if(r){inc(counts,'own:'+r.category);ownCalibration.push({actor,t,category:r.category,identity:r.identity,norm:poseNorm(row.delta)});}
 }
}
for(const c of Object.values(byActor))for(const [k,v] of Object.entries(c))inc(stats,k,v);
const result={checks,stats,byActor,ownCalibration,reports,actualConcernEvents:events.filter(e=>e.channel==='bodilyConcern').map(e=>({actor:e.actor,at:e.at,identity:e.event}))};
fs.writeFileSync('expression-results.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({checks,stats,byActor,concernReports:reports.filter(r=>r.actual==='bodilyConcern').map(r=>({t:r.t,actor:r.actor,peer:r.peer,result:r.result,deltaNorm:r.deltaNorm}))},null,2));
