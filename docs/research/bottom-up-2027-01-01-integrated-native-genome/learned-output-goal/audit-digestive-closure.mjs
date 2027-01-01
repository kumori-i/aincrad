import fs from 'node:fs';import a from 'node:assert/strict';import {classifyDigestiveEvidence} from './digestive-evidence-closure.mjs';
import {BIOLOGY_PROFILES,gameHours} from './source/src/biology-config.js';import {tickPhysiology} from './source/src/biology.js';
const result=JSON.parse(fs.readFileSync(process.argv[2])),goal=JSON.parse(fs.readFileSync(process.argv[3])),snap=goal.bodySamples.find(x=>x.actor===result.actor&&x.t/60===result.snapshotAt);
let checks=0;const eq=(a0,b,m)=>{a.deepEqual(a0,b,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;};
ok(snap);const p=BIOLOGY_PROFILES[snap.physiology.profile],rows=snap.physiology.stomach,original=JSON.stringify(rows);
const classified=rows.map(x=>({id:x.id,status:classifyDigestiveEvidence(x,p),mass:x.remainingMassGrams,kcal:x.remainingKcal,water:x.remainingWaterMl,toxicity:x.toxicity}));
const closed=classified.filter(r=>r.status.closed),pending=classified.filter(r=>!r.status.closed);eq(closed.length+pending.length,rows.length);eq(JSON.stringify(rows),original);
const simulations=[];
for(const r of closed){
 const item=rows.find(x=>x.id===r.id);
 // Deliberately isolated COPY, not an authentic native ingestion witness.
 // Maximize nutrient/water acceptance and health; verify physical residual
 // still digests and cannot issue further ordinary feedback.
 const f=structuredClone(snap.physiology);f.stomach=[structuredClone(item)];f.feedback=[];f.availableEnergyKcal=0;f.storedEnergyKcal=0;f.waterDeficitMl=p.bodyWaterMl*.01;f.health=100;f.sleep.state='awake';
 const actor={id:'diagnostic-copy',epoch:0,lifecycle:'AWAKE',mode:'discovery',elapsed:snap.t/60,physiology:f,thermal:{hot:0,cold:0,wetness:0},feelings:{}};
 const start=structuredClone(f.totals),limit=Math.ceil((Math.max(0,item.digestHours-item.elapsedHours)+.1)/gameHours(1))+10;
 let steps=0;
 for(;steps<limit&&f.stomach.length;steps++){actor.elapsed+=1;tickPhysiology(actor,1,{feltTemperature:20,hour:12});}
 eq(f.stomach.length,0);eq(f.feedback.filter(x=>x.ingestionId===item.id).length,0);
 const energy=f.totals.absorbedKcal-start.absorbedKcal+f.totals.discardedKcal-start.discardedKcal,water=f.totals.absorbedWaterMl-start.absorbedWaterMl+f.totals.discardedWaterMl-start.discardedWaterMl;
 ok(Math.abs(energy-item.remainingKcal)<1e-6);ok(Math.abs(water-item.remainingWaterMl)<1e-6);
 simulations.push({id:item.id,steps,energy,water,feedback:0});
}
eq(JSON.stringify(rows),original,'original digestive snapshot unchanged');
const cohorts=[];
for(const file of process.argv.slice(5)){
 const d=JSON.parse(fs.readFileSync(file)),cohort=result.cohorts.find(x=>x.seed===d.site.ecologySeed),cases=[];
 for(const x of cohort.near.filter(x=>x.digestion==='settled'&&x.entries===result.maxEntries&&x.lowPhysicalMass)){
  const s=d.bodySamples.find(r=>r.actor===x.actor&&r.t/60===x.snapshotAt);ok(s);
  const p0=BIOLOGY_PROFILES[s.physiology.profile],rs=s.physiology.stomach,cl=rs.filter(r=>classifyDigestiveEvidence(r,p0).closed);cases.push({actor:x.actor,event:x.event,snapshotAt:x.snapshotAt,count:rs.length,closed:cl.length,pending:rs.length-cl.length});
 }
 cohorts.push({seed:d.site.ecologySeed,cases});
}
const out={checks,snapshotAt:result.snapshotAt,closed:closed.length,pending:pending.length,closedMass:closed.reduce((n,r)=>n+r.mass,0),pendingMass:pending.reduce((n,r)=>n+r.mass,0),classified,simulations,cohorts,authority:false};
fs.writeFileSync(process.argv[4],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({...out,classified:undefined,simulations:undefined},null,2));
