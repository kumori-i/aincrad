// Host-only feasibility audit, not an input to an agent or a new policy.
// Use the exact native weather clock and the most optimistic ambient bound:
// zero local elevation/cove offset, no shade, zero wetness. These choices
// can only warm the result under existing Ozark conditions.
import fs from 'node:fs';import a from 'node:assert/strict';
import {CONFIG,ENV_RULES} from './source/src/config.js';
import {createEnvironment,tickEnvironment,environmentHour,dailyTemperature} from './source/src/environment.js';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {getWorldRule} from './source/src/world-rules.js';
const runs=process.argv.slice(3).map(p=>JSON.parse(fs.readFileSync(p))),state=createOzarkState(createOzarkWorldGeometry(),{communicationSeed:1}),seed=state.environment.seed;
const env=createEnvironment(seed,{mode:'discovery',populate:false});
let checks=0;const ok=(q)=>{a.ok(q);checks++};
ok(env.settings.hourOverride===null&&env.settings.weatherOverride===null);
const times=new Set(runs.flatMap(x=>x.bodySamples.map(z=>z.t))),envelope=new Map(),threshold=14,weatherHours={};
for(let t=1;t<=Math.max(...times);t++){
 tickEnvironment(env,CONFIG.fixedStep);
 if(!times.has(t))continue;
 const hour=environmentHour(env),stillDry=dailyTemperature(hour)+env.weather.temperatureOffset+getWorldRule(env,'temperatureOffsetC');
 const openAirDry=stillDry-env.weather.wind*getWorldRule(env,'windMultiplier')*ENV_RULES.windCooling;
 ok(Number.isFinite(stillDry)&&Number.isFinite(openAirDry)&&openAirDry<=stillDry+1e-10);
 envelope.set(t,{t,at:env.elapsed,hour,weather:env.weather.kind,openAirDry,stillDry});
 weatherHours[env.weather.kind]=(weatherHours[env.weather.kind]??0)+1;
}
const analyses=[];
for(const r of runs){
 const agents=[];
 for(const actor of r.final.map(x=>x.id)){
  const body=r.bodySamples.filter(x=>x.actor===actor),danger=body.filter(x=>x.body.thermal==='dangerously cold'),warning=body.filter(x=>['shivering','dangerously cold'].includes(x.body.thermal)),first=danger[0];
  const summary=xs=>({count:xs.length,openAirEvenIfDryInsufficient:xs.filter(x=>envelope.get(x.t).openAirDry<threshold).length,evenDryWindlessInsufficient:xs.filter(x=>envelope.get(x.t).stillDry<threshold).length,weather:Object.fromEntries([...new Set(xs.map(x=>envelope.get(x.t).weather))].map(k=>[k,xs.filter(x=>envelope.get(x.t).weather===k).length]))});
  for(const x of body)ok(envelope.has(x.t));
  const possibleThermal=r.decisions.filter(x=>x.actor===actor&&x.need==='thermal');
  agents.push({actor,warning:summary(warning),danger:summary(danger),firstDanger:first?{...envelope.get(first.t),sensed:first.body.thermal}:null,lastDanger:danger.length?envelope.get(danger.at(-1).t):null,decisions:possibleThermal.length,finalWetness:body.at(-1)?.body.wetness});
 }
 analyses.push({ecologySeed:r.site.ecologySeed,agents});
}
const result={checks,weatherSeed:seed,sampledIntervals:times.size,threshold,weatherHours,analyses,hostRule:'Current persistent Ozark perception supplies no shelters; enter/exit shelter refused. Current shade only cools, local offsets nonpositive. Open-air dry maximum removes all local cooling except original weather wind. Dry windless maximum additionally removes wind, hypothetical not implemented.',agentAccess:false,policyChanged:false};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
