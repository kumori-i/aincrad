import a from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkEcology,validateOzarkEcology} from './source/src/ozark-ecology.js';
import {describeEcologyObject} from './source/src/ecology.js';
import {nearbyOzarkWaterSources} from './source/src/ozark-water-sources.js';
import {CONFIG,NPC_RULES} from './source/src/config.js';
import {cue,distance as d} from './peer-cue.mjs';
const g=createOzarkWorldGeometry(),old=JSON.parse(fs.readFileSync('prior-starts.json')).coordinates;
old.push(...JSON.parse(fs.readFileSync('old-habitat-panel.json')).flatMap(p=>[p.mira,p.aster]));
const V=NPC_RULES.visionRadius,R=NPC_RULES.collectionRange,seeds=[74194,74195,74196,74197],panel=[],summaries=[],identities={};
const hash=x=>createHash('sha256').update(x).digest('hex'),dry=p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground'&&old.every(z=>d(p,z)>=400),see=(p,q)=>d(p,q)<=V&&g.lineOfSight(p,q),form=o=>JSON.stringify([o.appearance.shape,o.appearance.texture]);
for(const seed of seeds){
 const eco=createOzarkEcology(g,seed,0,{finiteAquatic:true}),digest=hash(JSON.stringify(eco));validateOzarkEcology(eco,g,{seed,elapsed:0,finiteAquatic:true});a.equal(hash(JSON.stringify(eco)),digest);
 const environment={ecology:eco},plants=eco.plants.map(p=>describeEcologyObject(eco,p.id)).filter(p=>p?.scene==='valley'&&p.motion==='still'&&p.count>0&&cue(p)),animals=eco.animals.map(p=>describeEcologyObject(eco,p.id)).filter(p=>p?.scene==='valley'&&p.count>0&&cue(p));
 identities[seed]=animals.map(o=>({id:o.id,cue:cue(o),position:o.position,motion:o.motion}));
 const candidates=[],keys=new Set(),waterCache=new Map();let beforePlantForms=0,sharedPlant=0;
 const water=p=>{const k=JSON.stringify(p);if(!waterCache.has(k))waterCache.set(k,nearbyOzarkWaterSources(p,V,g,environment).filter(x=>x.available).map(x=>({id:x.id,x:x.x,y:x.y,distance:d(p,x)})));return waterCache.get(k);};
 for(const p of plants){
  const x0=Math.round(p.position.x/40)*40,y0=Math.round(p.position.y/40)*40;
  for(let dx=-80;dx<=80;dx+=40)for(let dy=-80;dy<=80;dy+=40){
   const mira={x:x0+dx,y:y0+dy};if(!dry(mira)||!see(mira,p.position)||d(mira,p.position)>80||!animals.some(a=>see(mira,a.position)))continue;
   const mw=water(mira);if(!mw.length||mw[0].distance<=R)continue;
   for(const [x,y] of [[80,0],[-80,0],[0,80],[0,-80],[80,80],[-80,80],[80,-80],[-80,-80],[120,0],[-120,0],[0,120],[0,-120]]){
    const aster={x:mira.x+x,y:mira.y+y};if(!dry(aster)||!see(aster,mira)||!see(mira,aster))continue;const sharedAnimals=animals.filter(o=>see(mira,o.position)&&see(aster,o.position));if(!sharedAnimals.length)continue;const aw=water(aster);if(!aw.length||aw[0].distance<=R)continue;
    const signature=JSON.stringify([mira,aster]);if(keys.has(signature))continue;keys.add(signature);beforePlantForms++;
    const local=plants.filter(o=>see(mira,o.position)||see(aster,o.position)),common=local.filter(o=>see(mira,o.position)&&see(aster,o.position)),forms=[...new Set(local.map(form))].sort(),commonForms=[...new Set(common.map(form))].sort();
    if(commonForms.length)sharedPlant++;if(forms.length<2||!commonForms.length)continue;
    candidates.push({mira,aster,ecologySeed:seed,ecologyDigest:digest,initialVisibleAnimals:sharedAnimals.map(o=>({id:o.id,cue:cue(o),position:o.position,motion:o.motion})),animalDiversity:new Set(sharedAnimals.map(cue)).size,initialVisibleWater:{mira:mw[0],aster:aw[0]},visualCues:[...new Set(local.map(cue))].sort(),commonCues:[...new Set(common.map(cue))].sort(),forms,commonForms,hash:hash('2027-01-01-seeded:'+seed+':'+signature)});
   }
  }
 }
 const sorted=candidates.sort((a,b)=>b.commonForms.length-a.commonForms.length||b.forms.length-a.forms.length||b.animalDiversity-a.animalDiversity||b.commonCues.length-a.commonCues.length||b.initialVisibleAnimals.length-a.initialVisibleAnimals.length||a.hash.localeCompare(b.hash));
 const c=panel.length<2&&sorted.find(c=>!panel.some(p=>[p.mira,p.aster].some(x=>[c.mira,c.aster].some(y=>d(x,y)<700))));
 if(c)panel.push({...c,seed:76400+panel.length,communication:1410+panel.length});
 summaries.push({seed,digest,plants:plants.length,animals:animals.length,beforePlantForms,sharedPlant,qualified:candidates.length,selected:!!c});
 console.log(JSON.stringify(summaries.at(-1)));
}
for(const [f,v] of Object.entries({'seeded-panel.json':panel,'seeded-animal-identities.json':identities,'seeded-summary.json':{seeds,summaries,siteCount:panel.length,panel}}))fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n');
