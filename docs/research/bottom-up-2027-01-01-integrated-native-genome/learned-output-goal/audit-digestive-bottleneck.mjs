// Read-only diagnostic of actual body state and the existing physical admission
// function. Do not change a save, relax the limit or give learner the answer.
import fs from 'node:fs';import a from 'node:assert/strict';import {canIngestMaterial} from './source/src/biology.js';import {BIOLOGY_RULES as R,BIOLOGY_PROFILES} from './source/src/biology-config.js';import {DISCOVERY_RULES} from './source/src/discovery-config.js';
const causal=JSON.parse(fs.readFileSync(process.argv[2])),d=JSON.parse(fs.readFileSync(process.argv[3])),g=causal.result.offer,failed=causal.result.active.gate,actor=g.actor;
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=x=>{a.ok(x);checks++;};
eq(failed.result.code,'TOO_FULL');eq(failed.request.type,'sample');ok(failed.result.durationSeconds>0);
const snap=d.bodySamples.filter(x=>x.actor===actor&&x.t/60>=g.at&&x.t/60<=failed.at).at(-1);ok(snap);
const p=BIOLOGY_PROFILES[snap.physiology.profile],occupied=snap.physiology.stomach.reduce((n,x)=>n+x.remainingMassGrams,0),maxBite=DISCOVERY_RULES.sampleGrams,cap=R.maxDigestiveInputs;
eq(snap.body.digestion,'settled');eq(snap.physiology.stomach.length,cap);ok(occupied+maxBite<p.stomachCapacityGrams);
const intervening=d.rows.filter(x=>x.actorId===actor&&x.row.kind==='completion'&&x.row.end.at>snap.t/60&&x.row.end.at<failed.at);eq(intervening.length,0);
const actorCopy={lifecycle:snap.lifecycle,physiology:structuredClone(snap.physiology)},before=JSON.stringify(actorCopy);
for(const massGrams of [.1,1,10,maxBite])eq(canIngestMaterial(actorCopy,{massGrams}),{ok:false,code:'TOO_FULL'});
eq(JSON.stringify(actorCopy),before,'admission diagnostic read-only');
const fewer=structuredClone(actorCopy);fewer.physiology.stomach.pop();
eq(canIngestMaterial(fewer,{massGrams:maxBite}),{ok:true,code:'CAN_SWALLOW'});eq(JSON.stringify(actorCopy),before);
const physicallyFull=structuredClone(actorCopy);physicallyFull.physiology.stomach=[{remainingMassGrams:p.stomachCapacityGrams}];eq(canIngestMaterial(physicallyFull,{massGrams:1}),{ok:false,code:'TOO_FULL'});
const cohorts=[];
for(const path of process.argv.slice(5)){
 const z=JSON.parse(fs.readFileSync(path)),rows=z.rows.filter(x=>x.row.kind==='completion'&&x.row.request?.type==='sample'&&x.row.result?.code==='TOO_FULL'&&x.row.result.durationSeconds>0),near=[];
 for(const x of rows){
  const r=x.row,sample=z.bodySamples.filter(s=>s.actor===x.actorId&&s.epoch===r.token.epoch&&Math.abs(s.t/60-r.end.at)<=5).sort((a,b)=>Math.abs(a.t/60-r.end.at)-Math.abs(b.t/60-r.end.at))[0];if(!sample)continue;
  const p=BIOLOGY_PROFILES[sample.physiology.profile],mass=sample.physiology.stomach.reduce((n,s)=>n+s.remainingMassGrams,0);
  near.push({actor:x.actorId,event:r.eventId,at:r.end.at,snapshotAt:sample.t/60,digestion:sample.body.digestion,entries:sample.physiology.stomach.length,mass,lowPhysicalMass:mass+maxBite<p.stomachCapacityGrams});
 }
 cohorts.push({seed:z.site.ecologySeed,failures:rows.length,nearSnapshots:near.length,nearSettledAtLedgerCap:near.filter(x=>x.digestion==='settled'&&x.entries===cap&&x.lowPhysicalMass).length,near});
}
const result={checks,seed:d.site.ecologySeed,actor,choiceAt:g.at,failedAt:failed.at,snapshotAt:snap.t/60,priorDigestion:snap.body.digestion,entries:snap.physiology.stomach.length,maxEntries:cap,occupiedMassGrams:occupied,physicalCapacityGrams:p.stomachCapacityGrams,maxBiteGrams:maxBite,interveningActorCompletions:intervening.length,readOnlyAtCap:'TOO_FULL',readOnlyCopiedOneFewer:'CAN_SWALLOW',physicallyFullControl:'TOO_FULL',cohorts};
fs.writeFileSync(process.argv[4],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
