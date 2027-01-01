import a from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';import {bindOzarkEcology,validateOzarkEcology} from './source/src/ozark-ecology.js';import {describeEcologyObject} from './source/src/ecology.js';import {nearbyOzarkWaterSources} from './source/src/ozark-water-sources.js';import {CONFIG,NPC_RULES} from './source/src/config.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x),d=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const g=createOzarkWorldGeometry(),env=read('mature-environment.json'),mature=read('mature-results.json'),eco=env.ecology,old=read('prior-starts.json').coordinates;
old.push(...['old-habitat-panel.json','seeded-panel.json','repeated-panel.json'].flatMap(f=>read(f).flatMap(p=>[p.mira,p.aster])));
a.equal(env.elapsed,mature.seconds);a.equal(hash(eco),mature.digest);validateOzarkEcology(eco,g,{seed:mature.seed,elapsed:mature.seconds,finiteAquatic:true});bindOzarkEcology(eco,g);
const V=NPC_RULES.visionRadius,R=NPC_RULES.collectionRange,dry=p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground'&&old.every(z=>d(p,z)>=400),see=(p,q)=>d(p,q)<=V&&g.lineOfSight(p,q);
const visual=o=>key([o.appearance.shape,o.appearance.color,o.appearance.texture]),odor=o=>o.appearance.smell,materials=eco.materials.filter(o=>!o.heldBy).map(o=>describeEcologyObject(eco,o.id)).filter(o=>o?.scene==='valley'&&o.motion==='still'&&o.count>0&&['shape','color','texture','smell'].every(k=>typeof o.appearance[k]==='string'&&o.appearance[k].length));
const groups=os=>{const m=new Map();for(const o of os){const k=visual(o);if(!m.has(k))m.set(k,[]);m.get(k).push(o);}return [...m].filter(([k,xs])=>new Set(xs.map(odor)).size>=2).map(([cue,xs])=>({cue,objects:xs.map(o=>({id:o.id,position:o.position,odor:odor(o)}))})).sort((a,b)=>a.cue.localeCompare(b.cue));};
const global=groups(materials),anchors=new Set(global.flatMap(g=>g.objects.map(o=>o.id))),localCache=new Map(),waterCache=new Map(),seen=new Set(),candidates=[],counts={materialCount:materials.length,globalContrastForms:global.length,globalContrastObjects:anchors.size,gridDry:0,oneVisibleLocal:0,pairs:0,sharedContrast:0};
const local=p=>{const k=key(p);if(!localCache.has(k))localCache.set(k,materials.filter(o=>see(p,o.position)));return localCache.get(k);};
const water=p=>{const k=key(p);if(!waterCache.has(k))waterCache.set(k,nearbyOzarkWaterSources(p,V,g,env).filter(x=>x.available).map(x=>({id:x.id,x:x.x,y:x.y,distance:d(p,x)})));return waterCache.get(k);};
const pos=new Set();
for(const o of materials.filter(o=>anchors.has(o.id))){
 const x0=Math.round(o.position.x/40)*40,y0=Math.round(o.position.y/40)*40;
 for(let dx=-80;dx<=80;dx+=40)for(let dy=-80;dy<=80;dy+=40){
  const mira={x:x0+dx,y:y0+dy},k=key(mira);if(pos.has(k)||!dry(mira))continue;pos.add(k);counts.gridDry++;
  const mv=local(mira),mw=water(mira);if(!groups(mv).length||!mv.some(o=>d(mira,o.position)<=80)||!mw.length||mw[0].distance<=R)continue;counts.oneVisibleLocal++;
  for(const [x,y] of [[80,0],[-80,0],[0,80],[0,-80],[80,80],[-80,80],[80,-80],[-80,-80],[120,0],[-120,0],[0,120],[0,-120]]){
   const aster={x:mira.x+x,y:mira.y+y},k=key([mira,aster]);if(seen.has(k)||!dry(aster)||!see(mira,aster)||!see(aster,mira))continue;seen.add(k);counts.pairs++;
   const av=local(aster),aw=water(aster);if(!av.some(o=>d(aster,o.position)<=80)||!aw.length||aw[0].distance<=R)continue;
   const ids=new Set(av.map(o=>o.id)),contrast=groups(mv.filter(o=>ids.has(o.id)));if(!contrast.length)continue;counts.sharedContrast++;
   candidates.push({mira,aster,contrast,commonContrastObjects:contrast.reduce((n,c)=>n+c.objects.length,0),water:{mira:mw[0],aster:aw[0]},rank:hash(['mature-context-74198',mira,aster])});
  }
 }
}
candidates.sort((a,b)=>b.contrast.length-a.contrast.length||b.commonContrastObjects-a.commonContrastObjects||a.rank.localeCompare(b.rank));
const panel=[];for(const c of candidates){if(panel.some(p=>[p.mira,p.aster].some(x=>[c.mira,c.aster].some(y=>d(x,y)<700))))continue;panel.push({...c,seed:76520+panel.length,communication:1440+panel.length,ecologySeed:mature.seed,ecologyDigest:mature.digest,age:mature.seconds});if(panel.length===2)break;}
const result={counts,global,panel,siteCount:panel.length,world:mature.digest};fs.writeFileSync('mature-panel.json',JSON.stringify(panel,null,2)+'\n');fs.writeFileSync('mature-selection-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({counts,siteCount:panel.length},null,2));
