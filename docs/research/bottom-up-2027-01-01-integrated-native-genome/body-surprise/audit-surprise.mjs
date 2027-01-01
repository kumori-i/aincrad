import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnBodyForecast} from './own-body-forecast.mjs';import {createOwnBodySurprise} from './own-body-surprise.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),key=x=>JSON.stringify(x),useContext=Array.isArray(j.bodyContextSamples),rows=useContext?j.bodyContextSamples:j.bodySamples.map(b=>({actor:b.actor,epoch:b.epoch,at:b.t/60,lifecycle:b.lifecycle,body:Object.fromEntries(Object.entries(b.body).filter(([k])=>k!=='activity'))}));
const dims=Object.keys(rows[0].body),scopes=new Map(),events=[],counts={samples:0,qualifiedReceipts:0,broadKnown:0,knownOnsets:0,novelOnsets:0},byDimension={},live=[];let checks=0;
for(const q0 of rows){const k=key([q0.actor,q0.epoch]);let s=scopes.get(k);if(!s){const session='surprise-audit';s={session,sequence:0,prior:null,forecast:createOwnBodyForecast(q0.actor,session,q0.epoch,dims,(_,x)=>x),surprise:createOwnBodySurprise(q0.actor,session,q0.epoch,(_,x)=>x)};scopes.set(k,s);}
 const q={actor:q0.actor,session:s.session,epoch:q0.epoch,sequence:++s.sequence,at:q0.at,lifecycle:q0.lifecycle,body:q0.body},p=s.forecast.observe(q);a.ok(p);checks++;counts.samples++;
 if(useContext){ // same-state baseline from independent forecast, context body is the public projection
  const r=j.contextReceipts.find(x=>x.actor===q.actor&&x.epoch===q.epoch&&x.ended===q.at);
  if(r){a.equal(p.resolved.length,1);a.deepEqual(p.resolved[0].before,r.body);a.deepEqual(p.resolved[0].after,r.after);for(const d of dims){a.deepEqual(p.resolved[0].estimates[d].states,r.estimates[d].states);a.deepEqual(p.resolved[0].estimates[d].learned,r.estimates[d].learned);checks+=2;}checks+=3;}
 }else if(j.portableReceipts){const r=j.portableReceipts.find(x=>x.actor===q.actor&&x.epoch===q.epoch&&x.ended===q.at);if(r){a.equal(p.resolved.length,1);const {actor,epoch,...body}=r;a.deepEqual(p.resolved[0],body);checks+=2;}}
 const z=s.surprise.observe({...q,resolved:p.resolved});a.ok(z);checks++;
 const expected=[];
 for(const r of p.resolved){counts.qualifiedReceipts++;for(const d of dims){
  const from=r.before[d],actual=r.after[d],f=r.estimates[d],i=f.states.indexOf(actual);
  if(actual!==from&&i>=0&&f.matchedCount>=5&&f.learned[i]<.15)counts.broadKnown++;
  if(!s.prior||s.prior.at!==q.at-10||s.prior.lifecycle!=='AWAKE'||s.prior.body[d]!==from||actual===from)continue;
  const type=i<0?'novel-body-value':f.matchedCount>=5&&f.learned[i]<.15?'unexpected-known-transition':null;if(!type)continue;
  const probability=i<0?f.learned.at(-1):f.learned[i];
  expected.push({actor:q.actor,session:q.session,epoch:q.epoch,dimension:d,at:q.at,forecastAt:r.at,from,actual,type,probability:i<0?null:probability,unknownProbability:i<0?probability:null,strength:1-probability,matchedCount:f.matchedCount,cause:'unknown'});
 }}
 a.deepEqual(z.events,expected);checks++;for(const e of z.events){events.push(e);const t=e.type==='novel-body-value'?'novelOnsets':'knownOnsets';counts[t]++;(byDimension[e.dimension]??={knownOnsets:0,novelOnsets:0})[t]++;}
 s.prior=q;
}
a.equal(new Set(events.map(e=>key([e.actor,e.epoch,e.dimension,e.at]))).size,events.length);checks++;
if(useContext){const flat=events.map(({session,unknownProbability,strength,...e})=>({actor:e.actor,epoch:e.epoch,dimension:e.dimension,from:e.from,actual:e.actual,at:e.at,forecastAt:e.forecastAt,type:e.type,probability:e.probability,matchedCount:e.matchedCount,cause:e.cause}));a.deepEqual(flat,j.contextSurprises);checks++;}
if(j.bodySurpriseSignals){const strip=({session,...e})=>e;a.deepEqual(events.map(strip),j.bodySurpriseSignals.map(strip));checks++;}
const result={checks,counts,byDimension,eventHash:createHash('sha256').update(key(events)).digest('hex'),events};fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,counts,byDimension},null,2));
