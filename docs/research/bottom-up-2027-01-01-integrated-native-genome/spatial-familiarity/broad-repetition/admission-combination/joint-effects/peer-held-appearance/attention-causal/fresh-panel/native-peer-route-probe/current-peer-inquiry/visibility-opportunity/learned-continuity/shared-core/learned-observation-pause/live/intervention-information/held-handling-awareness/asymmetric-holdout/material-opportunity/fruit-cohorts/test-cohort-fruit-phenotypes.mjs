import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';import {createOzarkEcology,validateOzarkEcology,tickOzarkEcology} from './source/src/ozark-ecology.js';import {interactEcologyObject,lookupEcologyObject,describeEcologyObject,consumeEcologyMaterial,ecologyEnergy} from './source/src/ecology.js';import {enableResearchFruitPhenotypes,researchFruitReport,prepareResearchFruit,planResearchFruitGrowth} from './source/src/research-fruit-phenotypes.js';import {ECOLOGY_RULES as R,ECOLOGY_MATERIALS as M} from './source/src/ecology-config.js';import {createOzarkState} from './source/src/ozark-save.js';
const g=createOzarkWorldGeometry(),seed=74247,mk=()=>createOzarkEcology(g,seed,0,{finiteAquatic:true}),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},close=(x,y)=>ok(Math.abs(x-y)<1e-7);
const base=mk(),a0=mk(),p0=mk(),h=hash(base);enableResearchFruitPhenotypes(a0,'cohort-appearance');enableResearchFruitPhenotypes(p0,'cohort-physical');eq(hash(a0),h);eq(hash(p0),h);
for(const type of ['apple','berry']){
 const p=base.plants.find(x=>x.kind===(type==='apple'?'apple_tree':'bramble')&&x.quantity>=4&&g.canOccupy(x.position.x,x.position.y,10));ok(p);
 const outcomes=[];
 for(const e of [a0,p0]){
  const plant=e.plants.find(x=>x.id===p.id),initial=plant.quantity,identities=[],water=[],appearances=[],serials=[];
  const initialReport=researchFruitReport(e).families.find(x=>x.parent===p.id);eq(initialReport.remaining.length,initial);eq(new Set(initialReport.families).size,4);
  for(let i=0;i<4;i++){
   const inventory=[],before=e.ledger.humanRemovedKcal,energy=ecologyEnergy(e),prepared=prepareResearchFruit(e,plant);eq(prepared.serial,i);
   const r=interactEcologyObject(e,p.id,'pull',{actorId:'aster',position:p.position,inventory});eq(r.ok,true);const m=lookupEcologyObject(e,r.materialId),view=describeEcologyObject(e,m.id,{actorId:'aster'});eq(plant.quantity,initial-i-1);eq(m.massGrams,M[type].massGrams);eq(m.energyKcal,M[type].energyKcal);eq(m.waterMl,prepared.waterMl);close(ecologyEnergy(e),energy);eq(view.appearance.color,prepared.profile.color);eq(Object.keys(view).sort(),['appearance','count','id','motion','position','scene']);identities.push(m.id);water.push(m.waterMl);serials.push(prepared.serial);appearances.push(view.appearance);
   const sample=consumeEcologyMaterial(e,m.id,.1,{actorId:'aster'});eq(sample.ok,true);close(sample.material.waterMl,water.at(-1)*.1);close(ecologyEnergy(e)+e.ledger.humanRemovedKcal,energy+before);
   validateOzarkEcology(e,g,{seed,elapsed:0,finiteAquatic:true});checks++;
  }
  eq(new Set(appearances.map(x=>JSON.stringify(x))).size,4);eq(new Set(serials).size,4);eq(researchFruitReport(e).families.find(x=>x.parent===p.id).remaining.length,initial-4);
  outcomes.push({identities,water,appearances});
 }
 eq(outcomes[0].identities,outcomes[1].identities);eq(outcomes[0].appearances,outcomes[1].appearances);eq(new Set(outcomes[0].water).size,1);eq(new Set(outcomes[1].water).size,4);
}
const s=createOzarkState(g,{communicationSeed:42}),e=mk();s.environment.ecology=e;enableResearchFruitPhenotypes(e,'cohort-physical');
const p=e.plants.find(p=>p.kind==='apple_tree'&&p.quantity>0&&p.quantity<p.capacity);ok(p);const token=prepareResearchFruit(e,p);p.fallHours=R.fruitFallDays*24-.001;p.growth=2;const initial=p.quantity;
const plan=planResearchFruitGrowth(e,p,2,1e9);eq(plan.count,2);ok(plan.waterMl>0);
tickOzarkEcology(e,R.stepSeconds,s.environment,[],{},g);
const report=researchFruitReport(e),fall=report.created.find(x=>x.parent===p.id&&x.origin==='fall'),grown=report.grown.find(x=>x.parent===p.id);ok(fall);eq(fall.serial,token.serial);eq(fall.waterMl,token.waterMl);if(grown){eq(grown.serials.length,grown.count);eq(grown.families.length,grown.count);close(grown.waterMl,plan.waterMl);}
const final=report.families.find(x=>x.parent===p.id);eq(final.remaining.length,p.quantity);eq(p.quantity,initial+(grown?.count??0)-1);validateOzarkEcology(e,g,{seed,elapsed:R.stepSeconds,finiteAquatic:true});checks++;
console.log(JSON.stringify({checks,fall,grown:grown??null}));
