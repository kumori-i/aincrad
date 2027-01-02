// Independent native read-only private timing plus visible witness replay.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {appraiseVisibleDelayedRelief} from './host/visible-delayed-relief.mjs';
import {visibleReliefWindow,qualifyVisibleReliefContinuity} from './host/visible-relief-continuity.mjs';
import {createOwnDelayedEffectMemory} from '../host/own-delayed-effect.mjs';
const [out,path,poseFile,bodyFile]=process.argv.slice(2),d=JSON.parse(zlib.gunzipSync(fs.readFileSync(path))),pose=JSON.parse(fs.readFileSync(poseFile)),body=JSON.parse(fs.readFileSync(bodyFile)),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),key=x=>JSON.stringify(x),ports=new Map(),counts={};let checks=0;
function ok(x,msg){a.ok(x,msg);checks++}function eq(x,y,msg){a.deepEqual(x,y,msg);checks++}
eq(d.rawSha256,body.rawSha256);eq(d.site.ecologySeed,pose.out[0].stats.seed);eq(d.chainReceipts.length,body.verifiedBodyChains);
const frames=new Map(d.frames.map(x=>[key([x.actor,x.t]),x]));
function port(s){const k=key(s);if(!ports.has(k))ports.set(k,createOwnDelayedEffectMemory(s,(_,x)=>x));return ports.get(k);}
for(const x of d.socialReliefWitnesses){
 const w=x.witness,s=x.scope,old=d.expressionWitnesses.find(y=>y.actor===s.actor&&y.t===x.t&&'witness:'+y.id===w.identity&&y.peer===w.peer&&y.sourceTarget===w.target);
 ok(old,'positive existing observer-visible witness');eq(old.sourceCue,w.cue);eq(old.at,w.at);eq(w.motor,'sample');
 if(d.decisions.some(y=>y.actor===w.peer)){
  const paid=d.rows.filter(y=>y.actorId===w.peer&&y.t===x.t&&y.row.kind==='completion'&&y.row.request?.type==='sample'&&y.row.request.targetId===w.target&&y.row.result.ok&&y.row.result.durationSeconds>0);eq(paid.length,1);
 }
}
eq(d.socialReliefWitnesses.length,d.expressionWitnesses.length,'all prior visible witnesses retained/accounted');
const events=[...d.socialReliefTraining.map(x=>({kind:'train',x})),...d.socialReliefOffers.map(x=>({kind:'query',x}))].sort((a,b)=>a.x.t-b.x.t||(a.kind===b.kind?0:a.kind==='train'?-1:1));
for(const {x,kind} of events){
 const s=x.scope,model=port(s);
 if(kind==='train'){
  const r=x.e.record,e=d.appraisalEvents.find(y=>y.actor===s.actor&&y.session===s.session&&y.epoch===s.epoch&&y.scene===s.scene&&y.channel==='bodilyRelief'&&y.event===x.appraisalIdentity&&y.proof.recognitionEvent===r.recognitionEvent&&y.proof.ingestion===r.ingestionId&&y.at===r.recognizedAt);
  const original=d.delayTraining.find(y=>y.t<=x.originalTick&&y.actor===s.actor&&same(y.e,x.e));ok(e&&original&&x.originalTick<x.t);eq(model.receive(x.e),x.accepted);
 }else{
  const f=frames.get(key([x.actor,x.t])),p=d.contrastObservations.find(y=>y.actor===x.actor&&y.t===x.t&&y.peer===x.q.peer);ok(f?.awake&&f.peer?.id===x.q.peer&&p&&p.result.category==='bodilyRelief');eq(p.result,x.q.pose);eq(f.at,x.q.at);
  const prior=d.socialReliefWitnesses.filter(y=>same(y.scope,s)&&y.t<=x.t).slice(-64).map(y=>y.witness);eq(prior,x.q.witnesses,'own visible witness history');const z=appraiseVisibleDelayedRelief(s,x.q,model);eq(z,x.result);counts[z.reason]=(counts[z.reason]??0)+1;
  const w=visibleReliefWindow(x.q,z);let coverage=null,qualified=null;
  if(w){const first=Math.ceil(w.from*60/15-1e-8)*15,last=Math.floor(w.to*60/15+1e-8)*15;let expected=0,visible=0;for(let t=first;t<=last;t+=15){expected++;const f=frames.get(key([s.actor,t]));if(f?.awake&&f.peer?.id===x.q.peer&&f.scene===s.scene&&f.epoch===s.epoch)visible++;}
   coverage={...s,peer:x.q.peer,at:x.q.at,...w,expected,visible,complete:expected>0&&first>=15&&visible===expected};qualified=qualifyVisibleReliefContinuity(s,x.q,z,coverage,(_,r)=>r);
  }
  eq(coverage,x.coverage);eq(qualified,x.qualified);
 }
}
eq(d.proofDiagnostics,[]);const r={seed:d.site.ecologySeed,rawSha256:d.rawSha256,checks,witnesses:d.socialReliefWitnesses.length,training:d.socialReliefTraining.length,skipped:d.socialReliefSkipped,queries:d.socialReliefOffers.length,counts,qualified:d.socialReliefOffers.filter(x=>x.qualified?.reason==='tentative-continuous-visible-source')};fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({seed:r.seed,checks,witnesses:r.witnesses,training:r.training,queries:r.queries,counts,qualified:r.qualified.length,skipped:r.skipped.length},null,2));
