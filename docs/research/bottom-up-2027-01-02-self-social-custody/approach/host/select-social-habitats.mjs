import {researchFruitFamily,enableResearchFruitPhenotypes} from './source/src/research-fruit-phenotypes.js';
// Fixed fresh ecology seeds; select purely from static spatial resource
// gradients, before observing any agent decisions or outcomes.
import a from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkEcology,validateOzarkEcology} from './source/src/ozark-ecology.js';
import {describeEcologyObject} from './source/src/ecology.js';
import {nearbyOzarkWaterSources} from './source/src/ozark-water-sources.js';
import {CONFIG,NPC_RULES} from './source/src/config.js';import {cue,distance as d} from './peer-cue.mjs';
const g=createOzarkWorldGeometry(),read=p=>JSON.parse(fs.readFileSync(p)),old=read('excluded-starts.json');
const presets=[{seed:74275,band:'mosaic-rich-observed-detail-variety',low:.75,high:1},{seed:74276,band:'mosaic-moderate-observed-detail-variety',low:.35,high:.75}],panel=[],summaries=[];
const V=NPC_RULES.visionRadius,hash=x=>createHash('sha256').update(x).digest('hex'),see=(p,q)=>d(p,q)<=V&&g.lineOfSight(p,q),dry=p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground'&&old.every(z=>d(p,z)>=400);
for(const config of presets){
 const eco=createOzarkEcology(g,config.seed,0,{finiteAquatic:true,resourceMosaic:true}),digest=hash(JSON.stringify(eco));validateOzarkEcology(eco,g,{seed:config.seed,elapsed:0,finiteAquatic:true});a.equal(hash(JSON.stringify(eco)),digest);enableResearchFruitPhenotypes(eco,'physical-rich');a.equal(hash(JSON.stringify(eco)),digest);
 const environment={ecology:eco},plantById=new Map(eco.plants.map(p=>[p.id,p])),plants=eco.plants.map(p=>describeEcologyObject(eco,p.id)).filter(o=>o?.scene==='valley'&&o.motion==='still'&&o.count>0&&cue(o)),keys=new Set(),waterCache=new Map(),localCache=new Map(),candidates=[];
 const water=p=>{const id=JSON.stringify(p);if(!waterCache.has(id))waterCache.set(id,nearbyOzarkWaterSources(p,V,g,environment).filter(x=>x.available).map(x=>({id:x.id,x:x.x,y:x.y,distance:d(p,x)})));return waterCache.get(id);};
 const local=p=>{const id=JSON.stringify(p);if(!localCache.has(id))localCache.set(id,plants.filter(o=>see(p,o.position)));return localCache.get(id);};
 for(const p of plants){
  const x0=Math.round(p.position.x/40)*40,y0=Math.round(p.position.y/40)*40;
  for(let dx=-80;dx<=80;dx+=40)for(let dy=-80;dy<=80;dy+=40){
   const mira={x:x0+dx,y:y0+dy};if(!dry(mira)||d(mira,p.position)>80||!see(mira,p.position))continue;
   const mw=water(mira);if(!mw.length)continue;const mv=local(mira);
   for(const [x,y] of [[80,0],[-80,0],[0,80],[0,-80],[80,80],[-80,80],[80,-80],[-80,-80],[160,0],[-160,0],[0,160],[0,-160],[120,120],[-120,120],[120,-120],[-120,-120]]){
    const aster={x:mira.x+x,y:mira.y+y};if(!dry(aster)||!see(mira,aster)||!see(aster,mira)||panel.some(z=>[z.mira,z.aster].some(v=>d(v,aster)<700||d(v,mira)<700)))continue;
    const aw=water(aster);if(!aw.length)continue;const sharedWater=mw.filter(x=>aw.some(y=>y.id===x.id));if(!sharedWater.length)continue;const k=JSON.stringify([mira,aster]);if(keys.has(k))continue;keys.add(k);
    const av=local(aster),ids=new Set(av.map(o=>o.id)),common=mv.filter(o=>ids.has(o.id));if(!common.length)continue;
    const ripe=x=>{const p=plantById.get(x.id);return p&&['apple_tree','bramble'].includes(p.kind)&&p.quantity>0;};
    const mRipe=mv.filter(ripe),aRipe=av.filter(ripe),mNear=mRipe.filter(x=>d(mira,x.position)<=80),aNear=aRipe.filter(x=>d(aster,x.position)<=80);
    if(!mNear.length||!aNear.length)continue;
    const both=[...new Map([...mv,...av].map(o=>[o.id,o])).values()],forms=[...new Set(both.map(o=>JSON.stringify([o.appearance.shape,o.appearance.color,o.appearance.texture,o.appearance.details??null])))].sort();
    const shape=o=>JSON.stringify([o.appearance.shape,o.appearance.color,o.appearance.texture,o.appearance.details??null]),mf=[...new Set(mv.map(shape))],af=[...new Set(av.map(shape))],miraExclusive=mf.filter(x=>!af.includes(x)),asterExclusive=af.filter(x=>!mf.includes(x));
    const family=x=>researchFruitFamily(config.seed,plantById.get(x.id),'physical-rich')?.name;const mFamilies=[...new Set(mRipe.map(family))],aFamilies=[...new Set(aRipe.map(family))],families=[...new Set([...mFamilies,...aFamilies])],nearFamilies=[...new Set([...mNear,...aNear].map(family))];
    candidates.push({families,mFamilies,aFamilies,nearFamilies,mNear:mNear.map(x=>x.id),aNear:aNear.map(x=>x.id),miraExclusive,asterExclusive,miraForms:mf,asterForms:af,mira,aster,ecologySeed:config.seed,ecologyDigest:digest,initialVisibleWater:{mira:mw[0],aster:aw[0]},unionPlantCount:both.length,sharedSources:common.length,sharedForms:[...new Set(common.map(o=>JSON.stringify([o.appearance.shape,o.appearance.color,o.appearance.texture,o.appearance.details??null])))].sort(),sharedVisibleWater:sharedWater.map(x=>x.id).sort(),forms,hash:hash('2027-01-02-observed-custody-approach-static-only:'+config.seed+':'+k)});
   }
  }
 }
 // Rank positions by visible plant density (not their type/value, no action
 // outcomes); choose a fixed quantile band and deterministic lowest hash.
 candidates.sort((a,b)=>a.unionPlantCount-b.unionPlantCount||a.hash.localeCompare(b.hash));
 const lo=candidates[Math.floor(config.low*Math.max(0,candidates.length-1))]?.unionPlantCount,hi=candidates[Math.floor(config.high*Math.max(0,candidates.length-1))]?.unionPlantCount;
 const band=candidates.filter(x=>x.unionPlantCount>=lo&&x.unionPlantCount<=hi).sort((a,b)=>a.hash.localeCompare(b.hash));
 // Fixed perceptual diversity only: no species value or trajectory.
 const q=band.filter(z=>z.families.length>=3&&z.nearFamilies.length>=1&&(z.miraExclusive.length+z.asterExclusive.length)>=1).sort((a,b)=>b.forms.length-a.forms.length||(b.miraExclusive.length+b.asterExclusive.length)-(a.miraExclusive.length+a.asterExclusive.length)||a.hash.localeCompare(b.hash));
 const selected=q[0];
 if(selected){
  // Diagnostic only, not part of selection: both agents' initial visible
  // mobile forms, no type/value information enters the rule.
  const animals=eco.animals.map(x=>describeEcologyObject(eco,x.id)).filter(o=>o?.scene==='valley'&&o.count>0&&cue(o));
  const aster=animals.filter(o=>see(selected.aster,o.position)),mira=animals.filter(o=>see(selected.mira,o.position)),union=[...new Map([...aster,...mira].map(o=>[o.id,o])).values()];
  panel.push({...selected,band:config.band,seed:88993+panel.length,communication:1893+panel.length,initialMobileObservation:{aster:aster.length,mira:mira.length,shared:aster.filter(x=>mira.some(y=>y.id===x.id)).length,forms:[...new Set(union.map(x=>JSON.stringify([x.appearance.shape,x.appearance.texture])))].sort()}});
 }
 summaries.push({seed:config.seed,band:config.band,candidates:candidates.length,lowPlantCount:lo??null,highPlantCount:hi??null,densityQualified:band.length,diversityQualified:q.length,maxVisible:candidates.reduce((n,x)=>Math.max(n,x.families.length),0),maxNear:candidates.reduce((n,x)=>Math.max(n,x.nearFamilies.length),0),minimumVisibleFruitFamilies:3,minimumNearFruitFamilies:1,selected:panel.find(x=>x.ecologySeed===config.seed)??null});
 console.log(JSON.stringify(summaries.at(-1)));
}
fs.writeFileSync('observation-pause-holdout-panel.json',JSON.stringify(panel,null,2)+'\n');fs.writeFileSync('observation-pause-holdout-selection.json',JSON.stringify({presets,excludedStarts:old.length,summaries,panel},null,2)+'\n');
