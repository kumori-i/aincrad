import a from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';import {createOzarkState} from './source/src/ozark-save.js';import {describeEcologyObject} from './source/src/ecology.js';import {nearbyOzarkWaterSources} from './source/src/ozark-water-sources.js';import {CONFIG,NPC_RULES} from './source/src/config.js';import {cue,distance as d} from './peer-cue.mjs';
const g=createOzarkWorldGeometry(),s=createOzarkState(g),eco=s.environment.ecology,old=JSON.parse(fs.readFileSync('prior-starts.json')).coordinates,V=NPC_RULES.visionRadius,R=NPC_RULES.collectionRange;
old.push(...JSON.parse(fs.readFileSync('old-habitat-panel.json')).flatMap(p=>[p.mira,p.aster]));
const plants=eco.plants.map(p=>describeEcologyObject(eco,p.id)).filter(p=>p?.scene==='valley'&&p.motion==='still'&&p.count>0&&cue(p));
const animals=eco.animals.map(p=>describeEcologyObject(eco,p.id)).filter(p=>p?.scene==='valley'&&p.count>0&&cue(p));
const dry=p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground'&&old.every(z=>d(p,z)>=400),see=(p,q)=>d(p,q)<=V&&g.lineOfSight(p,q);
const candidates=[],keys=new Set(),waterCache=new Map(),hash=x=>createHash('sha256').update('2027-01-01-broader-native-habitat-v1:'+x).digest('hex');
const water=p=>{const k=JSON.stringify(p);if(!waterCache.has(k))waterCache.set(k,nearbyOzarkWaterSources(p,V,g,s.environment).filter(x=>x.available).map(x=>({id:x.id,x:x.x,y:x.y,distance:d(p,x)})));return waterCache.get(k);};
for(const p of plants){
 const x0=Math.round(p.position.x/40)*40,y0=Math.round(p.position.y/40)*40;
 for(let dx=-80;dx<=80;dx+=40)for(let dy=-80;dy<=80;dy+=40){
  const mira={x:x0+dx,y:y0+dy};if(!dry(mira)||!see(mira,p.position)||d(mira,p.position)>80||!animals.some(a=>see(mira,a.position)))continue;
  const mw=water(mira);if(!mw.length)continue;
  for(const [x,y] of [[80,0],[-80,0],[0,80],[0,-80],[80,80],[-80,80],[80,-80],[-80,-80],[120,0],[-120,0],[0,120],[0,-120]]){
   const aster={x:mira.x+x,y:mira.y+y};if(!dry(aster)||!see(aster,mira)||!see(mira,aster))continue;const sharedAnimals=animals.filter(o=>see(mira,o.position)&&see(aster,o.position));if(!sharedAnimals.length)continue;const aw=water(aster);if(!aw.length)continue;
   const md=mw[0].distance,ad=aw[0].distance;if(md<=R||ad<=R)continue;const tier='visible-not-reachable';
   const signature=JSON.stringify([mira,aster]);if(keys.has(signature))continue;keys.add(signature);
   const local=plants.filter(o=>see(mira,o.position)||see(aster,o.position)),common=local.filter(o=>see(mira,o.position)&&see(aster,o.position));
   const cues=[...new Set(local.map(cue))].sort(),commonCues=[...new Set(common.map(cue))].sort(),form=o=>JSON.stringify([o.appearance.shape,o.appearance.texture]),forms=[...new Set(local.map(form))].sort(),commonForms=[...new Set(common.map(form))].sort();if(forms.length<2||!commonForms.length)continue;
   candidates.push({mira,aster,tier,initialVisibleAnimals:sharedAnimals.map(o=>({id:o.id,cue:cue(o),position:o.position,motion:o.motion})),animalDiversity:new Set(sharedAnimals.map(cue)).size,initialVisibleWater:{mira:mw[0],aster:aw[0]},visualCues:cues,commonCues,forms,commonForms,diversity:forms.length,nearby:local.length,hash:hash(signature)});
  }
 }
}
const panel=[],signatures=new Set();
for(const tier of ['visible-not-reachable']){
 const sorted=candidates.filter(c=>c.tier===tier).sort((a,b)=>b.commonForms.length-a.commonForms.length||b.diversity-a.diversity||b.animalDiversity-a.animalDiversity||b.commonCues.length-a.commonCues.length||b.initialVisibleAnimals.length-a.initialVisibleAnimals.length||a.hash.localeCompare(b.hash));
 const eligible=c=>!panel.some(x=>[x.mira,x.aster].some(a=>[c.mira,c.aster].some(b=>d(a,b)<700)));
 let taken=0;
 for(const distinct of [true,false])for(const c of sorted){
  if(taken>=2)break;
  const signature=JSON.stringify([c.forms,[...new Set(c.initialVisibleAnimals.map(a=>a.cue))].sort()]);
  if(!eligible(c)||distinct&&signatures.has(signature))continue;
  panel.push({...c,seed:76300+panel.length,communication:1400+panel.length});signatures.add(signature);taken++;
 }
}
const summary={animals:animals.length,plants:plants.length,priorStarts:old.length,candidateSites:candidates.length,bothWaterVisibleOutsideReach:candidates.length,siteCount:panel.length,panel};
fs.writeFileSync('broad-animal-identities.json',JSON.stringify(animals.map(o=>({id:o.id,cue:cue(o),position:o.position,motion:o.motion})),null,2)+'\n');fs.writeFileSync('broad-panel.json',JSON.stringify(panel,null,2)+'\n');fs.writeFileSync('broad-summary.json',JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
