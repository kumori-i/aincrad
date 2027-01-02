import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';const [baseline,proof,...files]=process.argv.slice(2),p=JSON.parse(fs.readFileSync(proof)),sort=xs=>xs.slice().sort((a,b)=>a.at-b.at||a.actor.localeCompare(b.actor)||a.event.localeCompare(b.event)),h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),b=JSON.parse(fs.readFileSync(baseline)),results=[];let checks=0;
for(const [i,f] of files.entries()){const d=JSON.parse(fs.readFileSync(f)),obs=p.lives[i];a.equal(obs.seed,d.site.ecologySeed);a.equal(obs.strictVerified,obs.observations);a.deepEqual(sort(obs.observed.map(x=>x.r)),sort(d.visibleOutputReceipts.map(x=>x.record)));checks+=3;let fields=0,diagnostic=null;
 if(d.socialOutputArm!=='active'){
 for(const k of Object.keys(b)){if(['detailArm','detailOffers','detailDecisions','sourceQueries','recessReport','final'].includes(k))continue;
  a.equal(h(b[k]),h(d[k]),k);fields++;checks++;}
 const norm=x=>{const n=structuredClone(x);for(const q of n)delete q.discovery.changeMemory.worldId;return n;};a.deepEqual(norm(b.final),norm(d.final));fields++;checks++;
 const q=structuredClone(b.recessReport),r=structuredClone(d.recessReport);diagnostic={oldCalls:q.calls,newCalls:r.calls};delete q.calls;delete r.calls;a.deepEqual(q,r);diagnostic.otherFieldsEqual=true;checks++;
 const project=xs=>xs.map(x=>({...x,queries:x.queries.map(q=>{const y={...q};delete y.peerPrediction;return y;})}));a.deepEqual(project(b.sourceQueries),project(d.sourceQueries));checks++;
 }
 results.push({arm:d.socialOutputArm,observations:obs.observations,strictVerified:obs.strictVerified,exactEarlierFields:fields,diagnostic});}
console.log(JSON.stringify({checks,results},null,2));
