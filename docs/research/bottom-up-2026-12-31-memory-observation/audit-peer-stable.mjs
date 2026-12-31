import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {extractSegments} from './motion-segments.mjs';import {createMotionMemory} from './motion-memory.mjs';import {ownMotionProof} from './own-motion-proof.mjs';import {observeStableSource} from './observed-stable-source.mjs';import {attest} from './native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const panels=[
 ...[0,1].map(i=>({cohort:'mixed-calibration',i,path:'../native-body-live/extended-shadow-'+i+'.json'})),
 ...[0,1,2].map(i=>({cohort:'original-fresh',i,path:'../native-body-live/fresh-intent-withheld-'+i+'.json'})),
 {cohort:'repaired-host',i:3,path:'../native-boundary-repair/fresh-intent-withheld-3.json'},
 ...[0,1].map(i=>({cohort:'unified-sparse',i,path:'../native-unified/unified-unified-shadow-'+i+'.json'})),
 ...[0,1].map(i=>({cohort:'unified-enriched',i,path:'../native-opportunity-enriched/unified-unified-shadow-'+i+'.json'}))
],runs=[];let checks=0;
for(const {cohort,i,path} of panels){
 if(!fs.existsSync(path)){runs.push({cohort,i,status:'not-yet-run'});continue}
 const j=read(path);a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);checks+=2;
 const counters={},observations=[],receiptIndex=new Map(),certified=j.contacts.map(c=>({contact:c,record:attest(c.actorId,c)})),byActor={};
 for(const x of j.rows){const k=JSON.stringify(x.row.token);if(!receiptIndex.has(k))receiptIndex.set(k,{actor:x.actorId});const r=receiptIndex.get(k);if(x.row.kind==='dispatch-return'&&x.row.admitted&&x.row.normalizedRequest?.targetId){r.target=x.row.normalizedRequest.targetId;r.begin=x.t;}if(['completion','censored'].includes(x.row.kind))r.end=x.t;}
 for(const actor of ['mira','aster']){
  const stats=byActor[actor]={},frames=j.frames.filter(f=>f.actor===actor),keys=[...new Set(frames.map(f=>JSON.stringify([f.epoch,f.scene])))];
  for(const k of keys){
   const fs0=frames.filter(f=>JSON.stringify([f.epoch,f.scene])===k),[epoch,scene]=JSON.parse(k),own=j.contacts.filter(c=>c.actorId===actor&&c.completion.token.epoch===epoch&&c.start.scene===scene);
   const ownSegs=extractSegments(fs0,'ownMotor').segments.sort((a,b)=>a.end-b.end),peerSegs=extractSegments(fs0,'peerMotor').segments.sort((a,b)=>a.begin-b.begin);
   const memory=createMotionMemory(actor,epoch,scene),blank=createMotionMemory(actor,epoch,scene);let oi=0;
   const masked=fs0.map(f=>({...f,peerMotor:{visibility:'still'}}));a.equal(extractSegments(masked,'peerMotor').segments.length,0);checks++;
   for(const seg of peerSegs){
    while(oi<ownSegs.length&&ownSegs[oi].end<seg.begin){const x=ownSegs[oi++],proofs=own.map(c=>ownMotionProof(x,c)).filter(Boolean);if(proofs.length===1){const z=memory.remember(x,proofs[0]);if(z.ok)inc(stats,'ownMotionExamples');}}
    inc(stats,'completePeerSegments');
    const prediction=memory.recognize(seg);if(prediction.label)inc(stats,'recognizedMotion');
    const overlap=[...receiptIndex.values()].filter(r=>r.actor===actor&&r.target&&r.begin<=seg.end&&(r.end??Infinity)>seg.begin).map(r=>r.target);
    const o=observeStableSource(seg,fs0,prediction,overlap);inc(stats,'observation:'+o.reason);
    a.notEqual(observeStableSource(seg,fs0,blank.recognize(seg),overlap).reason,'tentative-stable-source');checks++;
    if(o.reason!=='tentative-stable-source')continue;
    const matched=j.contacts.filter(c=>c.actorId===seg.peer&&c.start.scene===scene&&c.t>=seg.begin&&c.t<seg.first&&c.endTick>seg.last&&c.endTick<=seg.end);
    let status='no-unique-peer-receipt',record=null;
    if(matched.length===1){
     const c=matched[0];record=attest(seg.peer,c);
     if(c.request.type!==o.motor||c.request.targetId!==o.source)status='different-actual-motor-or-target';
     else if(!record)status='matching-unqualified-effect';
     else status=record.effect==='observed-nondetachment'?'correct-visible-nondetachment':'incorrect-stable-effect:'+record.effect;
    }
    inc(stats,'validation:'+status);
    const previous=certified.filter(x=>x.record&&x.record.actor===actor&&x.record.epoch===epoch&&x.record.scene===scene&&x.record.cue===o.cue&&x.record.motor===o.motor&&x.record.at<o.at&&x.contact.endTick<o.begin);
    const beforePractice=!previous.length;if(beforePractice)inc(stats,'before-own-comparable-practice');
    const later=certified.filter(x=>x.record&&x.record.actor===actor&&x.record.epoch===epoch&&x.record.scene===scene&&x.record.cue===o.cue&&x.record.motor===o.motor&&x.record.target!==o.source&&x.contact.t>o.t&&x.contact.t-o.t<=3600).sort((a,b)=>a.contact.t-b.contact.t)[0];
    if(later)inc(stats,'later-similar-contact:'+later.record.effect);
    observations.push({observation:o,prediction,status,actualPeer:record?{actor:record.actor,motor:record.motor,target:record.target,effect:record.effect,event:record.event}:null,beforePractice,later:later?{t:later.contact.t,motor:later.record.motor,target:later.record.target,effect:later.record.effect,event:later.record.event}:null});
   }
  }
  for(const [k,v] of Object.entries(stats))inc(counters,k,v);
 }
 runs.push({cohort,i,status:'audited',counters,byActor,observations,hash:hash({frames:j.frames,contacts:j.contacts})});
}
const total={};for(const r of runs.filter(r=>r.status==='audited')){let g=total[r.cohort]??(total[r.cohort]={});for(const [k,v] of Object.entries(r.counters))inc(g,k,v);}
const result={checks,total,runs};fs.writeFileSync('peer-stable-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,total,runs:runs.map(r=>({cohort:r.cohort,i:r.i,status:r.status,counters:r.counters,examples:r.observations?.slice(0,1)}))},null,2));
