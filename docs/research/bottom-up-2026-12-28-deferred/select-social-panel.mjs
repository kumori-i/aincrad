import a from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {describeEcologyObject} from './source/src/ecology.js';
import {CONFIG,NPC_RULES} from './source/src/config.js';
import {DISCOVERY_RULES} from './source/src/discovery-config.js';
import {cue,distance as d} from './peer-cue.mjs';
const g=createOzarkWorldGeometry(),s=createOzarkState(g),eco=s.environment.ecology,R=DISCOVERY_RULES.reach,V=NPC_RULES.visionRadius;
const old=JSON.parse(fs.readFileSync('prior-panel.json')).flatMap(p=>[p.mira,p.aster]);
const ps=eco.plants.map(p=>describeEcologyObject(eco,p.id)).filter(p=>p?.scene==='valley'&&p.motion==='still'&&p.count>0&&cue(p));
const hash=x=>createHash('sha256').update('2026-12-28-social-fresh-v1:'+x).digest('hex');
const dry=p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground'&&old.every(z=>d(p,z)>=400);
const see=(p,q)=>d(p,q)<=V&&g.lineOfSight(p,q);
const grid=(p,r)=>{const out=[];for(let x=Math.ceil((p.x-r)/40)*40;x<=p.x+r;x+=40)for(let y=Math.ceil((p.y-r)/40)*40;y<=p.y+r;y+=40){const z={x,y};if(d(z,p)<=r)out.push(z)}return out;};
const candidates=[],pairs=[];
for(const p of ps)for(const q of ps){
 if(p.id===q.id||cue(p)!==cue(q)||d(p.position,q.position)<50||d(p.position,q.position)>240||old.some(z=>d(z,p.position)<400||d(z,q.position)<400))continue;
 const demos=grid(p.position,R).filter(x=>dry(x)&&d(x,q.position)>R&&see(x,p.position)&&see(x,q.position));
 const observers=grid(q.position,160).filter(x=>dry(x)&&d(x,p.position)>R&&see(x,p.position)&&see(x,q.position));
 if(!demos.length||!observers.length)continue;
 pairs.push({source:p.id,target:q.id,spacing:d(p.position,q.position),demoPositions:demos.length,observerPositions:observers.length});
 for(const aster of demos)for(const mira of observers){
  if(d(aster,mira)<CONFIG.playerRadius*2||!see(aster,mira)||!see(mira,aster))continue;
  const context=ps.filter(x=>cue(x)!==cue(q)&&d(x.position,mira)<=160&&see(mira,x.position)).length;
  const band=d(mira,q.position)<=R?'contact':'near-approach';
  candidates.push({mira,aster,source:p.id,target:q.id,cue:cue(p),spacing:d(p.position,q.position),observerToTarget:d(mira,q.position),observerToDemonstration:d(mira,p.position),demonstratorToSource:d(aster,p.position),demonstratorToTarget:d(aster,q.position),actorDistance:d(mira,aster),otherCueWithin160:context,band,hash:hash(JSON.stringify([p.id,q.id,aster,mira]))});
 }
}
// Fixed ranks: prefer available different-appearance context (binary) then
// hash. Select two of each geometric band, 700px separated clusters;
// never change the ranking or draw additional starts based on simulation results.
const panel=[];
for(const band of ['contact','near-approach']){
 for(const c of candidates.filter(c=>c.band===band).sort((a,b)=>(Number(b.otherCueWithin160>0)-Number(a.otherCueWithin160>0))||a.hash.localeCompare(b.hash))){
  if(panel.some(x=>d(x.mira,c.mira)<700||[x.source,x.target].some(z=>z===c.source||z===c.target)))continue;
  panel.push({...c,seed:74680+panel.length,communication:680+panel.length});
  if(panel.filter(x=>x.band===band).length===2)break;
 }
}
const summary={plants:ps.length,pairs:pairs.length,candidates:candidates.length,contact:candidates.filter(x=>x.band==='contact').length,approach:candidates.filter(x=>x.band==='near-approach').length,panel};
fs.writeFileSync('panel.json',JSON.stringify(panel,null,2)+'\n');
fs.writeFileSync('geometry-summary.json',JSON.stringify(summary,null,2)+'\n');console.log(summary);
a.ok(panel.length<=4);
