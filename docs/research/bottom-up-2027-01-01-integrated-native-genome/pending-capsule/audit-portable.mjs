import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createPendingBodyEpisodeMemory} from './pending-body-episode.mjs';
const j=JSON.parse(fs.readFileSync('fresh/seeded-capsule-0.json')),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),scopeKeys=['actor','session','epoch','scene'],scope=r=>Object.fromEntries(scopeKeys.map(k=>[k,r[k]])),scopeKey=r=>JSON.stringify(scope(r));
const entries=[...j.capsuleRegistered.map(x=>({...x,type:'register'})),...j.capsuleRecognized.map(x=>({...x,type:'feedback'}))].sort((a,b)=>a.t-b.t||(a.type===b.type?0:a.type==='register'?-1:1));
let checks=0;const models=new Map(),projected=[];
for(const x of entries){
 const r=x.record,k=scopeKey(r);
 if(!models.has(k)){
  const z={sample:null,feedback:null,model:null};
  z.model=createPendingBodyEpisodeMemory(scope(r),(actor,e)=>{
   a.equal(e,z.sample);a.equal(actor,e.record.actor);checks+=2;return {record:e.record,proof:{experiment:e.proof.sampleExperiment,event:e.proof.sample.liveEvent}};
  },(actor,e,stored,proof)=>{
   a.equal(e,z.feedback);a.equal(actor,e.record.actor);
   const prior=j.capsuleRegistered.find(p=>scopeKey(p.record)===k&&p.record.ingestionId===e.ingestionId);
   a(prior);a.deepEqual(stored,prior.record);a.deepEqual(proof,{experiment:prior.proof.sampleExperiment,event:prior.proof.sample.liveEvent});checks+=5;
   return e.record;
  });models.set(k,z);
 }
 const z=models.get(k);
 if(x.type==='register'){z.sample=x;a.deepEqual(z.model.register(x),r);checks++;z.sample=null;}
 else{const e={...x,ingestionId:r.ingestionId};z.feedback=e;const out=z.model.feedback(e);a.deepEqual(out,r);checks++;projected.push(out);z.feedback=null;}
}
a.equal(projected.length,j.capsuleRecognized.length);checks++;
const result={checks,registrationCount:j.capsuleRegistered.length,recognitionCount:projected.length,projectionHash:hash(projected),scopes:[...models].map(([scope,z])=>({scope:JSON.parse(scope),stats:z.model.stats()}))};
fs.writeFileSync('portable-results.json',JSON.stringify(result,null,2)+'\n');console.log(result);
