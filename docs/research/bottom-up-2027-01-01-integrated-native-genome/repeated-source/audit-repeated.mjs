import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './fresh/native-prediction-port.mjs';import {cue} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),panel=read('repeated-panel.json'),inc=(o,k)=>o[k]=(o[k]??0)+1,key=x=>JSON.stringify(x),results=[];let checks=0;
for(let i=0;i<panel.length;i++){
 const path='fresh/repeated-admission-withheld-'+i+'.json';if(!fs.existsSync(path)){results.push({i,status:'pending'});continue;}
 const j=read(path),counts={},forms=new Map(),actorStats=[],links=[],unlinked=[],transfers=[],physicalTransfers=[],gates=[];
 a.equal(j.seconds,960);a.deepEqual(j.site,panel[i]);a.equal(j.proofDiagnostics.length,0);checks+=3;
 for(const p of j.proposals){a.equal(p.selected,0);a.deepEqual(p.actual,p.base.action);checks+=2;}
 for(const m of j.menus)for(const o of m.view.objects){const k=key([m.view.actor,cue(o)]);if(!forms.has(k))forms.set(k,new Set());forms.get(k).add(o.id);}
 const ownProofs=[];for(const c of j.contacts){const p=attest(c.actorId,c);inc(counts,'physical:'+(p?.effect??'unknown'));if(p)ownProofs.push({...p,t:c.t,endTick:c.endTick});}
 for(const d of j.decisions)inc(counts,'decision:'+d.action.type);
 const rows=new Map();for(const x of j.rows){const k=key(x.row.token);if(!rows.has(k))rows.set(k,[]);rows.get(k).push(x);}
 const samples=new Map();for(const rs of rows.values()){
  const c=rs.find(x=>x.row.kind==='completion'&&x.row.request?.type==='sample'),d=rs.find(x=>x.row.kind==='dispatch-return'),b=rs.find(x=>x.row.kind==='request');
  if(!c||!d||!b||d.row.admitted!==true||d.row.threw!==false||c.row.result?.ok!==true||!c.row.result.ingestionId||!(c.row.result.durationSeconds>0)||c.row.link!=='exact-active-or-synchronous-request'||d.row.normalizedRequest?.targetId!==c.row.request.targetId||!(b.row.recordSequence<d.row.recordSequence&&d.row.recordSequence<c.row.recordSequence))continue;
  const r=c.row;samples.set(key([c.actorId,r.token.session,r.token.epoch,r.eventId]),{t:c.t,actor:c.actorId,session:r.token.session,epoch:r.token.epoch,event:r.eventId,target:r.request.targetId,at:r.end.at,ingestion:r.result.ingestionId});
 }
 for(const x of j.chainReceipts){
  const r=x.record,p=ownProofs.find(p=>p.actor===r.actor&&p.session===r.session&&p.epoch===r.epoch&&p.event===r.firstEvent&&p.target===r.sourceTarget&&p.cue===r.sourceCue&&p.motor===r.firstMotor&&p.at===r.acquiredAt&&['material-detached','custody-acquired'].includes(p.effect));
  const s=samples.get(key([r.actor,r.session,r.epoch,r.secondEvent])),f=j.final.find(n=>n.id===r.actor&&n.epoch===r.epoch)?.physiology.feedback.find(z=>z.provenance==='sampled'&&z.id===r.feedbackId&&z.ingestionId===r.ingestionId&&z.actionId===r.secondEvent&&z.objectId===r.outputTarget&&z.effect===r.effect&&z.at===r.recognizedAt);
  inc(counts,'body:'+r.effect);
  if(!p||!s||s.target!==r.outputTarget||s.ingestion!==r.ingestionId||s.at!==r.sampledAt||!f){unlinked.push({actor:r.actor,epoch:r.epoch,first:r.firstEvent,second:r.secondEvent,feedback:r.feedbackId,proof:!!p,sample:!!s,retainedFeedback:!!f});continue;}
  checks++;links.push({...r,t:x.t,acquisition:j.decisions.find(d=>d.actor===r.actor&&d.t===p.t)??null});
 }
 const sustained=links.filter(r=>r.effect==='sustained'&&r.hunger==='easing'&&r.energy==='easing'),byAcq=new Map();
 for(const r of sustained){
  const prior=sustained.filter(x=>x.actor===r.actor&&x.session===r.session&&x.epoch===r.epoch&&x.sourceCue===r.sourceCue&&x.firstMotor===r.firstMotor&&x.recognizedAt<r.acquiredAt);if(!prior.length||prior.some(x=>x.sourceTarget===r.sourceTarget))continue;
  const k=key([r.actor,r.session,r.epoch,r.firstEvent]);if(!byAcq.has(k))byAcq.set(k,{r,prior:prior.map(x=>({source:x.sourceTarget,firstEvent:x.firstEvent,recognizedAt:x.recognizedAt})),feedback:[]});byAcq.get(k).feedback.push({ingestion:r.ingestionId,recognizedAt:r.recognizedAt});
 }
 transfers.push(...byAcq.values());
 for(const p of ownProofs.filter(x=>['material-detached','custody-acquired'].includes(x.effect))){const prior=ownProofs.filter(x=>x.actor===p.actor&&x.session===p.session&&x.epoch===p.epoch&&x.cue===p.cue&&x.motor===p.motor&&x.effect===p.effect&&x.at<p.startedAt);if(prior.length&&prior.every(x=>x.target!==p.target))physicalTransfers.push({actor:p.actor,target:p.target,cue:p.cue,motor:p.motor,effect:p.effect,event:p.event,at:p.at,pastSources:[...new Set(prior.map(x=>x.target))]});}
 for(const p of j.proposals){
  const z=p.proposal;if(!['acquisition','continuation'].includes(z.kind)||!z.assessment?.support?.length)continue;
  const source=z.kind==='acquisition'?z.choice.action.targetId:z.acquisition?.sourceTarget;
  if(!source)continue;
  const support=z.assessment.support.filter(x=>new Set(x.supports?.map(r=>r.sourceTarget)).size>=2&&x.supports.every(r=>r.sourceTarget!==source&&r.recognizedAt<p.at));
  if(!support.length)continue;
  const prior=j.decisions.some(d=>d.actor===p.actor&&d.epoch===p.epoch&&d.t<p.t&&d.action.targetId===source&&['pull','grasp','strike'].includes(d.action.type));
  if(!prior)gates.push({t:p.t,actor:p.actor,epoch:p.epoch,scope:p.scope,kind:z.kind,source,proposal:z,support,actual:p.actual});
 }
 for(const n of j.final){const own=sustained.filter(x=>x.actor===n.id),byCue={};for(const r of own){const k=key([r.sourceCue,r.firstMotor]);(byCue[k]??=[]).push(r.sourceTarget);}actorStats.push({actor:n.id,epoch:n.epoch,finalExperiments:n.discovery.experiments.length,finalTechniques:n.discovery.techniques,finalArchive:j.archiveStats[n.id]?.stats,distinctObservedCues:[...forms.keys()].filter(k=>JSON.parse(k)[0]===n.id).length,sustainedByCue:Object.fromEntries(Object.entries(byCue).map(([k,x])=>[k,[...new Set(x)]]))});}
 results.push({i,status:'observed',counts,linked:links.length,unlinked,transfers,physicalTransfers,gates,actorStats,final:j.bodySamples.filter(b=>b.t===960*60).map(b=>({actor:b.actor,body:b.body,epoch:b.epoch,lifecycle:b.lifecycle,position:b.position}))});
}
const out={checks,results};fs.writeFileSync('repeated-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,results:results.map(r=>({...r,unlinked:r.unlinked?.length,physicalTransfers:r.physicalTransfers?.length,actorStats:r.actorStats?.map(x=>({...x,finalTechniques:x.finalTechniques.length})),transfers:r.transfers?.map(x=>({actor:x.r.actor,source:x.r.sourceTarget,cue:x.r.sourceCue,motor:x.r.firstMotor,acquired:x.r.acquiredAt,recognized:x.r.recognizedAt,prior:x.prior,feedback:x.feedback.length}))}))},null,2));
