import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {predictStateDistribution} from './distribution.mjs';import {createContextForecast,RULES,brier} from './context-forecast.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex');
a.equal(j.seconds,960);a.ok([74196,74200].includes(j.site.ecologySeed));a.equal(j.proofDiagnostics.length,0);
const ds=Object.keys(j.bodyContextSamples[0].body),scopes=new Map(),forecasts=[],receipts=[],surprises=[],projections={};let checks=3;
const stats=()=>({n:0,changed:0,unknown:0,base:0,selected:0,changedBase:0,changedSelected:0,selectedCount:0,selectedBase:0,selectedLoss:0,better:0,worse:0,tied:0});
const all=stats(),nonoverlap=stats(),byActor={},byDimension={},selectedFeatures={},broad={},onsets={},modelChecks=[];
const add=(s,z,actual)=>{const x=brier(z.states,z.learned,actual),y=brier(z.states,z.selected,actual);s.n++;s.base+=x;s.selected+=y;if(actual!==z.states[0]){s.changed++;s.changedBase+=x;s.changedSelected+=y;}if(!z.states.includes(actual))s.unknown++;
 if(z.chosen!==null){s.selectedCount++;s.selectedBase+=x;s.selectedLoss+=y;if(y<x-1e-12)s.better++;else if(y>x+1e-12)s.worse++;else s.tied++;}};
const bodies=new Map(j.bodySamples.map(b=>[key([b.actor,b.epoch,b.t/60]),b]));
for(const q of j.bodyContextSamples){
 const body=bodies.get(key([q.actor,q.epoch,q.at]));a.ok(body);a.equal(q.lifecycle,body.lifecycle);checks+=2;
 for(const d of ds)if(q.body[d]!==body.body[d])projections[d]=(projections[d]??0)+1;
 const k=key([q.actor,q.session,q.epoch]);let s=scopes.get(k);if(!s){s={model:createContextForecast(q.actor,q.session,q.epoch,ds,(_,x)=>x?.provenance==='own-perception'?x.record:null),past:[],trust:new Map(),pending:new Map(),previous:null,last:null};scopes.set(k,s);}
 if(q.lifecycle!=='AWAKE'||s.last!==null&&q.at-s.last!==10){s.past=[];s.trust.clear();s.pending.clear();s.previous=null;s.last=null;}
 const x=s.model.observe({provenance:'own-perception',record:q});a.ok(x);checks++;if(!x.forecast)continue;
 const prior=s.past.filter(r=>r.ended<q.at);
 for(const d of ds){
  const {candidate,...base}=predictStateDistribution(q.body[d],prior.map(r=>({from:r.body[d],after:r.after[d]}))),z=x.forecast.estimates[d];
  for(const field of Object.keys(base)){a.deepEqual(z[field],base[field]);checks++;}
  const own=prior.filter(r=>r.body[d]===q.body[d]),expect=[];
  for(const [feature,value] of Object.entries(q.context)){
   const match=own.filter(r=>r.context[feature]===value),other=own.filter(r=>typeof r.context[feature]==='string'&&r.context[feature]!==value);
   if(match.length<3||other.length<3)continue;
   const p=base.states.map((label,i)=>(match.filter(r=>r.after[d]===label).length+8*base.learned[i])/(match.length+8));
   const t=s.trust.get(key([d,feature]))??{n:0,gain:0};expect.push({feature,value,probabilities:p,matching:match.length,other:other.length,trustCount:t.n,meanGain:t.n?t.gain/t.n:0});
  }
  a.deepEqual(z.experts,expect);checks++;
  const winner=expect.filter(e=>e.trustCount>=8&&e.meanGain>=.02).sort((a,b)=>b.meanGain-a.meanGain||a.feature.localeCompare(b.feature))[0]??null;
  a.equal(z.chosen,winner?.feature??null);a.deepEqual(z.selected,winner?.probabilities??base.learned);a.ok(Math.abs(z.selected.reduce((n,p)=>n+p,0)-1)<1e-10);checks+=3;
 }
 forecasts.push({actor:q.actor,epoch:q.epoch,...x.forecast});s.pending.set(q.at,{q,forecast:x.forecast});
 const expected=[];
 for(const r of x.resolved){const p=s.pending.get(r.at);a.ok(p);checks++;a.deepEqual(r.body,p.q.body);a.deepEqual(r.context,p.q.context);a.deepEqual(r.after,q.body);a.deepEqual(r.estimates,p.forecast.estimates);checks+=4;
  receipts.push({actor:q.actor,epoch:q.epoch,...r});
  for(const d of ds){const z=r.estimates[d],actual=q.body[d],idx=z.states.indexOf(actual);
   for(const t of [all,byActor[q.actor]??=stats(),byDimension[d]??=stats()])add(t,z,actual);if(r.at%30===0)add(nonoverlap,z,actual);
   if(z.chosen!==null)selectedFeatures[z.chosen]=(selectedFeatures[z.chosen]??0)+1;
   if(actual!==r.body[d]&&idx>=0&&z.matchedCount>=5&&z.learned[idx]<.15)broad[d]=(broad[d]??0)+1;
   if(s.previous&&s.previous[d]===r.body[d]&&actual!==r.body[d]){
    const type=idx<0?'novel-body-value':z.matchedCount>=5&&z.learned[idx]<.15?'unexpected-known-transition':null;
    if(type){const event={dimension:d,from:r.body[d],actual,at:q.at,forecastAt:r.at,type,probability:idx<0?null:z.learned[idx],matchedCount:z.matchedCount,cause:'unknown'};expected.push(event);onsets[type]=(onsets[type]??0)+1;}
   }
   if(r.at%30===0)for(const e of z.experts){const k=key([d,e.feature]),old=s.trust.get(k)??{n:0,gain:0};s.trust.set(k,{n:old.n+1,gain:old.gain+(brier(z.states,z.learned,actual)-brier(z.states,e.probabilities,actual))});}
  }
  s.past.push({at:r.at,ended:r.ended,body:r.body,context:r.context,after:r.after});if(s.past.length>256)s.past.shift();s.pending.delete(r.at);
 }
 // Trust accumulation's operation order must match the model.
 a.deepEqual(x.surprises,expected);checks++;for(const r of expected)surprises.push({actor:q.actor,epoch:q.epoch,...r});s.previous=q.body;s.last=q.at;
 // Compare trust numerically rather than bit pattern: independent addition order.
 for(const [k,t] of Object.entries(s.model.trust())){const expected=s.trust.get(k);a.equal(t.n,expected.n);a.ok(Math.abs(t.gain-expected.gain)<1e-9);checks+=2;}
}
for(const [field,computed] of [['contextForecasts',forecasts],['contextReceipts',receipts],['contextSurprises',surprises]]){a.deepEqual(j[field],computed);checks++;}
a.equal(new Set(surprises.map(s=>key([s.actor,s.epoch,s.dimension,s.at]))).size,surprises.length);checks++;
const result={checks,forecasts:forecasts.length,receipts:receipts.length,projectionDifferences:projections,metrics:all,nonoverlap,byActor,byDimension,selectedFeatures,broadLowProbabilityWindows:broad,onsets,surprises,forecastHash:hash(forecasts),receiptHash:hash(receipts)};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,forecasts:forecasts.length,receipts:receipts.length,projectionDifferences:projections,metrics:all,nonoverlap,selectedFeatures,broad,onsets},null,2));
