// Read-only replay of a peer's *visible* expression and previously witnessed
// consumption using earlier own delay evidence. Peer private receipts enter
// only independent post-prediction validation, never the learner.
import fs from 'node:fs';import a from 'node:assert/strict';import {createOwnDelaySourceHypothesis} from './own-delay-source-hypothesis.mjs';
const key=x=>JSON.stringify(x),outputs=[];let checks=0;
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),frames=new Map(d.frames.map(f=>[key([f.actor,f.t]),f])),scopes=new Map(),events=[],scopeByActor=new Map();
 for(const r of d.rows){const token=r.row.token;if(!token)continue;const k=key([r.actorId,token.epoch]);if(!scopeByActor.has(k))scopeByActor.set(k,token.session);else a.equal(scopeByActor.get(k),token.session);}
 const scopeFrom=(actor,t)=>{const f=frames.get(key([actor,t]))??d.frames.findLast(x=>x.actor===actor&&x.t<=t);if(!f)return null;const session=scopeByActor.get(key([actor,f.epoch]));return session?{actor,session,epoch:f.epoch,scene:f.scene}:null;};
 const bodies=d.chainReceipts.map(x=>x.record);
 for(const e of d.appraisalEvents.filter(r=>['bodilyRelief','bodilyConcern'].includes(r.channel))){
  const r=bodies.find(x=>x.actor===e.actor&&x.session===e.session&&x.epoch===e.epoch&&x.scene===e.scene&&x.recognitionEvent===e.proof.recognitionEvent&&x.ingestionId===e.proof.ingestion);
  if(!r)continue;events.push({type:'own',at:e.at,t:Math.round(e.at*60),row:{actor:e.actor,session:e.session,epoch:e.epoch,scene:e.scene,identity:e.channel+':'+e.event,category:e.channel,sourceTarget:r.outputTarget,eventAt:r.sampledAt,observedAt:r.recognizedAt}});
 }
 for(const w of d.expressionWitnesses){const scope=scopeFrom(w.actor,w.t);if(!scope)continue;events.push({type:'witness',at:w.at,t:w.t,row:{...scope,identity:'witness:'+w.id,peer:w.peer,sourceTarget:w.sourceTarget,sourceCue:w.sourceCue,at:w.at}});}
 let bodyPoseMatches=0;const counts={},no=k=>{counts[k]=(counts[k]??0)+1;};
 for(const o of d.expressionObservations){
  if(o.result.reason!=='tentative-own-pose-match'||!['bodilyRelief','bodilyConcern'].includes(o.result.category)){no(o.result.reason==='tentative-own-pose-match'?'nonbody-pose-match':o.result.reason);continue;}
  const scope=scopeFrom(o.actor,o.t),frame=frames.get(key([o.actor,o.t]));if(!scope||!frame)continue;
  bodyPoseMatches++;events.push({type:'query',at:frame.at,t:o.t,row:{...scope,peer:o.peer,at:frame.at,category:o.result.category,provenance:o.result.reason}});
 }
 // Queries before same-time own or witnessed evidence.
 events.sort((a,b)=>a.at-b.at||(a.type===b.type?0:a.type==='query'?-1:b.type==='query'?1:a.type==='own'?-1:1));
 const hypotheses=[];
 for(const ev of events){
  const r=ev.row,s={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene},k=key(s);if(!scopes.has(k))scopes.set(k,createOwnDelaySourceHypothesis(s,(_,x)=>x,(_,x)=>x));const m=scopes.get(k);
  if(ev.type==='own'){a.ok(m.remember(r));checks++;continue;}if(ev.type==='witness'){a.ok(m.observe(r));checks++;continue;}
  const v=m.infer(r);a.equal(v.guaranteed,false);checks++;no(v.reason);
  if(v.reason!=='tentative-visible-source')continue;
  const prev=frames.get(key([r.actor,ev.t-15]));const candidate=v.candidates[0];
  const actualChanges=d.appraisalEvents.filter(p=>p.actor===r.peer&&p.scene===r.scene&&p.at>(prev?.at??r.at-.25)&&p.at<=r.at);
  let actual=null,classification='uncertain-peer-ground-truth';
  if(actualChanges.length===1&&actualChanges[0].channel===r.category){
   const z=actualChanges[0],x=bodies.find(q=>q.actor===r.peer&&q.session===z.session&&q.epoch===z.epoch&&q.recognitionEvent===z.proof.recognitionEvent&&q.ingestionId===z.proof.ingestion);
   if(x){actual={source:x.outputTarget,sampledAt:x.sampledAt,recognizedAt:x.recognizedAt,effect:x.effect,category:z.channel};classification=candidate.sourceTarget===x.outputTarget&&Math.abs(candidate.at-x.sampledAt)<1e-8?'correct-visible-consumption':'wrong-visible-consumption';}
  }
  // Does observer lack prior own positive bodily outcome for this cue?
  const earlierOwn=bodies.filter(x=>x.actor===r.actor&&x.session===r.session&&x.epoch===r.epoch&&x.scene===r.scene&&x.outputCue===candidate.sourceCue&&x.recognizedAt<r.at);
  hypotheses.push({observer:r.actor,peer:r.peer,t:ev.t,at:r.at,category:r.category,candidate,classification,actual,priorOwnCueBenefit:earlierOwn.some(x=>x.effect==='sustained'),priorOwnCueAdverse:earlierOwn.some(x=>x.effect==='discomfort')});
 }
 const ownEvidence=events.filter(x=>x.type==='own'),wits=events.filter(x=>x.type==='witness');
 outputs.push({seed:d.site.ecologySeed,arm:d.goalArm??d.residueArm,seconds:d.seconds,ownRelief:ownEvidence.filter(x=>x.row.category==='bodilyRelief').length,ownConcern:ownEvidence.filter(x=>x.row.category==='bodilyConcern').length,witnesses:wits.length,bodyPoseMatches,counts,hypotheses,correct:hypotheses.filter(x=>x.classification==='correct-visible-consumption').length,wrong:hypotheses.filter(x=>x.classification==='wrong-visible-consumption').length,uncertain:hypotheses.filter(x=>x.classification==='uncertain-peer-ground-truth').length});
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,outputs},null,2)+'\n');console.log(JSON.stringify({checks,outputs},null,2));
