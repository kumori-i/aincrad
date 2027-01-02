// Research-only independent physical/learning audit. Engine metadata is
// used offline to verify conservation and provenance; sensory observations,
// prior personal trials and actual body receipts determine learning evidence.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {researchFruitFamily,researchFruitSerialFamily} from './source/src/research-fruit-phenotypes.js';import {ECOLOGY_MATERIALS as M} from './source/src/ecology-config.js';import {cue} from './peer-cue.mjs';import {ownSampleHistory} from './own-sample-history.mjs';import {attest} from './native-prediction-port.mjs';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},close=(x,y,k)=>ok(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<1e-7+1e-9*Math.max(Math.abs(x),Math.abs(y)),k),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x);const out=[];
function profile(seed,r){const p={id:r.parent,kind:r.type==='apple'?'apple_tree':r.type==='berry'?'bramble':r.family?.startsWith('a')?'apple_tree':'bramble'};return Number.isSafeInteger(r.serial)?researchFruitSerialFamily(seed,p,r.serial):researchFruitFamily(seed,p);}
function armAudit(d){
 eq(d.plannedSeconds,1800);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);eq(d.phenotypeReport.mode,d.phenotypeArm);const r=d.phenotypeReport,created=new Map(),receipts=[];
 if(d.phenotypeArm==='ordinary'){eq(r.created.length,0);eq(r.grown.length,0);eq(r.directBites.length,0);}
 const parentFamilies=new Map(r.families.map(x=>[x.parent,x]));
 for(const x of r.created){
  ok(!created.has(x.id));created.set(x.id,x);const p=profile(d.site.ecologySeed,x),base=M[x.type];ok(p&&base);eq(x.family,p.name);eq(x.shape,p.shape);eq(x.color,p.color);eq(x.texture,p.texture);eq(x.massGrams,base.massGrams);eq(x.energyKcal,base.energyKcal);eq(x.baseWaterMl,base.waterMl);close(x.waterMl,base.waterMl*((r.mode==='physical'||r.mode==='cohort-physical')?p.waterFactor:1));ok(x.waterMl<=x.massGrams);
  if(x.origin==='detach'){
   const c=d.contacts.filter(c=>c.request?.targetId===x.parent&&(c.completion?.result?.materialId===x.id||c.completion?.result?.resultObjectId===x.id));eq(c.length,1,'actual native detachment provenance');ok(c[0].completion.result.ok&&c[0].completion.result.durationSeconds>0);ok(['pull','strike'].includes(c[0].request.type));if(x.heldBy!==null)eq(x.heldBy,c[0].actorId);
   const o=c[0].end.objects.find(y=>y.id===x.id);
   if(o)eq(cue(o),JSON.stringify([x.shape,x.color,x.texture]));receipts.push({id:x.id,origin:x.origin,parent:x.parent,actor:c[0].actorId,token:c[0].completion.token,event:c[0].completion.eventId,duration:c[0].completion.result.durationSeconds});
  }else {eq(x.origin,'fall');eq(x.heldBy,null);receipts.push({id:x.id,origin:x.origin,parent:x.parent});}
 }
 for(const x of r.grown){if(x.serials)continue;const p=profile(d.site.ecologySeed,x),base=M[x.family.startsWith('a')?'apple':'berry'];eq(x.family,p.name);ok(Number.isSafeInteger(x.count)&&x.count>0);close(x.waterMl,x.count*base.waterMl*((r.mode==='physical'||r.mode==='cohort-physical')?p.waterFactor:1));}
 for(const x of r.directBites){const p=profile(d.site.ecologySeed,x),base=M[x.family.startsWith('a')?'apple':'berry'];eq(x.family,p.name);close(x.waterMl,base.waterMl*((r.mode==='physical'||r.mode==='cohort-physical')?p.waterFactor:1));}
 const physicalSamples=[];
 for(const x of d.digestiveTransfers){
  const f=x.event,stock=created.get(f.target);if(!stock)continue;
  // Real transfer audit occurs at the physical ingestion callback, not an
  // inferred result or agent reward.
  ok(f.before&&f.portion&&f.after);close(f.before.waterMl/f.before.massGrams,stock.waterMl/stock.massGrams);close(f.before.energyKcal/f.before.massGrams,stock.energyKcal/stock.massGrams);
  const fraction=f.portion.massGrams/f.before.massGrams;close(f.portion.waterMl,f.before.waterMl*fraction);close(f.portion.energyKcal,f.before.energyKcal*fraction);eq(f.portion.objectId,f.target);
  if(f.ingestion?.ok!==true){close(f.after.massGrams,f.before.massGrams);close(f.after.energyKcal,f.before.energyKcal);close(f.after.waterMl,f.before.waterMl);continue;}
  close(f.after.massGrams,f.before.massGrams-f.portion.massGrams);close(f.after.energyKcal,f.before.energyKcal-f.portion.energyKcal);close(f.after.waterMl,f.before.waterMl-f.portion.waterMl);close(f.after.humanRemovedKcal-f.before.humanRemovedKcal,f.portion.energyKcal);
  const rec=d.metabolicReceipts.find(y=>y.actor===f.actorId&&y.t===x.t&&y.request.targetId===f.target&&y.receipt.result.ingestionId===f.ingestion.ingestionId);
  ok(rec&&rec.receipt.result.ok===true&&rec.receipt.result.code==='SWALLOWED'&&rec.receipt.result.durationSeconds>0,'native paid sample');
  const auth=d.authenticBodyFeedback.filter(y=>y.actor===f.actorId&&y.feedback.ingestionId===f.ingestion.ingestionId);
  for(const y of auth){eq(y.authentic,true);eq(y.feedback.objectId,f.target);eq(y.feedback.actionId,rec.event);ok(y.feedback.at>rec.receipt.end.at);}
  physicalSamples.push({actor:f.actorId,target:f.target,family:stock.family,at:rec.receipt.end.at,event:rec.event,ingestionId:f.ingestion.ingestionId,portion:f.portion,physicalStock:stock,feedback:auth});
 }
 const actors=[];
 for(const n of d.final){
  const actor=n.id,p=d.heldGestureLive.find(x=>x.scope.actor===actor),sc={...p.scope,scene:'valley'},menus=d.menus.filter(m=>m.view.actor===actor&&m.view.epoch===sc.epoch&&m.view.scene===sc.scene),held=new Map(),seen=new Map();
  for(const m of menus)for(const o of m.view.objects){const k=cue(o);if(!k)continue;if(!seen.has(k))seen.set(k,m.at);if(m.view.inventory.includes(o.id)){if(!held.has(k))held.set(k,{firstAt:m.at,ids:[]});const a=held.get(k);if(!a.ids.includes(o.id))a.ids.push(o.id);}}
  const samples=ownSampleHistory(sc,Math.round(d.seconds*60)+1,d),first=new Map();
  for(const s of samples){if(s.cue&&!first.has(s.cue))first.set(s.cue,s.t/60);}
  const ownChains=d.chainReceipts.filter(x=>x.record.actor===actor),uniqueRelief=new Set(ownChains.filter(x=>x.record.effect==='sustained').map(x=>x.record.outputCue));
  const sampleReceipts=d.metabolicReceipts.filter(x=>x.actor===actor&&x.request.type==='sample'&&x.receipt.result.ok===true&&x.receipt.result.code==='SWALLOWED'),feedback=d.authenticBodyFeedback.filter(x=>x.actor===actor),knownByObject=new Map(),foodReuse=[];
  // Distinguish strictly earlier own authentic bodily outcome, ordinary
  // purposeful sample and distinct matching visible material identity.
  // This is temporal evidence, not a causal proof of choice.
  for(const rec of sampleReceipts){
   const sample=samples.find(x=>x.target===rec.request.targetId&&d.rows.some(y=>y.actorId===actor&&y.t===x.t&&same(y.row.token,rec.receipt.token)&&y.row.kind==='request'));
   if(sample?.cue)knownByObject.set(rec.request.targetId,sample.cue);
   const decision=d.decisions.find(x=>x.actor===actor&&x.action.type==='sample'&&x.action.targetId===rec.request.targetId&&d.rows.some(y=>y.actorId===actor&&y.t===x.t&&y.row.kind==='request'&&same(y.row.token,rec.receipt.token)));
   if(!decision||decision.need!=='food'||!sample?.cue)continue;
   const support=feedback.filter(x=>x.feedback.effect==='sustained'&&x.feedback.at<decision.at&&knownByObject.get(x.feedback.objectId)===sample.cue);
   if(support.length)foodReuse.push({t:decision.t,target:sample.target,cue:sample.cue,distinctSource:support.some(x=>x.feedback.objectId!==sample.target),support:support.map(x=>({object:x.feedback.objectId,feedback:x.feedback.id,at:x.feedback.at}))});
  }
  actors.push({actor,held:[...held.entries()].map(([cue,x])=>({cue,...x,firstSample:first.get(cue)??null})),seen:seen.size,samples:samples.length,uniqueTried:first.size,unknownSample:samples.filter(x=>!x.cue).length,actualSwallowed:sampleReceipts.length,physicalVariantSamples:physicalSamples.filter(x=>x.actor===actor).length,chains:ownChains.length,uniqueRelief:[...uniqueRelief],foodReuse,heldGestureQueries:p.queries.length,absorbedKcal:n.physiology.totals.absorbedKcal,absorbedWater:n.physiology.totals.absorbedWaterMl,metabolizedKcal:n.physiology.totals.metabolizedKcal,available:n.physiology.availableEnergyKcal,health:n.physiology.health,body:d.bodySamples.filter(b=>b.actor===actor).at(-1)?.body??null});
 }
 return {seed:d.site.ecologySeed,arm:d.phenotypeArm,site:d.site,seconds:d.seconds,plannedSeconds:d.plannedSeconds,ecologyValidation:d.ecologyValidation,created:r.created,grown:r.grown,directBites:r.directBites,receipts,physicalSamples,actors};
}
for(const f of process.argv.slice(3)){const d=JSON.parse(fs.readFileSync(f));out.push(armAudit(d));}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,arm:x.arm,seconds:x.seconds,created:x.created.length,families:[...new Set(x.created.map(r=>r.family))],growth:x.grown.length,bites:x.directBites.length,physicalSamples:x.physicalSamples.length,actors:x.actors.map(a=>({actor:a.actor,held:a.held.length,tried:a.uniqueTried,swallowed:a.actualSwallowed,chains:a.chains,reliefCues:a.uniqueRelief.length,reuse:a.foodReuse.length,distinctReuse:a.foodReuse.filter(r=>r.distinctSource).length,kcal:a.absorbedKcal,water:a.absorbedWater,available:a.available,health:a.health}))}))}));
