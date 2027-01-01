import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),out=[];
for(let i=3;i<process.argv.length;i+=2){
 const short=JSON.parse(fs.readFileSync(process.argv[i])),full=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(short.site,full.site);eq(short.plannedSeconds,60);eq(full.plannedSeconds,900);eq(short.proofDiagnostics.length,0);const cut=3600,prefix={};
 for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','peerRouteQueries','appraisalEvents','spatialQueries','noveltyQueries','sampleQueries','needQueries','thermalQueries','jointChoices','peerAppearanceSelections','metabolicReceipts','authenticBodyFeedback','chainReceipts','socialPredictions','archiveForecasts']){
  ok(Array.isArray(short[f])&&Array.isArray(full[f]));const pred=x=>Number.isFinite(x.t)&&x.t<cut&&(f!=='contacts'||x.endTick<cut),x=short[f].filter(pred);eq(full[f].filter(pred),x,f);prefix[f]={count:x.length,hash:hash(x)};
 }
 for(const p of short.observedChangeLive){const x=full.observedChangeLive.find(y=>same(y.scope,p.scope));ok(x);eq(x.witnesses.filter(z=>z.end<cut),p.witnesses.filter(z=>z.end<cut));eq(x.queries.filter(z=>z.t<cut),p.queries.filter(z=>z.t<cut));eq(x.training.filter(z=>z.recognizedTick<cut),p.training.filter(z=>z.recognizedTick<cut));}
 for(const p of short.visibilityLive){const x=full.visibilityLive.find(y=>same(y.scope,p.scope));ok(x);eq(x.queries.filter(z=>z.t<cut),p.queries.filter(z=>z.t<cut));eq(x.training.filter(z=>z.recognizedTick<cut),p.training.filter(z=>z.recognizedTick<cut));}
 for(const p of short.interventionLive??[]){const x=full.interventionLive.find(y=>same(y.scope,p.scope));ok(x);eq(x.records.filter(z=>z.record.recognizedTick<cut),p.records.filter(z=>z.record.recognizedTick<cut));eq(x.predictions.filter(z=>z.t<cut),p.predictions.filter(z=>z.t<cut));}
 out.push({seed:short.site.ecologySeed,variant:short.interventionLive?'instrumented':'raw',seconds:60,prefix,privateSensoryPrefixExact:true});
}
const result={checks,authority:false,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,variant:x.variant,fields:Object.keys(x.prefix).length,privateSensoryPrefixExact:x.privateSensoryPrefixExact}))}));
