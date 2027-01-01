import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createOwnActivityConditionedForecast} from './own-activity-conditioned-forecast.mjs';import {createOwnBodyForecast} from './own-body-forecast.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),brier=(p,states,actual)=>{const i=states.includes(actual)?states.indexOf(actual):states.indexOf(null);return p.reduce((s,v,k)=>s+(v-Number(k===i))**2,0);};let checks=0;
const out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),dimensions=Object.keys(d.bodySamples[0].body).filter(x=>x!=='activity'),scopes=new Map(),reports=[];
 for(const r of d.bodySamples){
  // Only own qualitative samples enter either model. Numerical physiology
  // and peer state intentionally not read by this evaluation.
  const k=JSON.stringify([r.actor,r.epoch]);if(!scopes.has(k))scopes.set(k,{seq:0,model:createOwnActivityConditionedForecast(r.actor,'own-native-body',r.epoch,dimensions,(_,x)=>x),baseline:createOwnBodyForecast(r.actor,'own-native-body',r.epoch,dimensions,(_,x)=>x),resolved:[],forecasts:0});const s=scopes.get(k);
  const q={actor:r.actor,session:'own-native-body',epoch:r.epoch,sequence:++s.seq,at:r.t/60,lifecycle:r.lifecycle,body:structuredClone(r.body)},p=s.model.observe(q),b=s.baseline.observe(q);
  a.deepEqual(p.baseline,b,'exact prior portable body forecast');checks++;if(!p.forecast)continue;s.forecasts++;
  for(const k of dimensions){const x=p.forecast.estimates[k];a.ok(Math.abs(x.context.reduce((a,b)=>a+b,0)-1)<1e-9&&x.context.every(v=>v>=0&&v<=1));a.deepEqual(x.baseline,b.forecast.estimates[k].learned);checks+=2;}
  for(const x of p.resolved){a.equal(x.ended-x.at,30);checks++;s.resolved.push(x);}
  a.deepEqual(s.model.baselineInspect(),s.baseline.inspect());checks++;
 }
 for(const [k,s] of scopes){const [actor,epoch]=JSON.parse(k),summary={},windows=[];let end=-Infinity;for(const r of s.resolved){if(r.at>=end){windows.push(r);end=r.ended;}}
  function aggregate(rs,dim){const z={n:0,contextSupported:0,contextSelected:0,baseline:0,context:0,selected:0,deltaWhenSelected:0,energyRisk:{n:0,events:0,knownWindows:0,knownEvents:0,unknownActualEvents:0,abstainedUnknownState:0,baseline:0,context:0,selected:0}};for(const r of rs){const p=r.estimates[dim],actual=r.after[dim];z.n++;if(p.matchedCount>=2)z.contextSupported++;if(p.choice==='context')z.contextSelected++;for(const mode of ['baseline','context','selected'])z[mode]+=brier(p[mode],p.states,actual);if(p.choice==='context')z.deltaWhenSelected+=brier(p.selected,p.states,actual)-brier(p.baseline,p.states,actual);
   if(dim==='energy'&&['waning','low'].includes(r.before.energy)){const e=z.energyRisk,y=Number(actual==='depleted'),i=p.states.indexOf('depleted');e.n++;e.events+=y;if(i<0){e.abstainedUnknownState++;e.unknownActualEvents+=y;}else{e.knownWindows++;e.knownEvents+=y;for(const mode of ['baseline','context','selected'])e[mode]+=(p[mode][i]-y)**2;}}}
   return z;}
  for(const dim of dimensions)summary[dim]={all:aggregate(s.resolved,dim),nonoverlap:aggregate(windows,dim),afterInitial:aggregate(s.resolved.filter(r=>r.at>=1440),dim),afterInitialNonoverlap:aggregate(windows.filter(r=>r.at>=1440),dim)};
  reports.push({actor,epoch,forecasts:s.forecasts,resolved:s.resolved.length,nonoverlapping:windows.length,summary,retained:s.model.stats(),resolvedHash:hash(s.resolved)});
 }
 out.push({seed:d.site.ecologySeed,seconds:d.seconds,reports});console.log(JSON.stringify({seed:d.site.ecologySeed,seconds:d.seconds,energy:reports.map(r=>({actor:r.actor,all:r.summary.energy.all,nonoverlap:r.summary.energy.nonoverlap})),totalSelected:reports.reduce((n,r)=>n+Object.values(r.summary).reduce((z,d)=>z+d.nonoverlap.contextSelected,0),0)}));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
