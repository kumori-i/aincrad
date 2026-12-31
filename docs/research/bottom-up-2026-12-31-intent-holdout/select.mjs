// Freeze new geometry sites before any behavior. Choose diverse visible
// stationary objects, not food effects or prior agent behavioral success.
import a from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {describeEcologyObject} from './source/src/ecology.js';
import {CONFIG,NPC_RULES} from './source/src/config.js';
import {cue,distance as d} from './peer-cue.mjs';
const g=createOzarkWorldGeometry(),s=createOzarkState(g),eco=s.environment.ecology,old=JSON.parse(fs.readFileSync('prior-starts.json')).coordinates,V=NPC_RULES.visionRadius;
const plants=eco.plants.map(p=>describeEcologyObject(eco,p.id)).filter(p=>p?.scene==='valley'&&p.motion==='still'&&p.count>0&&cue(p));
const dry=p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground'&&old.every(z=>d(p,z)>=400);
const see=(p,q)=>d(p,q)<=V&&g.lineOfSight(p,q);
const candidates=[],keys=new Set(),hash=x=>createHash('sha256').update('2026-12-31-intention-holdout-v1:'+x).digest('hex');
for(const p of plants){
 const x0=Math.round(p.position.x/40)*40,y0=Math.round(p.position.y/40)*40;
 for(let dx=-80;dx<=80;dx+=40)for(let dy=-80;dy<=80;dy+=40){
  const mira={x:x0+dx,y:y0+dy};if(!dry(mira)||!see(mira,p.position)||d(mira,p.position)>80)continue;
  for(const [x,y] of [[160,0],[-160,0],[0,160],[0,-160],[120,120],[-120,120],[120,-120],[-120,-120]]){
   const aster={x:mira.x+x,y:mira.y+y};if(!dry(aster)||!see(aster,mira)||!see(mira,aster))continue;
   const signature=JSON.stringify([mira,aster]);if(keys.has(signature))continue;keys.add(signature);
   const local=plants.filter(o=>see(mira,o.position)||see(aster,o.position)),common=local.filter(o=>see(mira,o.position)&&see(aster,o.position));
   const cues=[...new Set(local.map(cue))].sort(),commonCues=[...new Set(common.map(cue))].sort();
   if(cues.length<2||!commonCues.length)continue;
   candidates.push({mira,aster,visualCues:cues,commonCues,diversity:cues.length,nearby:local.length,hash:hash(signature)});
  }
 }
}
const sorted=candidates.sort((a,b)=>b.diversity-a.diversity||a.hash.localeCompare(b.hash)),panel=[],groups=new Set();
const available=c=>!panel.some(x=>[x.mira,x.aster].some(a=>[c.mira,c.aster].some(b=>d(a,b)<700)));
for(const pass of ['diverse','remaining'])for(const c of sorted){
 if(panel.length>=4)break;
 const k=JSON.stringify(c.visualCues);if(!available(c)||pass==='diverse'&&groups.has(k))continue;
 panel.push({...c,seed:75500+panel.length,communication:1000+panel.length});groups.add(k);
}
a(panel.length>0);
const summary={plants:plants.length,priorStarts:old.length,candidateSites:candidates.length,siteCount:panel.length,panel};
fs.writeFileSync('panel.json',JSON.stringify(panel,null,2)+'\n');fs.writeFileSync('geometry-summary.json',JSON.stringify(summary,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
