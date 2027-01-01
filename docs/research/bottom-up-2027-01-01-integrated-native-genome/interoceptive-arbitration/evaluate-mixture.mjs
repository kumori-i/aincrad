import fs from 'node:fs';import a from 'node:assert/strict';
import {createBodyTransitionPredictor} from './body-transition.mjs';import {createBodyHorizon} from './horizon.mjs';import {createForecastMixture} from './mixture.mjs';
const input=JSON.parse(fs.readFileSync(process.argv[3])),mode=process.argv[2];a.ok(['action','horizon'].includes(mode));
const experts=mode==='action'?['persistence','general','state','control','action']:['persistence','general','state','dwell','history'];
const stats=()=>({n:0,changes:0,score:Object.fromEntries([...experts,'mixture'].map(k=>[k,0])),changedScore:Object.fromEntries([...experts,'mixture'].map(k=>[k,0])),unchangedScore:Object.fromEntries([...experts,'mixture'].map(k=>[k,0]))});
const totals=stats(),byActor={},byDimension={},scopes=new Map();
const probs=z=>Object.fromEntries(experts.map(k=>[k,k==='persistence'?0:z[k]]));
function forecast(s,estimates){return Object.fromEntries(Object.entries(estimates).map(([d,z])=>[d,s.mix.forecast(d,probs(z))]));}
function score(s,actor,estimates,forecasts,actual){
 for(const [d,z] of Object.entries(estimates)){const y=Number(actual[d]!==z.from),p={...probs(z),mixture:forecasts[d].p};for(const t of [totals,byActor[actor]??=stats(),byDimension[d]??=stats()]){t.n++;t.changes+=y;for(const [k,v] of Object.entries(p)){const l=(v-y)**2;t.score[k]+=l;t[y?'changedScore':'unchangedScore'][k]+=l;}}
  s.mix.observe(d,probs(z),y);
 }
}
if(mode==='action'){
 const groups=new Map();for(const r of input.samples){const k=JSON.stringify([r.actor,r.token.session,r.token.epoch]);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
 for(const [k,rs] of groups){const f=rs[0],s={mix:createForecastMixture(experts),model:createBodyTransitionPredictor(f.actor,f.token.session,f.token.epoch,(_,x)=>x),pending:[]};scopes.set(k,s);
  for(const r of rs.sort((a,b)=>a.at-b.at)){for(const x of s.pending.filter(x=>x.r.ended<r.at))score(s,x.r.actor,x.p.estimates,x.forecast,x.r.bodyAfter);s.pending=s.pending.filter(x=>x.r.ended>=r.at);
   const p=s.model.predict({actor:r.actor,token:r.token,scene:r.scene,at:r.at,verb:r.verb,bodyBefore:r.bodyBefore});s.pending.push({r,p,forecast:forecast(s,p.estimates)});a.deepEqual(s.model.receive(r),r);}
  for(const x of s.pending)score(s,x.r.actor,x.p.estimates,x.forecast,x.r.bodyAfter);
 }
}else{
 const dimensions=Object.keys(input.bodySamples[0].body).filter(d=>d!=='activity');
 for(const r of input.bodySamples){
  const k=JSON.stringify([r.actor,r.epoch]);let s=scopes.get(k);if(!s){s={mix:createForecastMixture(experts),model:createBodyHorizon(r.actor,r.epoch,dimensions),forecasts:new Map()};scopes.set(k,s);}
  if(r.lifecycle!=='AWAKE'){s.model.reset();s.mix=createForecastMixture(experts);s.forecasts.clear();continue;}
  const at=r.t/60;
  const p=s.model.observe({actor:r.actor,epoch:r.epoch,lifecycle:r.lifecycle,body:r.body,at});a.ok(p);s.forecasts.set(at,forecast(s,p.forecast.estimates));
  for(const x of p.resolved){const pred=s.forecasts.get(x.at);a.ok(pred);score(s,r.actor,x.estimates,pred,Object.fromEntries(dimensions.map(d=>[d,x.dimensions[d].after])));s.forecasts.delete(x.at);}
  for(const t of s.forecasts.keys())if(t<at-30)s.forecasts.delete(t);
 }
}
const result={mode,metrics:totals,byActor,byDimension,finalWeights:Object.fromEntries([...scopes].map(([k,s])=>[k,s.mix.inspect()]))};
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({mode,metrics:totals},null,2));
