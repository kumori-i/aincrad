import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './fresh/native-prediction-port.mjs';
const j=JSON.parse(fs.readFileSync('fresh/habitat-natural-life-1.json')),inc=(o,k)=>o[k]=(o[k]??0)+1,key=x=>JSON.stringify(x),windows=[],proofs=[],chains=[],issues=[],actorStats=[];
let checks=0;
for(let i=0;i<4;i++){
 const lo=i*480*60,hi=(i+1)*480*60,inside=t=>t>lo&&t<=hi,counts={},byActor={};
 for(const d of j.decisions.filter(x=>inside(x.t)))inc(counts,'decision:'+d.action.type);
 for(const c of j.contacts.filter(x=>inside(x.t))){const p=attest(c.actorId,c);inc(counts,'physical:'+(p?.effect??'unknown'));if(p)proofs.push({t:c.t,endTick:c.endTick,actor:p.actor,epoch:p.epoch,event:p.event,target:p.target,cue:p.cue,motor:p.motor,at:p.at,startedAt:p.startedAt,effect:p.effect});}
 for(const c of j.chainReceipts.filter(x=>inside(x.t)))inc(counts,'body-chain:'+c.record.effect);
 for(const p of j.proposals.filter(x=>inside(x.t)))inc(counts,'withheld:'+p.proposal.kind);
 for(const b of j.bodySamples.filter(x=>x.t===hi))byActor[b.actor]={epoch:b.epoch,lifecycle:b.lifecycle,body:b.body,position:b.position};
 windows.push({start:lo/60,end:hi/60,counts,byActor});
}
const byTok=new Map();for(const x of j.rows){const token=x.row.token;if(!token)continue;const id=key(token);if(!byTok.has(id))byTok.set(id,[]);byTok.get(id).push(x);}
const samples=new Map();for(const [token,rs] of byTok){const c=rs.find(x=>x.row.kind==='completion'&&x.row.request.type==='sample'),d=rs.find(x=>x.row.kind==='dispatch-return'),b=rs.find(x=>x.row.kind==='request');if(!c||!d||!b||d.row.admitted!==true||d.row.threw!==false||c.row.result?.ok!==true||!c.row.result.ingestionId||!(c.row.result.durationSeconds>0)||c.row.link!=='exact-active-or-synchronous-request'||d.row.normalizedRequest?.targetId!==c.row.request.targetId||!(b.row.recordSequence<d.row.recordSequence&&d.row.recordSequence<c.row.recordSequence))continue;const r=c.row;samples.set(key([c.actorId,r.token.session,r.token.epoch,r.eventId]),{t:c.t,actor:c.actorId,session:r.token.session,epoch:r.token.epoch,event:r.eventId,target:r.request.targetId,at:r.end.at,ingestion:r.result.ingestionId});}
for(const x of j.chainReceipts){
 const r=x.record,p=proofs.find(p=>p.actor===r.actor&&p.epoch===r.epoch&&p.event===r.firstEvent&&p.target===r.sourceTarget&&p.cue===r.sourceCue&&p.motor===r.firstMotor&&p.at===r.acquiredAt&&['material-detached','custody-acquired'].includes(p.effect));
 const s=samples.get(key([r.actor,r.session,r.epoch,r.secondEvent])),f=j.final.find(n=>n.id===r.actor&&n.epoch===r.epoch)?.physiology.feedback.find(z=>z.provenance==='sampled'&&z.id===r.feedbackId&&z.ingestionId===r.ingestionId&&z.actionId===r.secondEvent&&z.objectId===r.outputTarget&&z.effect===r.effect&&z.at===r.recognizedAt);
 if(!p||!s||!f||s.target!==r.outputTarget||s.ingestion!==r.ingestionId||s.at!==r.sampledAt||!(r.acquiredAt<r.sampledAt&&r.sampledAt<r.recognizedAt)){issues.push({actor:r.actor,event:r.firstEvent,second:r.secondEvent,feedback:r.feedbackId,acquisition:!!p,sample:!!s,feedbackMatch:!!f});continue;}
 checks++;chains.push({...r,t:x.t,delay:r.recognizedAt-r.sampledAt});
}
for(const n of j.final){
 const own=proofs.filter(x=>x.actor===n.id),sameEpoch=own.filter(x=>x.epoch===n.epoch),early=sameEpoch.filter(x=>x.t<=480*60),ids=new Set(n.discovery.experiments.map(x=>x.actionId));
 const recentSeen=early.filter(x=>ids.has(x.event)).length,ownChains=chains.filter(x=>x.actor===n.id),reuse=[];
 for(const r of ownChains){const earlier=ownChains.filter(x=>x.epoch===r.epoch&&x.sourceCue===r.sourceCue&&x.firstMotor===r.firstMotor&&x.effect===r.effect&&x.recognizedAt<r.acquiredAt);if(earlier.length)reuse.push({source:r.sourceTarget,firstEvent:r.firstEvent,secondEvent:r.secondEvent,effect:r.effect,acquiredAt:r.acquiredAt,recognizedAt:r.recognizedAt,sameSource:earlier.some(x=>x.sourceTarget===r.sourceTarget),differentSource:earlier.some(x=>x.sourceTarget!==r.sourceTarget),prior:earlier.map(x=>x.firstEvent)});}
 const transfers=[];
 for(const p of own){if(!['material-detached','custody-acquired'].includes(p.effect))continue;const earlier=own.filter(x=>x.epoch===p.epoch&&x.target!==p.target&&x.cue===p.cue&&x.motor===p.motor&&x.effect===p.effect&&x.at<p.startedAt);if(earlier.length)transfers.push({t:p.t,event:p.event,effect:p.effect,cue:p.cue,motor:p.motor,target:p.target,prior:earlier[0].event});}
 actorStats.push({actor:n.id,epoch:n.epoch,earlierSameEpochCertified:early.length,earlierRetainedNativeExperiments:recentSeen,finalObservationCount:Object.keys(n.discovery.observations).length,finalExperiments:n.discovery.experiments.length,finalEffects:n.discovery.effects.length,finalTechniques:n.discovery.techniques.length,finalArchive:j.archiveStats[n.id]?.stats,bodyChains:ownChains.length,bodyReuse:reuse,physicalTransfers:transfers});
}
const out={checks,windows,qualifiedSamples:samples.size,bodyChains:chains,bodyChainUnlinked:issues,actorStats};fs.writeFileSync('life-development-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,windows:windows.map(w=>({start:w.start,end:w.end,counts:w.counts,body:w.byActor})),qualifiedSamples:samples.size,bodyChains:chains.length,bodyChainUnlinked:issues,actorStats:actorStats.map(r=>({...r,physicalTransfers:r.physicalTransfers.length,bodyReuse:r.bodyReuse.length}))},null,2));
