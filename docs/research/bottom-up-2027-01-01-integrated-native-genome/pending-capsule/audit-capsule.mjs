import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createProcedureExperience} from './fresh/source/src/procedure-experience.js';import {validateLedgers} from './fresh/source/src/receipt-proof.js';import {validatePaidReceipt} from './fresh/paid-receipt.mjs';import {classifyTypedOutcome} from './fresh/typed-outcome.mjs';import {cue} from './fresh/peer-cue.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),norm=z=>structuredClone(z).map(n=>{n.discovery.changeMemory.worldId='fresh-world-identity';return n;}),key=r=>JSON.stringify([r.actor,r.session,r.epoch,r.recognitionEvent]);
const s=read('../native-seeded-long/fresh/seeded-long-0.json'),j=read('fresh/seeded-capsule-0.json');let checks=0;const parity={};a.deepEqual(Object.keys(j).filter(k=>!['capsuleRegistered','capsuleRecognized','capsuleStats'].includes(k)).sort(),Object.keys(s).sort());checks++;
for(const f of Object.keys(s)){const x=f==='final'?norm(s[f]):s[f],y=f==='final'?norm(j[f]):j[f];a.deepEqual(y,x,f);checks++;parity[f]=hash(x);}
const old=new Map(j.chainReceipts.map(x=>[key(x.record),x])),newer=new Map(j.capsuleRecognized.map(x=>[key(x.record),x])),sameRecords=[],newRecords=[],oldOnly=[];
a.equal(newer.size,j.capsuleRecognized.length);checks++;
for(const x of j.capsuleRegistered){
 const r=x.record,p=x.proof,ac=classifyTypedOutcome(r.actor,p.acquisition),sample=validatePaidReceipt(r.actor,p.sample);
 a(ac.ok&&['material-detached','custody-acquired'].includes(ac.effect));a(sample.ok&&sample.req.type==='sample'&&sample.req.targetId===r.outputTarget&&sample.r.ingestionId===r.ingestionId);
 a.equal(ac.eventId,r.firstEvent);a.equal(ac.request.targetId,r.sourceTarget);a.equal(cue(ac.evidence.sourceBefore),r.sourceCue);
 const projection=createProcedureExperience({id:r.actor,epoch:r.epoch,mode:'discovery',elapsed:r.sampledAt,memory:{experience:p.bridge},discovery:{experiments:[p.acquisitionExperiment,p.sampleExperiment],effects:[]}});
 a.equal(projection.status,'assessed');a(projection.episodes.some(e=>e.proofStatus==='retained-direct-chain'&&e.acquisition?.actionId===r.firstEvent&&e.samples.some(z=>z.actionId===r.secondEvent&&z.ingestionId===r.ingestionId)));checks+=7;
}
for(const x of j.capsuleRecognized){
 const r=x.record,p=j.capsuleRegistered.find(z=>z.record.actor===r.actor&&z.record.session===r.session&&z.record.epoch===r.epoch&&z.record.secondEvent===r.secondEvent&&z.record.ingestionId===r.ingestionId);
 a(p&&p.t<x.t&&p.record.sampledAt<r.recognizedAt);const proof=validateLedgers({now:r.recognizedAt,receiptsInput:[p.proof.sample.liveEvent,x.proof.recognition],experimentsInput:[p.proof.sampleExperiment],effectsInput:[x.proof.effect]});a(proof.effects.length===1&&proof.effects[0].valid);checks++;a.deepEqual(p.record,Object.fromEntries(Object.entries(r).filter(([k])=>!['feedbackId','recognitionEvent','recognizedAt','effect','hunger','thirst','energy','pain'].includes(k))));checks+=2;
 if(old.has(key(r))){a.deepEqual(old.get(key(r)).record,r);checks++;sameRecords.push(x);}else newRecords.push(x);
}
for(const x of j.chainReceipts)if(!newer.has(key(x.record)))oldOnly.push(x);
const missingRaw=newRecords.filter(x=>Object.values(x.raw).some(b=>b===false));
const compact=x=>({t:x.t,record:x.record,raw:x.raw,proofHash:hash(x.proof)});
const out={checks,exactFields:Object.keys(parity).length,parityHash:hash(parity),registrationProofHash:hash(j.capsuleRegistered),recognitionProofHash:hash(j.capsuleRecognized),registered:j.capsuleRegistered.length,recognized:j.capsuleRecognized.length,ordinary:j.chainReceipts.length,matched:sameRecords.length,newRecords:newRecords.map(compact),oldOnly,missingRaw:missingRaw.map(compact),stats:j.capsuleStats};
fs.writeFileSync('capsule-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,newRecords:newRecords.length,oldOnly:oldOnly.length,missingRaw:missingRaw.length},null,2));
