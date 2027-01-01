import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createBodyHorizon} from './horizon.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2]));a.equal(j.site.ecologySeed,74194);a.equal(j.seconds,960);a.equal(j.proofDiagnostics.length,0);
const scopes=new Map(),forecasts=[],receipts=[];let checked=3;
for(const r of j.bodySamples){let s=scopes.get(r.actor);if(!s||s.epoch!==r.epoch){s?.model.close();s={epoch:r.epoch,model:createBodyHorizon(r.actor,r.epoch,Object.keys(r.body).filter(k=>k!=='activity'))};scopes.set(r.actor,s);}
 if(r.lifecycle!=='AWAKE'){s.model.reset();continue;}
 const p=s.model.observe({actor:r.actor,epoch:r.epoch,lifecycle:r.lifecycle,at:r.t/60,body:r.body});a.ok(p);forecasts.push({actor:r.actor,epoch:r.epoch,...p.forecast});for(const x of p.resolved)receipts.push({actor:r.actor,epoch:r.epoch,...x});
}
a.equal(forecasts.length,j.horizonForecasts.length);a.equal(receipts.length,j.horizonReceipts.length);checked+=2;
for(let i=0;i<forecasts.length;i++){a.deepEqual(forecasts[i],j.horizonForecasts[i]);checked++;}
for(let i=0;i<receipts.length;i++){a.deepEqual(receipts[i],j.horizonReceipts[i]);checked++;}
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const result={checked,forecasts:forecasts.length,receipts:receipts.length,forecastHash:hash(forecasts),receiptHash:hash(receipts)};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
