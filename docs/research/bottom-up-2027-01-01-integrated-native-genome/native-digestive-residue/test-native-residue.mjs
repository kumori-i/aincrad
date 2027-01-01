import a from 'node:assert/strict';import {pathToFileURL} from 'node:url';import path from 'node:path';
import * as B from './source/src/biology.js';
import {createNpc} from './source/src/npc-state.js';
import {bodySignals} from './source/src/interoception.js';
import {retainedProofIntegrityError} from './source/src/proof-retention.js';
import {BIOLOGY_RULES as R,BIOLOGY_PROFILES as P,simulationSeconds} from './source/src/biology-config.js';
import {createResearchDigestiveRuntime,RESEARCH_RESIDUE_LIMIT} from './source/src/research-digestive-residues.js';
const baseline=path.resolve(process.argv[2]??'../../native-loose-produce/fresh/source/src');
const Old=await import(pathToFileURL(path.join(baseline,'biology.js'))),{createNpc:oldNpc}=await import(pathToFileURL(path.join(baseline,'npc-state.js'))),{bodySignals:oldSignals}=await import(pathToFileURL(path.join(baseline,'interoception.js')));
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=(x,m)=>{a.ok(x,m);checks++;},throws=(f,re)=>{a.throws(f,re);checks++;};
const make=()=>createNpc({mode:'discovery',seed:123});
const bodyProjection=x=>({health:x.health,energy:x.energy,hydration:x.hydration,nourishment:x.nourishment,stamina:x.stamina,fatigue:x.fatigue,sleepPressure:x.sleepPressure,bodyMode:x.bodyMode,thermal:x.thermal,feelings:x.feelings});
const advance=(api,n,dt)=>{n.elapsed+=dt;api.tickPhysiology(n,dt,{hour:12,feltTemperature:20});};
const portion={massGrams:30,energyKcal:10,waterMl:10,toxicity:0,digestHours:2};
const old=oldNpc({mode:'discovery',seed:123}),ordinary=make(),research=make();
eq(B.enableResearchDigestiveResidues(research),true);eq(typeof B.registerResearchDigestiveInput,'undefined');eq(typeof B.prepareResearchDigestiveAdmission,'undefined');
const identities=[],ingestionResults=[];
for(let i=1;i<=R.maxDigestiveInputs;i++){
 const provenance={objectId:'synthetic-test-portion-'+i,actionId:i,provenance:'unit-diagnostic',at:0};
 const r0=Old.ingestMaterial(old,portion,provenance),r1=B.ingestMaterial(ordinary,portion,provenance),r2=B.ingestMaterial(research,portion,provenance);
 eq(r1,r0);eq(r2,r0);ok(r2.ok);const witness=B.procedureIngestionIdentity(research,r2);ok(witness);identities.push(witness);ingestionResults.push(r2);
 eq(research.physiology,old.physiology);eq(ordinary.physiology,old.physiology);eq(bodyProjection(research),bodyProjection(old));
}
const duration=Math.ceil(simulationSeconds(1));
for(let i=0;i<duration;i++){
 advance(Old,old,1);advance(B,ordinary,1);advance(B,research,1);
 eq(research.physiology,old.physiology,'enabled but old cap not binding exact');eq(ordinary.physiology,old.physiology,'default exact');eq(bodySignals(research),oldSignals(old));eq(bodyProjection(research),bodyProjection(old));
}
eq(research.physiology.stomach.length,24);ok(research.physiology.stomach.every(x=>x.sustenanceFeedbackSent&&x.waterFeedbackSent));
const previous=research.physiology.stomach.slice(),feedback=research.physiology.feedback.slice(),before=JSON.stringify(research),beforeMass=previous.reduce((n,x)=>n+x.remainingMassGrams,0);
const newPortion={massGrams:30,energyKcal:10,waterMl:10,toxicity:0,digestHours:1};
eq(Old.canIngestMaterial(old,newPortion),{ok:false,code:'TOO_FULL'});
eq(B.canIngestMaterial(ordinary,newPortion),{ok:false,code:'TOO_FULL'});
eq(B.canIngestMaterial(research,newPortion),{ok:true,code:'CAN_SWALLOW'});
eq(JSON.stringify(research),before,'preflight read-only');
const result=B.ingestMaterial(research,newPortion,{objectId:'new-test-portion',actionId:25,provenance:'unit-diagnostic',at:research.elapsed});
eq(result.ok,true);eq(result.code,'SWALLOWED');const identity=B.procedureIngestionIdentity(research,result);ok(identity);
eq(research.physiology.stomach.length,1);eq(research.physiology.researchDigestiveResidues.length,24);
const physical=B.physicalDigestiveRows(research.physiology);eq(physical.length,25);ok(previous.every((x,i)=>x===physical[i]));eq(physical[24].id,result.ingestionId);
ok(Math.abs(physical.reduce((n,r)=>n+r.remainingMassGrams,0)-(beforeMass+30))<1e-8);
eq(research.physiology.researchDigestiveResidueVersion,1);eq(B.researchDigestiveIntegrityError(research.physiology),null);
for(const [i,r] of ingestionResults.entries())eq(B.procedureIngestionIdentity(research,r),identities[i]);
for(const f of feedback){const witness=B.procedureFeedbackWitness(research,f);ok(witness);eq(witness.ingestionId,f.ingestionId);}
throws(()=>B.validatePhysiology(structuredClone(research.physiology)),/NOT_PERSISTABLE/);
eq(retainedProofIntegrityError(structuredClone(research)),'research-digestive-format-not-persistable');
throws(()=>B.physicalDigestiveRows(structuredClone(research.physiology)),/UNAUTHENTICATED_FORMAT/);
eq(B.procedureIngestionIdentity(structuredClone(research),result),null);
const massAtAdmission=physical.reduce((n,x)=>n+x.remainingMassGrams,0);
const allInitialIds=new Set(previous.map(x=>x.id));
const f=research.physiology,start=structuredClone(f.totals),feedbackSeen=[];
for(let i=0;i<Math.ceil(simulationSeconds(2.1));i++){
 advance(B,research,1);
 const rows=B.physicalDigestiveRows(f),m=rows.reduce((n,x)=>n+x.remainingMassGrams,0);
 ok(m<=massAtAdmission+1e-8);eq(B.researchDigestiveIntegrityError(f),null);ok(f.stomach.length<=24);ok(f.researchDigestiveResidues.length<=RESEARCH_RESIDUE_LIMIT);
 for(const fx of f.feedback){if(fx.ingestionId===result.ingestionId&&!feedbackSeen.some(x=>x.id===fx.id)){const witness=B.procedureFeedbackWitness(research,fx);ok(witness);eq(witness.identity,identity);feedbackSeen.push(structuredClone(fx));}}
}
ok(feedbackSeen.some(x=>x.effect==='sustained'));ok(feedbackSeen.some(x=>x.effect==='water relief'));eq(B.physicalDigestiveRows(f).length,0);
const energyAccount=f.totals.absorbedKcal+f.totals.discardedKcal,waterAccount=f.totals.absorbedWaterMl+f.totals.discardedWaterMl;
ok(Math.abs(energyAccount-f.totals.ingestedKcal)<1e-6);ok(Math.abs(waterAccount-f.totals.ingestedWaterMl)<1e-6);
// Pending evidence saturation remains a rejection without a physical false label.
const pending=make();B.enableResearchDigestiveResidues(pending);
for(let i=0;i<24;i++)ok(B.ingestMaterial(pending,{massGrams:1,energyKcal:0,waterMl:0,toxicity:0,digestHours:4},{actionId:i+1,provenance:'unit-diagnostic'}).ok);
const pendingBefore=JSON.stringify(pending);eq(B.ingestMaterial(pending,newPortion),{ok:false,code:'DIGESTIVE_EVIDENCE_BUSY'});eq(JSON.stringify(pending),pendingBefore);
const full=make();B.enableResearchDigestiveResidues(full);ok(B.ingestMaterial(full,{massGrams:1400,energyKcal:1,waterMl:0},{actionId:1,provenance:'unit-diagnostic'}).ok);
const fb=JSON.stringify(full);eq(B.ingestMaterial(full,{massGrams:1}),{ok:false,code:'TOO_FULL'});eq(JSON.stringify(full),fb);eq(B.ingestMaterial(full,{massGrams:NaN}),{ok:false,code:'INVALID_MATERIAL'});eq(JSON.stringify(full),fb);
// Isolated fake runtime cannot authorize native body state, and its limits
// are independently exercised without creating any actual ingestion proof.
const runtime=createResearchDigestiveRuntime(),dummy=make();runtime.enableResearchDigestiveResidues(dummy);
const synthetic=i=>({id:'unit-'+i,remainingMassGrams:1,remainingKcal:0,remainingWaterMl:0,absorbedKcal:0,absorbedWaterMl:0,harm:0,toxicity:0,feedbackSent:true,waterFeedbackSent:true,sustenanceFeedbackSent:true});
for(let i=1;i<=RESEARCH_RESIDUE_LIMIT+1;i++){
 const admit=runtime.researchDigestiveAdmission(dummy,1);
 if(admit?.ok===false){eq(admit.code,'DIGESTIVE_EVIDENCE_BUSY');break;}
 runtime.prepareResearchDigestiveAdmission(dummy,1);const x=synthetic(i);dummy.physiology.stomach.push(x);runtime.registerResearchDigestiveInput(dummy,x);
}
eq(dummy.physiology.researchDigestiveResidues.length+dummy.physiology.stomach.length,128);const dummyBefore=JSON.stringify(dummy);eq(runtime.researchDigestiveAdmission(dummy,1),{ok:false,code:'DIGESTIVE_EVIDENCE_BUSY'});
eq(JSON.stringify(dummy),dummyBefore);
throws(()=>B.canIngestMaterial(dummy,{massGrams:1}),/UNAUTHENTICATED_FORMAT/);
const unauth=structuredClone(dummy.physiology);throws(()=>runtime.physicalDigestiveRows(unauth),/UNAUTHENTICATED_FORMAT/);
const stamp=dummy.physiology.researchDigestiveResidues[0],originalMass=stamp.remainingMassGrams;stamp.remainingMassGrams=.5;
ok(runtime.researchDigestiveIntegrityError(dummy.physiology));throws(()=>runtime.researchDigestiveAdmission(dummy,1),/ROW_MUTATED/);stamp.remainingMassGrams=originalMass;
eq(runtime.researchDigestiveIntegrityError(dummy.physiology),null);
const removed=dummy.physiology.researchDigestiveResidues.pop();ok(runtime.researchDigestiveIntegrityError(dummy.physiology));throws(()=>runtime.researchDigestiveAdmission(dummy,1),/ROW_SET_CHANGED/);dummy.physiology.researchDigestiveResidues.push(removed);
eq(runtime.researchDigestiveIntegrityError(dummy.physiology),null);
const originalBody=dummy.physiology;dummy.physiology=structuredClone(originalBody);throws(()=>runtime.researchDigestiveAdmission(dummy,1),/STALE_SCOPE/);dummy.physiology=originalBody;
dummy.epoch++;throws(()=>runtime.physicalDigestiveRows(dummy.physiology),/STALE_SCOPE/);
throws(()=>B.enableResearchDigestiveResidues(ordinary),/REQUIRES_FRESH_LIFE/);
const out={checks,beforeFirstChange:{rows:24,priorMass:beforeMass,elapsed:duration},actualNewIngestion:{id:result.ingestionId,paidPhysicalMass:30,feedback:feedbackSeen},physicalMassAfter:massAtAdmission,unresolvedBound:R.maxDigestiveInputs,residueBound:RESEARCH_RESIDUE_LIMIT,oldDefaultExact:true,pendingAndMassControls:true,copyAndSaveRejected:true,energyAccount,waterAccount};
console.log(JSON.stringify(out,null,2));
