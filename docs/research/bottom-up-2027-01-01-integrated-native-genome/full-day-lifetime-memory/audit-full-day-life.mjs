// Independent ordinary fresh-life diagnostic. No causal attribution to a
// static habitat contrast or unactivated learning rank.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {BIOLOGY_PROFILES} from './source/src/biology-config.js';
import {BIOLOGY_RULES as R} from './source/src/biology-config.js';
import {RESEARCH_RESIDUE_LIMIT} from './source/src/research-digestive-residues.js';
import {cue} from './peer-cue.mjs';import {looseOrigin,ownCustody,sampleReceipt,attestProcedure} from './native-loose-port.mjs';
import {attest} from './native-prediction-port.mjs';
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;},sum=(xs,f)=>xs.reduce((s,x)=>s+f(x),0),count=(xs,f)=>{const m={};for(const x of xs){const k=f(x);m[k]=(m[k]??0)+1;}return m;};
const out=[];
for(const path of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(path));eq(d.residueArm,'on');eq(d.plannedSeconds,3600);ok(d.seconds<=3600+1e-6&&d.seconds>0);eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);
 const origins=d.contacts.map(looseOrigin).filter(Boolean),grips=d.contacts.map(ownCustody).filter(Boolean),typed=d.contacts.map(c=>attest(c.actorId,c)).filter(Boolean),groups=new Map();
 for(const x of d.rows){const k=JSON.stringify(x.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 const samples=[...groups.values()].map(sampleReceipt).filter(Boolean);
 const individuals=[];
 for(const n of d.final){
  const actor=n.id,rows=d.bodySamples.filter(x=>x.actor===actor),menus=d.menus.filter(x=>x.view.actor===actor),sensed=new Set(),cues=new Set();
  for(const m of menus)for(const o of m.view.objects){sensed.add(o.id);if(cue(o))cues.add(cue(o));}
  const path=d.frames.filter(x=>x.actor===actor);let distance=0,maxDistance=0,origin=d.site[actor];
  for(let i=0;i<path.length;i++){const p=path[i].position;maxDistance=Math.max(maxDistance,Math.hypot(p.x-origin.x,p.y-origin.y));if(i>0&&path[i].epoch===path[i-1].epoch&&path[i].scene===path[i-1].scene)distance+=Math.hypot(p.x-path[i-1].position.x,p.y-path[i-1].position.y);}
  for(const r of rows){
   const f=r.physiology,p=BIOLOGY_PROFILES[f.profile],physical=[...f.stomach,...(f.researchDigestiveResidues??[])],mass=sum(physical,x=>x.remainingMassGrams),ratio=mass/p.stomachCapacityGrams,expected=ratio<.01?'empty':ratio<.5?'settled':ratio<.85?'full':'overfull';
   ok(f.stomach.length<=R.maxDigestiveInputs);ok((f.researchDigestiveResidues?.length??0)<=RESEARCH_RESIDUE_LIMIT);ok(mass<=p.stomachCapacityGrams+1e-7);eq(r.body.digestion,expected);
  }
  const calls=d.metabolicReceipts.filter(x=>x.actor===actor&&x.request.type==='sample'),ingested=calls.filter(x=>x.receipt.result.ok&&x.receipt.result.code==='SWALLOWED'),sampleIds=new Set(ingested.map(x=>x.receipt.result.ingestionId));
  const feedback=d.authenticBodyFeedback.filter(x=>x.actor===actor&&sampleIds.has(x.feedback.ingestionId));ok(feedback.every(x=>x.authentic));
  const uniqueTarget=new Set(ingested.map(x=>x.request.targetId)),paths=d.chainReceipts.filter(x=>x.record.actor===actor),ownOrigins=origins.filter(x=>x.actor===actor),ownGrips=grips.filter(x=>x.actor===actor),conservative=paths.map(x=>attestProcedure(x.record,origins,grips,samples,d.rows)).filter(Boolean);
  const physical=typed.filter(x=>x.actor===actor),priorProgram=d.looseQueries.filter(x=>x.actor===actor),possible=priorProgram.flatMap(q=>{const m=menus.find(x=>x.t===q.t);return q.options.filter(o=>m?.view.objects.some(v=>v.id===o.choice.action.targetId&&v.count>0)).map(o=>({t:q.t,target:o.choice.action.targetId,selected:o.index===q.selected}));});
  const ownFeedback=d.authenticBodyFeedback.filter(x=>x.actor===actor),finalPhys=n.physiology,finalRows=[...finalPhys.stomach,...(finalPhys.researchDigestiveResidues??[])];
  const energy=sum(finalRows,x=>x.remainingKcal)+finalPhys.totals.absorbedKcal+finalPhys.totals.discardedKcal,water=sum(finalRows,x=>x.remainingWaterMl)+finalPhys.totals.absorbedWaterMl+finalPhys.totals.discardedWaterMl;
  ok(Math.abs(energy-finalPhys.totals.ingestedKcal)<1e-6);ok(Math.abs(water-finalPhys.totals.ingestedWaterMl)<1e-6);
  const firstHunger=rows.find(x=>x.body.hunger!=='content');
  individuals.push({actor,epoch:n.epoch,observedMenuCount:menus.length,distinctSensedObjects:sensed.size,distinctCues:cues.size,observedTravelPx:distance,maxDistanceFromSpawnPx:maxDistance,
   bodySamples:rows.length,hunger:count(rows,x=>x.body.hunger),energy:count(rows,x=>x.body.energy),thirst:count(rows,x=>x.body.thirst),digestion:count(rows,x=>x.body.digestion),firstNonContentHunger:firstHunger?{at:firstHunger.t/60,state:firstHunger.body.hunger}:null,
   physicalOutcomes:count(physical,x=>x.effect),actualOwnLooseOrigins:ownOrigins.length,actualOwnCustodies:ownGrips.length,sampleAttempts:calls.length,swallowed:ingested.length,distinctIntakeTargets:uniqueTarget.size,failures:count(calls.filter(x=>!x.receipt.result.ok),x=>x.receipt.result.code),authenticSampleFeedback:count(feedback,x=>x.feedback.effect),authenticAllBodyFeedback:count(ownFeedback,x=>x.feedback.effect),
   conservativeLooseSustained:conservative.filter(x=>x.feedback.effect==='sustained').length,prospectiveNonemptyProcedureOptions:possible.length,naturallySelectedSupported:possible.filter(x=>x.selected).length,
   peerMotionSamples:d.radialPrefix.filter(x=>x.actor===actor).length,socialPredictions:d.socialPredictions.filter(x=>x.actor===actor).length,
   partition:d.metabolicReceipts.filter(x=>x.actor===actor&&x.before?.marker===null&&x.after.marker===1).map(x=>({at:x.receipt.end.at,pending:x.after.pending,residues:x.after.residues,mass:x.after.mass,actual:x.receipt.result.code})),
   finalBody:rows.at(-1)?.body,finalPhysical:{pending:finalPhys.stomach.length,residues:finalPhys.researchDigestiveResidues?.length??0,mass:sum(finalRows,x=>x.remainingMassGrams)}});
 }
 out.push({seed:d.site.ecologySeed,band:d.site.band,plannedSeconds:d.plannedSeconds,seconds:d.seconds,initialPlantUnion:d.site.unionPlantCount,initialWater:d.site.initialVisibleWater,ecology:d.ecologyValidation,individuals});
}
const r={checks,study:'fixed full-day sparse continuation, preparation stage active if genuine, goal shadow, observer-only social memory',out};fs.writeFileSync(process.argv[2],JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));
