import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';import {createOwnLooseProcedureMemory} from './own-loose-procedure.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),expected=JSON.parse(fs.readFileSync(process.argv[3])),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex');
const origins=j.contacts.map(looseOrigin).filter(Boolean),custodies=j.contacts.map(ownCustody).filter(Boolean),groups=new Map();
for(const x of j.rows){const k=key(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
const samples=[...groups.values()].map(sampleReceipt).filter(Boolean),evidence=j.chainReceipts.map(x=>attestProcedure(x.record,origins,custodies,samples,j.rows)).filter(Boolean).sort((a,b)=>a.feedback.recognizedAt-b.feedback.recognizedAt||a.feedback.recognitionEvent-b.feedback.recognitionEvent);
const scopes=new Map(),stored=[],availability=[],counts={origins:origins.length,proceduralFeedback:evidence.length,sustained:0,water:0,other:0,laterSources:0,completedLater:0};let checks=0;
const timeline=[...evidence.map(e=>({at:e.feedback.recognizedAt,kind:'receive',e})),...origins.map(o=>({at:o.started,kind:'query',o}))].sort((a,b)=>a.at-b.at||(a.kind==='query'?-1:1));
for(const x of timeline){
 const r=x.kind==='receive'?x.e.origin:x.o,s={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene},k=key(s);let m=scopes.get(k);
 if(!m){let permit=null;const model=createOwnLooseProcedureMemory(s,(actor,input)=>actor===s.actor&&input===permit?input:null);m={model,receive(r){permit=r;try{return model.receive(r)}finally{permit=null}}};scopes.set(k,m);}
 if(x.kind==='receive'){const v=m.receive(x.e);a.ok(v);checks++;a.deepEqual(v.steps,[x.e.origin.motor,x.e.custody.motor,x.e.sample.motor]);checks++;stored.push(v);const f=v.feedback;if(f.effect==='sustained'&&f.hunger==='easing'&&f.energy==='easing')counts.sustained++;else if(f.effect==='water relief')counts.water++;else counts.other++;}
 else{
  const prior=m.model.available({...s,sourceCue:r.sourceCue,sourceTarget:r.source,motor:r.motor,at:x.at}).filter(v=>v.feedback.effect==='sustained'&&v.feedback.hunger==='easing'&&v.feedback.energy==='easing');
  for(const p of prior){a.ok(p.origin.source!==r.source&&p.feedback.recognizedAt<x.at);checks++;}
  if(prior.length){availability.push({actor:r.actor,source:r.source,at:x.at,output:r.output,prior:[...new Map(prior.map(v=>[v.origin.output,{source:v.origin.source,at:v.feedback.recognizedAt,output:v.origin.output}])).values()]});}
 }
}
const distinctPaths=[...new Set(stored.filter(v=>v.feedback.effect==='sustained'&&v.feedback.hunger==='easing'&&v.feedback.energy==='easing').map(v=>key([v.actor,v.epoch,v.origin.output])))];
a.equal(distinctPaths.length,expected.paths.length);checks++;
for(const p of expected.paths){a.ok(distinctPaths.includes(key([p.actor,p.epoch,p.output])));checks++;}
counts.laterSources=availability.length;counts.completedLater=availability.filter(r=>stored.some(v=>v.actor===r.actor&&v.origin.output===r.output&&v.feedback.effect==='sustained')).length;
a.equal(counts.laterSources,expected.counts.laterDifferentSourceAfterOwnRelief);a.equal(counts.completedLater,expected.counts.laterCompletedPaths);checks+=2;
const result={seed:j.site.ecologySeed,checks,counts,recordHash:hash(stored),availability,records:stored.map(v=>({actor:v.actor,source:v.origin.source,sourceCue:v.origin.sourceCue,output:v.origin.output,steps:v.steps,originAt:v.origin.at,custodyAt:v.custody.at,sampleAt:v.sample.at,feedbackAt:v.feedback.recognizedAt,effect:v.feedback.effect}))};
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({seed:result.seed,checks,counts,availability},null,2));
