import a from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CONFIG,NPC_RULES} from './source/src/config.js';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkState} from './source/src/ozark-save.js';
import {senseEcology} from './source/src/ecology.js';
const g=createOzarkWorldGeometry(),s=createOzarkState(g),eco=s.environment.ecology;
const prior=JSON.parse(readFileSync('prior-starts.json')),d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),dry=p=>g.classify(p.x,p.y,CONFIG.playerRadius).reason==='dry-ground';
const ripe=eco.plants.filter(p=>p.stage==='ripe'&&p.quantity>0);
const hash=x=>createHash('sha256').update('2026-12-25-fresh-v1:'+x).digest('hex');
const candidates=[];
for(const p of ripe){
 if(prior.some(q=>d(q,p.position)<400))continue;
 const neighbours=ripe.filter(q=>q.id!==p.id&&q.kind===p.kind&&d(q.position,p.position)<=650);
 if(!neighbours.length)continue;
 const cx=Math.round(p.position.x/80)*80,cy=Math.round(p.position.y/80)*80;
 for(const dx of [-80,0,80])for(const dy of [-80,0,80]){
 const mira={x:cx+dx,y:cy+dy};
 if(!dry(mira)||d(mira,p.position)>80||!g.lineOfSight(mira,p.position)||prior.some(q=>d(q,mira)<400))continue;
 const objects=senseEcology(eco,mira,'valley',NPC_RULES.visionRadius).filter(o=>g.lineOfSight(mira,o.position));
 if(!objects.some(o=>o.id===p.id))continue;
 const aster=[{x:mira.x+80,y:mira.y+80},{x:mira.x-80,y:mira.y+80},{x:mira.x+80,y:mira.y-80},{x:mira.x-80,y:mira.y-80}].sort((a,b)=>hash(JSON.stringify(a)).localeCompare(hash(JSON.stringify(b)))).find(q=>dry(q)&&!prior.some(z=>d(q,z)<400));
 if(!aster)continue;
 candidates.push({mira,aster,anchor:p.id,kind:p.kind,neighborCount:neighbours.length,nearbyVisible:objects.length,hash:hash(p.id+':'+mira.x+','+mira.y)});
 }
}
const panel=[];
for(const kind of ['apple_tree','bramble']){
 for(const c of candidates.filter(c=>c.kind===kind).sort((a,b)=>a.hash.localeCompare(b.hash))){
 if(panel.some(p=>d(p.mira,c.mira)<700||p.anchor===c.anchor))continue;
 panel.push({...c,seed:74550+panel.length,communication:550+panel.length});
 if(panel.filter(p=>p.kind===kind).length===2)break;
 }
}
writeFileSync('panel.json',JSON.stringify(panel,null,2)+'\n');
console.log(JSON.stringify({ripe:ripe.length,prior:prior.length,candidates:candidates.length,panel},null,2));
a.ok(panel.length>0&&panel.length<=4);
