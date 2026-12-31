import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {extractSegments} from './motion-segments.mjs';
import {ownMotionProof} from './own-motion-proof.mjs';
import {createMotionMemory} from './motion-memory.mjs';
import {observePeerCustody} from './peer-custody.mjs';
import {classifyTypedOutcome} from './typed-outcome.mjs';
import {cue} from './peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k,n=1)=>o[k]=(o[k]??0)+n;
const panel=['social','fresh','native-holdout','native-prediction-fresh'].flatMap(dir=>read('../'+dir+'/panel.json').map((site,i)=>({dir,i,site})));
assert.equal(panel.length,21);
const runs=[];let fixture=null;
for(const {dir,i,site} of panel){
 const j=read('../'+dir+'/shadow-'+i+'.json');assert.deepEqual(j.site,site);
 const stats={},rows=[],groups=Object.groupBy(j.frames,x=>x.actor);
 for(const [actor,frames] of Object.entries(groups)){
  const own=j.contacts.filter(c=>c.actorId===actor),ownSeg=extractSegments(frames,'ownMotor'),peerSeg=extractSegments(frames,'peerMotor');
  const exemplars=[];
  for(const s of ownSeg.segments){
   const proofs=own.map(c=>ownMotionProof(s,c)).filter(Boolean);
   if(proofs.length===1)exemplars.push({s,proof:proofs[0]});else inc(stats,'unpaired-own-motion');
  }
  assert.equal(extractSegments(frames.map(f=>({...f,peerMotor:{visibility:'still'}})),'peerMotor').segments.length,0);
  for(const [k,v] of Object.entries(peerSeg.rejected))inc(stats,'rejected:'+k,v);
  const trueCustody=j.contacts.filter(c=>c.actorId!==actor&&classifyTypedOutcome(c.actorId,c).effect==='custody-acquired');
  inc(stats,'all-peer-certified-custody',trueCustody.length);
  const detected=new Set();
  for(const s of peerSeg.segments){
   inc(stats,'complete-peer-motion');
   // Only local sensory frames and the observer's own overlapping contacts go
   // into recognition. Ground truth for the peer is inspected AFTER inference.
   const local=frames.filter(f=>f.t>=s.begin&&f.t<=s.end);
   const overlaps=own.filter(c=>c.t<=s.end&&c.endTick>s.begin).map(c=>c.request.targetId);
   const hypothesis=observePeerCustody(s,local,overlaps);
   inc(stats,hypothesis.reason);
   const memory=createMotionMemory(actor,s.epoch,s.scene);
   for(const x of exemplars.filter(x=>x.s.epoch===s.epoch&&x.s.scene===s.scene&&x.s.end<s.begin).sort((a,b)=>a.s.end-b.s.end))assert(memory.remember(x.s,x.proof).ok);
   const guess=memory.recognize(s);
   const masked=observePeerCustody(s,local.map(f=>({...f,grips:null})),overlaps);
   assert.notEqual(masked.reason,'visible-peer-custody');
   const noMotion=observePeerCustody({...s,samples:[]},local,overlaps);
   assert.notEqual(noMotion.reason,'visible-peer-custody');
   assert.equal(createMotionMemory(actor,s.epoch,s.scene).recognize(s).label,null);
   assert.equal(memory.recognize({...s,samples:[]}).label,null);
   inc(stats,'matched-ablation-checks',4);
   const truth=j.contacts.filter(c=>c.actorId===s.peer&&c.t>=s.begin&&c.t<s.first&&c.endTick>s.last&&c.endTick<=s.end);
   const exact=truth.length===1?truth[0]:null,verified=exact?classifyTypedOutcome(exact.actorId,exact):{ok:false,reason:'unpaired-or-ambiguous-motion'};
   if(verified.ok&&verified.effect==='custody-acquired')inc(stats,'custody-with-complete-motion');
   if(hypothesis.reason!=='visible-peer-custody')continue;
   const correct=verified.ok&&verified.effect==='custody-acquired'&&exact.request.targetId===hypothesis.source;
   const status=correct?'certified-custody':verified.ok?'wrong-or-other-effect':'unverified';inc(stats,status);
   if(correct)detected.add(exact.completion.eventId);
   const recognized=guess.label===null?'abstained':exact&&guess.label===exact.request.type?'correct-class':'wrong-or-unverified-class';inc(stats,recognized);
   const priorOwn=own.filter(c=>c.endTick<s.begin).map(c=>classifyTypedOutcome(actor,c)).some(x=>x.ok&&x.effect==='custody-acquired'&&cue(x.evidence.sourceBefore)===hypothesis.cue);
   if(!priorOwn)inc(stats,'before-own-custody-same-cue');
   if(correct&&!priorOwn&&recognized==='correct-class')inc(stats,'grounded-technique-before-own-custody');
   rows.push({hypothesis,prediction:guess,status,recognized,truth:exact?{event:exact.completion.eventId,verb:exact.request.type,target:exact.request.targetId,effect:verified.ok?verified.effect:verified.reason}:null,priorOwn});
   if(!fixture&&correct)fixture={segment:s,frames:local,overlaps};
  }
  inc(stats,'undetected-peer-certified-custody',trueCustody.length-detected.size);
 }
 runs.push({dir,i,inputHash:hash({frames:j.frames,contacts:j.contacts}),stats,rows});
}
const totals={};for(const r of runs)for(const [k,v] of Object.entries(r.stats))inc(totals,k,v);
const result={totals,runs};fs.writeFileSync('peer-custody-results.json',JSON.stringify(result,null,2)+'\n');fs.writeFileSync('fixture.json',JSON.stringify(fixture,null,2)+'\n');
console.log(JSON.stringify(totals,null,2));
for(const r of runs)if(r.rows.length)console.log(r.dir,r.i,r.rows.map(x=>[x.hypothesis.observer,x.hypothesis.t,x.status,x.recognized,x.priorOwn]));
