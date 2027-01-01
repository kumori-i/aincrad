import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createOwnBodyForecast} from './own-body-forecast.mjs';import {predictStateDistribution} from './distribution.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2]));a.equal(j.seconds,1440);a.equal(j.site.ecologySeed,74195);a.equal(j.proofDiagnostics.length,0);
const dims=Object.keys(j.bodySamples[0].body).filter(k=>k!=='activity'),scopes=new Map(),forecasts=[],receipts=[],surprises=[];let checks=3,frozenNull=0;
const blank=()=>({n:0,changes:0,adaptive:0,frozen:0,persistence:0,adaptiveUnknown:0,frozenUnknown:0});
const totals=blank(),byActor={},byDimension={};
const score=(pred,vec,actual)=>{let i=pred.states.indexOf(actual);if(i<0)i=pred.states.indexOf(null);return vec.reduce((s,v,k)=>s+(v-Number(k===i))**2,0);};
for(const r of j.bodySamples){const k=JSON.stringify([r.actor,r.epoch]);let s=scopes.get(k);if(!s){s={model:createOwnBodyForecast(r.actor,'seeded-74195-native-body',r.epoch,dims,(_,x)=>x.provenance==='own-native-sample'?x.record:null),sequence:0,last:null,frozen:null,past:[],queries:new Map()};scopes.set(k,s);}
 const at=r.t/60,body=Object.fromEntries(dims.map(d=>[d,r.body[d]]));
 if(r.lifecycle!=='AWAKE'||s.last!==null&&at-s.last!==10){s.past=[];s.frozen=null;s.queries.clear();s.last=null;}
 if(at===720&&r.lifecycle==='AWAKE')s.frozen=s.past.filter(x=>x.ended<720);
 const v=s.model.observe({provenance:'own-native-sample',record:{actor:r.actor,session:'seeded-74195-native-body',epoch:r.epoch,sequence:++s.sequence,at,lifecycle:r.lifecycle,body}});a.ok(v);checks++;if(!v.forecast)continue;
 for(const d of dims){const {candidate,...p}=predictStateDistribution(body[d],s.past.filter(x=>x.ended<at).map(x=>({from:x.before[d],after:x.after[d]})));a.deepEqual(v.forecast.estimates[d],p);checks++;}
 forecasts.push({actor:r.actor,epoch:r.epoch,...v.forecast});
 if(at>=720){if(s.frozen!==null)s.queries.set(at,Object.fromEntries(dims.map(d=>[d,predictStateDistribution(body[d],s.frozen.map(x=>({from:x.before[d],after:x.after[d]})))])));else frozenNull++;}
 for(const x of v.resolved){receipts.push({actor:r.actor,epoch:r.epoch,...x});
  for(const d of dims){const p=x.estimates[d],actual=x.after[d],idx=p.states.indexOf(actual);
   if(actual!==x.before[d]&&idx>=0&&p.matchedCount>=5&&p.learned[idx]<.15)surprises.push({actor:r.actor,epoch:r.epoch,at:x.at,ended:x.ended,dimension:d,from:x.before[d],actual,p:p.learned[idx],prior:p.matchedCount});
   const f=s.queries.get(x.at)?.[d];if(!f)continue;
   for(const o of [totals,byActor[r.actor]??=blank(),byDimension[d]??=blank()]){o.n++;o.changes+=Number(actual!==x.before[d]);o.adaptive+=score(p,p.learned,actual);o.frozen+=score(f,f.learned,actual);o.persistence+=score(p,p.persistence,actual);o.adaptiveUnknown+=Number(idx<0);o.frozenUnknown+=Number(!f.states.includes(actual));}
  }
  s.queries.delete(x.at);s.past.push({at:x.at,ended:x.ended,before:x.before,after:x.after});if(s.past.length>256)s.past.shift();
 }
 s.last=at;
}
a.equal(forecasts.length,j.portableForecasts.length);a.equal(receipts.length,j.portableReceipts.length);checks+=2;
for(let i=0;i<forecasts.length;i++){a.deepEqual(forecasts[i],j.portableForecasts[i]);checks++;}
for(let i=0;i<receipts.length;i++){a.deepEqual(receipts[i],j.portableReceipts[i]);checks++;}
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),result={checks,forecasts:forecasts.length,receipts:receipts.length,forecastHash:hash(forecasts),receiptHash:hash(receipts),frozenNull,totals,byActor,byDimension,surprises};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,forecasts:forecasts.length,receipts:receipts.length,frozenNull,totals,byActor,surpriseCount:surprises.length},null,2));
