import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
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
const hash=x=>createHash('sha256').update('2026-12-31-selective-feature-mixed-v1:'+x).digest('hex');
const grid=p=>{const out=[];for(let x=Math.ceil((p.x-R)/40)*40;x<=p.x+R;x+=40)for(let y=Math.ceil((p.y-R)/40)*40;y<=p.y+R;y+=40){const z={x,y};if(d(z,p)<=R&&dry(z)&&see(z,p))out.push(z);}return out;};
const sites=[],keys=new Set();
for(const p of plants){
 const k=cue(p),local=plants.filter(q=>q.id!==p.id&&cue(q)!==k&&d(p.position,q.position)>=50&&d(p.position,q.position)<=220&&old.every(z=>d(z,q.position)>=400));
 if(!local.length||old.some(z=>d(z,p.position)<400))continue;
 for(const q of local)for(const mira of grid(p.position))for(const aster of grid(q.position)){
  if(d(mira,aster)<CONFIG.playerRadius*2||!see(mira,aster)||!see(aster,mira)||d(mira,q.position)>160||d(aster,p.position)>160||!see(mira,q.position)||!see(aster,p.position))continue;
  const cues=[k,cue(q)].sort(),signature=JSON.stringify([mira,aster,cues]);if(keys.has(signature))continue;keys.add(signature);
  const near=plants.filter(x=>d(x.position,mira)<=180&&see(mira,x.position)||d(x.position,aster)<=180&&see(aster,x.position)),diversity=new Set(near.map(cue)).size;
  sites.push({mira,aster,visualCues:cues,sourcePair:[p.id,q.id],diversity,nearby:near.length,hash:hash(signature)});
 }
}
// Before any outcomes: prefer diversity, then deterministic hash. One per
// pair type where geometry permits; don't score any simulation behavior.
const sorted=sites.sort((a,b)=>b.diversity-a.diversity||a.hash.localeCompare(b.hash)),panel=[],used=new Set();
const eligible=c=>!panel.some(x=>[x.mira,x.aster].some(a=>[c.mira,c.aster].some(b=>d(a,b)<700))||x.sourcePair.some(id=>c.sourcePair.includes(id)));
for(const pass of ['one-per-pair','remaining'])for(const c of sorted){
 if(panel.length===3)break;
 const k=JSON.stringify(c.visualCues);if(!eligible(c)||pass==='one-per-pair'&&used.has(k))continue;
 panel.push({...c,seed:75400+panel.length,communication:980+panel.length});used.add(k);
}
assert(panel.length>0&&panel.length<=3);
fs.writeFileSync('panel.json',JSON.stringify(panel,null,2)+'\n');
const stats={plants:plants.length,priorStarts:old.length,candidateSites:sites.length,possibleCuePairs:[...new Set(sites.map(x=>JSON.stringify(x.visualCues)))].sort().map(JSON.parse),selected:panel};
fs.writeFileSync('geometry-summary.json',JSON.stringify(stats,null,2)+'\n');console.log(JSON.stringify(stats,null,2));
