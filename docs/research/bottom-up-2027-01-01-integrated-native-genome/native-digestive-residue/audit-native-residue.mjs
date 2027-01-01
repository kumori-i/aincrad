import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {validatePhysiology} from './source/src/biology.js';import {BIOLOGY_RULES as R,BIOLOGY_PROFILES} from './source/src/biology-config.js';
import {RESEARCH_RESIDUE_LIMIT} from './source/src/research-digestive-residues.js';
const [off,on]=process.argv.slice(2,4).map(p=>JSON.parse(fs.readFileSync(p))),key=x=>JSON.stringify(x),hash=x=>createHash('sha256').update(key(x)).digest('hex');
let checks=0;const eq=(x,y,msg)=>{a.deepEqual(x,y,msg);checks++;},ok=(x,msg)=>{a.ok(x,msg);checks++;};
const near=(x,y,msg)=>{ok(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<1e-6,msg+': '+x+' vs '+y);};
eq(off.site,on.site);eq(off.seconds,on.seconds);eq(off.residueArm,'off');eq(on.residueArm,'on');eq(off.proofDiagnostics.length,0);eq(on.proofDiagnostics.length,0);eq(off.ecologyValidation.accepted,true);eq(on.ecologyValidation.accepted,true);
const first=off.rows.findIndex((r,i)=>key(r)!==key(on.rows[i]));ok(first>=0,'native difference expected');
const b=off.rows[first],c=on.rows[first];eq(b.t,c.t);eq(b.actorId,c.actorId);eq(b.row.token,c.row.token);eq(b.row.kind,'completion');eq(c.row.kind,'completion');eq(b.row.request,c.row.request);eq(b.row.end,c.row.end);eq(b.row.eventId,c.row.eventId);eq(b.row.result.ok,false);eq(b.row.result.code,'TOO_FULL');eq(c.row.result.ok,true);eq(c.row.result.code,'SWALLOWED');eq(b.row.result.durationSeconds,c.row.result.durationSeconds);ok(c.row.result.ingestionId);
const t=b.t,actor=b.actorId,target=b.row.request.targetId,ingestion=c.row.result.ingestionId;
const beforeRows=off.rows.slice(0,first);eq(beforeRows,on.rows.slice(0,first),'all rows identical before first changed completion, even within tick');
const prefix={rows:hash(beforeRows)};
for(const f of ['decisions','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts','hypotheses','proposals','looseRecords','looseQueries','chainQueries','radialLearned','expressionWitnesses']){
 const at=x=>x.endTick??x.t??x.observedAt??x.q?.t;
 const x=off[f].filter(r=>at(r)<t),y=on[f].filter(r=>at(r)<t);eq(x,y,f);prefix[f]=hash(x);
}
eq(off.appraisalEvents.filter(r=>r.at<b.row.end.at),on.appraisalEvents.filter(r=>r.at<b.row.end.at));prefix.appraisalEvents=hash(off.appraisalEvents.filter(r=>r.at<b.row.end.at));
const me=(d)=>d.metabolicReceipts.find(x=>x.t===t&&x.actor===actor&&x.event===b.row.eventId),m0=me(off),m1=me(on);ok(m0&&m1&&m0.before&&m1.before);
eq(m0.before,m1.before,'physical body before changed paid completion');eq(m1.before.pending,24);eq(m1.before.residues,0);eq(m1.before.marker,null);ok(m1.before.mass<1400);
eq(m0.after.marker,null);eq(m1.after.marker,1);ok(m1.after.residues>0);ok(m1.after.pending<=24);ok(m1.after.residues<=RESEARCH_RESIDUE_LIMIT);
const newRow=m1.after.physical.find(r=>r.id===ingestion);ok(newRow);eq(newRow.actionId,c.row.eventId);eq(newRow.objectId,target);eq(newRow.at,c.row.end.at);
const capBefore=m1.before.mass,portion=newRow.originalMassGrams;ok(capBefore+portion<BIOLOGY_PROFILES.human.stomachCapacityGrams);ok(portion>0&&portion<=30+1e-8);
eq(m1.before.massIds,m1.after.massIds.filter(id=>id!==ingestion),'physical order and all original rows retained through changed intake');
near(m1.after.totals.ingestedKcal-m1.before.totals.ingestedKcal,newRow.originalKcal,'new intake energy');near(m1.after.totals.ingestedWaterMl-m1.before.totals.ingestedWaterMl,newRow.originalWaterMl,'new intake water');
near(m0.after.totals.ingestedKcal,m0.before.totals.ingestedKcal,'old refused energy unchanged');near(m0.after.totals.ingestedWaterMl,m0.before.totals.ingestedWaterMl,'old refused water unchanged');
// Authoritative finite transfer, independent of surrounding world ticks.
const findTransfer=d=>d.digestiveTransfers.find(x=>x.t===t&&x.event.actorId===actor&&x.event.target===target),tr0=findTransfer(off),tr1=findTransfer(on);
ok(tr0&&tr1);eq(tr0.event.before,tr1.event.before);eq(tr0.event.portion,tr1.event.portion);eq(tr0.event.before,tr0.event.after,'refusal cannot remove physical material');eq(tr0.event.ingestion.ok,false);eq(tr1.event.ingestion.ok,true);eq(tr1.event.ingestion.ingestionId,ingestion);
for(const k of ['massGrams','energyKcal','waterMl'])near(tr1.event.before[k]-tr1.event.after[k],tr1.event.portion[k],k+' stock transfer');
near(tr1.event.portion.massGrams,newRow.originalMassGrams,'exact ingested mass');near(tr1.event.portion.energyKcal,newRow.originalKcal,'exact ingested energy');near(tr1.event.portion.waterMl,newRow.originalWaterMl,'exact ingested water');
near(tr1.event.after.humanRemovedKcal-tr1.event.before.humanRemovedKcal,newRow.originalKcal,'finite ecology ledger energy');
near(tr1.event.after.discardedKcal-tr1.event.before.discardedKcal,tr1.event.removed?tr1.event.after.energyKcal:0,'discard remainder');
const proof=on.authenticBodyFeedback.filter(x=>x.actor===actor&&x.feedback.ingestionId===ingestion&&x.feedback.actionId===c.row.eventId&&x.feedback.objectId===target&&x.feedback.at>=c.row.end.at);
ok(proof.every(x=>x.authentic));const linked=on.chainReceipts.filter(x=>x.record.actor===actor&&x.record.ingestionId===ingestion&&x.record.secondEvent===c.row.eventId&&x.record.outputTarget===target);
for(const d of [off,on])for(const q of d.final){
 const f=q.physiology,rows=[...f.stomach,...(f.researchDigestiveResidues??[])],mass=rows.reduce((n,x)=>n+x.remainingMassGrams,0),energy=rows.reduce((n,x)=>n+x.remainingKcal,0),water=rows.reduce((n,x)=>n+x.remainingWaterMl,0);
 ok(f.stomach.length<=R.maxDigestiveInputs);ok((f.researchDigestiveResidues?.length??0)<=RESEARCH_RESIDUE_LIMIT);ok(mass<=BIOLOGY_PROFILES[f.profile].stomachCapacityGrams+1e-7);eq(new Set(rows.map(x=>x.id)).size,rows.length);
 near(energy+f.totals.absorbedKcal+f.totals.discardedKcal,f.totals.ingestedKcal,'final energy');
 near(water+f.totals.absorbedWaterMl+f.totals.discardedWaterMl,f.totals.ingestedWaterMl,'final water');
 if(f.researchDigestiveResidueVersion!==undefined){a.throws(()=>validatePhysiology(f),/NOT_PERSISTABLE/);checks++;}
}
function stats(d){
 const sample=d.metabolicReceipts.filter(x=>x.request.type==='sample'),result={samples:sample.length,swallowed:sample.filter(x=>x.receipt.result.ok&&x.receipt.result.code==='SWALLOWED').length,tooFull:sample.filter(x=>x.receipt.result.code==='TOO_FULL').length,evidenceBusy:sample.filter(x=>x.receipt.result.code==='DIGESTIVE_EVIDENCE_BUSY').length,authenticFeedback:d.authenticBodyFeedback.length,bodyFeedbackForActor:d.authenticBodyFeedback.filter(x=>x.actor===actor).length,firstPartition:d.metabolicReceipts.filter(x=>x.before?.marker===null&&x.after.marker===1).map(x=>({t:x.t,actor:x.actor,target:x.request.targetId??null,beforePending:x.before.pending,afterPending:x.after.pending,afterResidues:x.after.residues,beforeMass:x.before.mass,afterMass:x.after.mass,result:x.receipt.result.code})),final:d.final.map(x=>({actor:x.id,pending:x.physiology.stomach.length,residues:x.physiology.researchDigestiveResidues?.length??0,held:x.inventory.items.length,body:d.bodySamples.filter(b=>b.actor===x.id).at(-1)?.body}))};
 return result;
}
const out={checks,seed:on.site.ecologySeed,seconds:on.seconds,prefixFields:Object.keys(prefix).length,prefixHash:hash(prefix),first:{t,at:c.row.end.at,actor,target,event:c.row.eventId,ingestion,off:b.row.result,on:c.row.result,before:{pending:m1.before.pending,mass:m1.before.mass},after:{pending:m1.after.pending,residues:m1.after.residues,mass:m1.after.mass},portion:tr1.event.portion,proof,linked,oldTransfer:tr0.event,newTransfer:tr1.event},off:stats(off),on:stats(on)};
fs.writeFileSync(process.argv[4],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
