import fs from 'node:fs';import a from 'node:assert/strict';
import {createOzarkWorldGeometry} from '../route-choice-v1/fresh/source/src/ozark-world-geometry.js';
import {createResearchRockRecesses} from './research-rock-recess.mjs';
const g=createOzarkWorldGeometry(),layer=createResearchRockRecesses(g),runs=process.argv.slice(3).map(p=>JSON.parse(fs.readFileSync(p)));
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const results=[];
for(const r of runs){
 const agents=[];
 for(const actor of r.final.map(x=>x.id)){
  const body=r.bodySamples.filter(x=>x.actor===actor),seen=new Set(),seenBeforeWarning=new Set(),seenDuringDanger=new Set(),cover=new Set(),opportunities=[];
  let previous=null,coveredSamples=0,seenSamples=0;
  for(const z of body){
   const p=z.position,visible=layer.observe(p),inside=layer.covers(p);
   const warning=['shivering','dangerously cold'].includes(z.body.thermal);
   for(const v of visible){
    ok(Math.hypot(v.position.x-p.x,v.position.y-p.y)<=400);ok(g.lineOfSight(p,v.position));
    eq(Object.keys(v).sort(),['appearance','id','motion','position']);
    if(!seen.has(v.id))opportunities.push({t:z.t,position:p,thermal:z.body.thermal,cue:v});
    seen.add(v.id);if(!warning)seenBeforeWarning.add(v.id);if(warning)seenDuringDanger.add(v.id);
   }
   if(visible.length)seenSamples++;
   if(inside){cover.add(inside.id);coveredSamples++;ok(Math.hypot(inside.center.x-p.x,inside.center.y-p.y)+10<=inside.radius);}
  }
  agents.push({actor,visibleDistinct:seen.size,visibleBeforeWarning:seenBeforeWarning.size,visibleDuringWarning:seenDuringDanger.size,visibleSamplePositions:seenSamples,coveredDistinct:cover.size,coveredSamplePositions:coveredSamples,firstVisible:opportunities[0]??null,firstWarningVisible:opportunities.find(x=>['shivering','dangerously cold'].includes(x.thermal))??null});
 }
 results.push({seed:r.site.ecologySeed,agents});
}
const result={checks,results,policyChanged:false,hostAffordancePrototype:true,interpretation:'Counterfactual geometry projected on historical positions only; not actual agent observations, decisions, or outcomes.'};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
