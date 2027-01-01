import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOwnBodyForecast} from './own-body-forecast.mjs';import {predictStateDistribution} from './distribution.mjs';import {createBodyHorizon} from './horizon.mjs';
const j=JSON.parse(fs.readFileSync(process.argv[2])),dimensions=Object.keys(j.bodySamples[0].body).filter(d=>d!=='activity'),scopes=new Map();let checks=0,forecasts=0,resolved=0,dims=0,unseen=0;const records=[],totals={persistence:0,base:0,learned:0};
for(const r of j.bodySamples){const scope=JSON.stringify([r.actor,r.epoch]);let s=scopes.get(scope);if(!s){s={sequence:0,past:[],last:null,model:createOwnBodyForecast(r.actor,'verified-body-host',r.epoch,dimensions,(_,x)=>x?.provenance==='own-native-sample'?x.record:null),horizon:createBodyHorizon(r.actor,r.epoch,dimensions)};scopes.set(scope,s);}
 const at=r.t/60,body=Object.fromEntries(dimensions.map(d=>[d,r.body[d]])),q={actor:r.actor,session:'verified-body-host',epoch:r.epoch,sequence:++s.sequence,at,lifecycle:r.lifecycle,body};
 if(r.lifecycle!=='AWAKE'||s.last!==null&&at-s.last!==10){s.past=[];s.horizon.reset();s.last=null;}
 const p=s.model.observe({provenance:'own-native-sample',record:q});a.ok(p);checks++;if(r.lifecycle!=='AWAKE'){a.equal(p.forecast,null);checks++;continue;}
 const old=s.horizon.observe({actor:r.actor,epoch:r.epoch,at,lifecycle:r.lifecycle,body});a.ok(old);forecasts++;
 for(const d of dimensions){const {candidate,...expect}=predictStateDistribution(body[d],s.past.filter(x=>x.ended<at).map(x=>({from:x.before[d],after:x.after[d]})));a.deepEqual(p.forecast.estimates[d],expect);a.ok(Math.abs(p.forecast.estimates[d].learned[0]-(1-old.forecast.estimates[d].state))<1e-12);checks+=2;}
 a.equal(p.resolved.length,old.resolved.length);checks++;
 for(const x of p.resolved){resolved++;for(const d of dimensions){const pred=x.estimates[d];let i=pred.states.indexOf(x.after[d]);if(i<0){i=pred.states.indexOf(null);unseen++;}for(const k of Object.keys(totals))totals[k]+=pred[k].reduce((z,v,ix)=>z+(v-Number(i===ix))**2,0);dims++;}
  s.past.push({at:x.at,ended:x.ended,before:x.before,after:x.after});if(s.past.length>256)s.past.shift();records.push({actor:r.actor,epoch:r.epoch,...x});}
 s.last=at;a.deepEqual(s.model.inspect(),s.past);checks++;
}
const result={checks,forecasts,resolved,dimensions:dims,unseen,totals,recordsHash:createHash('sha256').update(JSON.stringify(records)).digest('hex')};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
