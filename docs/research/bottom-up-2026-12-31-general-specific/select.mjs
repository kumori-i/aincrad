import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {describeEcologyObject} from './source/src/ecology.js';
import {CONFIG,NPC_RULES} from './source/src/config.js';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {cue,distance as d} from './peer-cue.mjs';
const g=createOzarkWorldGeometry(),s=createOzarkState(g),eco=s.environment.ecology,R=DISCOVERY_RULES.reach,V=NPC_RULES.visionRadius;
const old=JSON.parse(fs.readFileSync('prior-starts.json')).coordinates;
const plants=eco.plants.map(p=>describeEcologyObject(eco,p.id)).filter(p=>p?.scene==='valley'&&p.motion==='still'&&p.count>0&&cue(p));
const dry=p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground'&&old.every(z=>d(p,z)>=400);
const see=(p,q)=>d(p,q)<=V&&g.lineOfSight(p,q);
const hash=x=>createHash('sha256').update('2026-12-31-native-prediction-fresh-v1:'+x).digest('hex');
const grid=p=>{const out=[];for(let x=Math.ceil((p.x-R)/40)*40;x<=p.x+R;x+=40)for(let y=Math.ceil((p.y-R)/40)*40;y<=p.y+R;y+=40){const z={x,y};if(d(z,p)<=R&&dry(z)&&see(z,p))out.push(z);}return out;};
const sites=[],keys=new Set();
for(const p of plants){
 const k=cue(p);
 const local=plants.filter(q=>q.id!==p.id&&cue(q)===k&&d(p.position,q.position)>=50&&d(p.position,q.position)<=220&&old.every(z=>d(z,q.position)>=400));
 if(!local.length||old.some(z=>d(z,p.position)<400))continue;
 for(const q of local)for(const mira of grid(p.position))for(const aster of grid(q.position)){
  if(d(mira,aster)<CONFIG.playerRadius*2||!see(mira,aster)||!see(aster,mira)||d(mira,q.position)>160||d(aster,p.position)>160||!see(mira,q.position)||!see(aster,p.position))continue;
  const signature=JSON.stringify([mira,aster,k]);if(keys.has(signature))continue;keys.add(signature);
  const seenOther=plants.filter(x=>cue(x)!==k&&(d(x.position,mira)<=160&&see(mira,x.position)||d(x.position,aster)<=160&&see(aster,x.position))).length;
  const nearby=plants.filter(x=>cue(x)===k&&(d(x.position,mira)<=160&&see(mira,x.position)||d(x.position,aster)<=160&&see(aster,x.position))).length;
  sites.push({mira,aster,visualCue:k,sourcePair:[p.id,q.id],seenOther,nearby,hash:hash(signature)});
 }
}
const sorted=sites.sort((a,b)=>Number(b.seenOther>0)-Number(a.seenOther>0)||a.hash.localeCompare(b.hash));
const panel=[],usedCues=new Set();
const eligible=c=>!panel.some(x=>[x.mira,x.aster].some(a=>[c.mira,c.aster].some(b=>d(a,b)<700))||x.sourcePair.some(id=>c.sourcePair.includes(id)));
for(const pass of ['one-per-cue','remaining']){
 for(const c of sorted){
  if(panel.length===6)break;
  if(!eligible(c)||pass==='one-per-cue'&&usedCues.has(c.visualCue))continue;
  panel.push({...c,seed:75200+panel.length,communication:940+panel.length});usedCues.add(c.visualCue);
 }
}
assert(panel.length<=6);
fs.writeFileSync('panel.json',JSON.stringify(panel,null,2)+'\n');
const stats={plants:plants.length,priorStarts:old.length,candidateSites:sites.length,possibleCues:[...new Set(sites.map(x=>x.visualCue))].sort(),selected:panel};
fs.writeFileSync('geometry-summary.json',JSON.stringify(stats,null,2)+'\n');console.log(JSON.stringify(stats,null,2));
