// Fixed fresh ecology seeds; select purely from static spatial resource
// gradients, before observing any agent decisions or outcomes.
import a from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {createResearchRockRecesses} from './source/src/research-rock-recess.mjs';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkEcology,validateOzarkEcology} from './source/src/ozark-ecology.js';
import {describeEcologyObject} from './source/src/ecology.js';
import {nearbyOzarkWaterSources} from './source/src/ozark-water-sources.js';
import {CONFIG,NPC_RULES} from './source/src/config.js';import {cue,distance as d} from './peer-cue.mjs';
const g=createOzarkWorldGeometry(),read=p=>JSON.parse(fs.readFileSync(p)),old=read('gradient-prior-starts.json').coordinates;
old.push(...read('repeated-panel.json').flatMap(p=>[p.mira,p.aster]),...read('body-context-panel.json').flatMap(p=>[p.mira,p.aster]));
old.push(...read('resource-gradient-panel.json').flatMap(p=>[p.mira,p.aster]),...read('prepared-holdout-panel.json').flatMap(p=>[p.mira,p.aster]));
old.push(...read('prior-rich-social-panel.json').flatMap(p=>[p.mira,p.aster]));
old.push(...read('prior-rich-holdout-panel.json').flatMap(p=>[p.mira,p.aster]));
old.push(...read('prior-social-choice-panel.json').flatMap(p=>[p.mira,p.aster]));
old.push(...read('prior-sample-holdout-panel.json').flatMap(p=>[p.mira,p.aster]));
old.push(...read('prior-need-judgment-panel.json').flatMap(p=>[p.mira,p.aster]));
old.push(...read('mobile-rich-panel.json').flatMap(p=>[p.mira,p.aster]));
old.push(...read('third-mobile-panel.json').flatMap(p=>[p.mira,p.aster]));
old.push(...read('diverse-need-panel.json').flatMap(p=>[p.mira,p.aster]));
old.push(...read('generic-spatial-panel.json').flatMap(p=>[p.mira,p.aster]));
const presets=[{seed:74223,band:'rich-shared-visible-features',low:.75,high:1},{seed:74224,band:'moderate-shared-visible-features',low:.35,high:.75}],panel=[],summaries=[];
const layer=createResearchRockRecesses(g),featureCache=new Map();
const visibleFeatures=p=>{const k=JSON.stringify(p);if(!featureCache.has(k))featureCache.set(k,layer.observe(p,NPC_RULES.visionRadius));return featureCache.get(k);};
const V=NPC_RULES.visionRadius,hash=x=>createHash('sha256').update(x).digest('hex'),see=(p,q)=>d(p,q)<=V&&g.lineOfSight(p,q),dry=p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground'&&old.every(z=>d(p,z)>=400);
for(const config of presets){
 const eco=createOzarkEcology(g,config.seed,0,{finiteAquatic:true}),digest=hash(JSON.stringify(eco));validateOzarkEcology(eco,g,{seed:config.seed,elapsed:0,finiteAquatic:true});a.equal(hash(JSON.stringify(eco)),digest);
 const environment={ecology:eco},plants=eco.plants.map(p=>describeEcologyObject(eco,p.id)).filter(o=>o?.scene==='valley'&&o.motion==='still'&&o.count>0&&cue(o)),keys=new Set(),waterCache=new Map(),localCache=new Map(),candidates=[];
 const water=p=>{const id=JSON.stringify(p);if(!waterCache.has(id))waterCache.set(id,nearbyOzarkWaterSources(p,V,g,environment).filter(x=>x.available).map(x=>({id:x.id,x:x.x,y:x.y,distance:d(p,x)})));return waterCache.get(id);};
 const local=p=>{const id=JSON.stringify(p);if(!localCache.has(id))localCache.set(id,plants.filter(o=>see(p,o.position)));return localCache.get(id);};
 for(const p of plants){
  const x0=Math.round(p.position.x/40)*40,y0=Math.round(p.position.y/40)*40;
  for(let dx=-80;dx<=80;dx+=40)for(let dy=-80;dy<=80;dy+=40){
   const mira={x:x0+dx,y:y0+dy};if(!dry(mira)||d(mira,p.position)>80||!see(mira,p.position))continue;
   const mw=water(mira);if(!mw.length)continue;const mv=local(mira);
   for(const [x,y] of [[80,0],[-80,0],[0,80],[0,-80],[80,80],[-80,80],[80,-80],[-80,-80]]){
    const aster={x:mira.x+x,y:mira.y+y};if(!dry(aster)||!see(mira,aster)||!see(aster,mira)||panel.some(z=>[z.mira,z.aster].some(v=>d(v,aster)<700||d(v,mira)<700)))continue;
    const aw=water(aster);if(!aw.length)continue;const sharedWater=mw.filter(x=>aw.some(y=>y.id===x.id));if(!sharedWater.length)continue;const k=JSON.stringify([mira,aster]);if(keys.has(k))continue;keys.add(k);
    const av=local(aster),ids=new Set(av.map(o=>o.id)),common=mv.filter(o=>ids.has(o.id));if(!common.length)continue;
    const both=[...new Map([...mv,...av].map(o=>[o.id,o])).values()],forms=[...new Set(both.map(o=>JSON.stringify([o.appearance.shape,o.appearance.texture])))].sort();
    candidates.push({mira,aster,ecologySeed:config.seed,ecologyDigest:digest,initialVisibleWater:{mira:mw[0],aster:aw[0]},unionPlantCount:both.length,sharedSources:common.length,sharedForms:[...new Set(common.map(o=>JSON.stringify([o.appearance.shape,o.appearance.texture])))].sort(),sharedVisibleWater:sharedWater.map(x=>x.id).sort(),forms,hash:hash('2027-01-01-context-holdout-v1:'+config.seed+':'+k)});
   }
  }
 }
 // Rank positions by visible plant density (not their type/value, no action
 // outcomes); choose a fixed quantile band and deterministic lowest hash.
 candidates.sort((a,b)=>a.unionPlantCount-b.unionPlantCount||a.hash.localeCompare(b.hash));
 const lo=candidates[Math.floor(config.low*Math.max(0,candidates.length-1))]?.unionPlantCount,hi=candidates[Math.floor(config.high*Math.max(0,candidates.length-1))]?.unionPlantCount;
 const band=candidates.filter(x=>x.unionPlantCount>=lo&&x.unionPlantCount<=hi).sort((a,b)=>a.hash.localeCompare(b.hash));
 // Fixed perceptual diversity only: no species value or trajectory.
 const q=band.filter(z=>z.sharedForms.length>=2).map(z=>{const a=visibleFeatures(z.aster),m=visibleFeatures(z.mira),union=[...new Set([...a,...m].map(c=>c.id))],shared=a.filter(c=>m.some(d=>d.id===c.id));return {...z,sharedVisibleFeatures:shared.length,unionVisibleFeatures:union.length};}).filter(z=>z.sharedVisibleFeatures>=1&&z.unionVisibleFeatures>=2).sort((a,b)=>a.hash.localeCompare(b.hash));
 const selected=q[0];
 if(selected){
  // Diagnostic only, not part of selection: both agents' initial visible
  // mobile forms, no type/value information enters the rule.
  const animals=eco.animals.map(x=>describeEcologyObject(eco,x.id)).filter(o=>o?.scene==='valley'&&o.count>0&&cue(o));
  const aster=animals.filter(o=>see(selected.aster,o.position)),mira=animals.filter(o=>see(selected.mira,o.position)),union=[...new Map([...aster,...mira].map(o=>[o.id,o])).values()];
  panel.push({...selected,band:config.band,seed:76622+panel.length,communication:1512+panel.length,initialMobileObservation:{aster:aster.length,mira:mira.length,shared:aster.filter(x=>mira.some(y=>y.id===x.id)).length,forms:[...new Set(union.map(x=>JSON.stringify([x.appearance.shape,x.appearance.texture])))].sort()}});
 }
 summaries.push({seed:config.seed,band:config.band,candidates:candidates.length,lowPlantCount:lo??null,highPlantCount:hi??null,densityQualified:band.length,diversityQualified:q.length,minimumSharedForms:2,minimumSharedVisibleFeatures:1,minimumUnionVisibleFeatures:2,selected:panel.find(x=>x.ecologySeed===config.seed)??null});
 console.log(JSON.stringify(summaries.at(-1)));
}
fs.writeFileSync('context-holdout-panel.json',JSON.stringify(panel,null,2)+'\n');fs.writeFileSync('context-holdout-selection.json',JSON.stringify({presets,excludedStarts:old.length,summaries,panel},null,2)+'\n');
