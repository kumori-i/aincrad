// Unit fixture only: advance one actual native growth/fall tick with
// a ripe natural plant close to its existing fall timer. No placement,
// timer, growth adjustment or forced action in autonomous experiments.
import a from 'node:assert/strict';import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';import {createOzarkEcology,validateOzarkEcology,tickOzarkEcology} from './source/src/ozark-ecology.js';import {createOzarkState} from './source/src/ozark-save.js';import {lookupEcologyObject,describeEcologyObject} from './source/src/ecology.js';import {ECOLOGY_MATERIALS as M,ECOLOGY_RULES as R} from './source/src/ecology-config.js';import {enableResearchFruitPhenotypes,researchFruitFamily,researchFruitReport} from './source/src/research-fruit-phenotypes.js';import {CONFIG} from './source/src/config.js';
const g=createOzarkWorldGeometry(),seed=74248;let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};
const s=createOzarkState(g,{communicationSeed:42}),e=createOzarkEcology(g,seed,0,{finiteAquatic:true});s.environment.ecology=e;enableResearchFruitPhenotypes(e,'physical');
const p=e.plants.find(p=>p.kind==='apple_tree'&&p.quantity>0&&researchFruitFamily(seed,p).waterFactor<1),family=researchFruitFamily(seed,p);ok(p&&family);p.fallHours=R.fruitFallDays*24-.001;
const before=p.quantity,initial=e.elapsed;
tickOzarkEcology(e,R.stepSeconds,s.environment,[],{},g);
const report=researchFruitReport(e),created=report.created.find(x=>x.parent===p.id&&x.origin==='fall');ok(created);const m=lookupEcologyObject(e,created.id);ok(m);eq(m.heldBy,null);eq(m.waterMl,M.apple.waterMl*family.waterFactor);eq(m.massGrams,M.apple.massGrams);eq(m.energyKcal,M.apple.energyKcal);eq(describeEcologyObject(e,m.id).appearance.color,family.color);ok(p.quantity<=before);
validateOzarkEcology(e,g,{seed,elapsed:initial+R.stepSeconds,finiteAquatic:true});checks++;
// Force a normally ripe fertile plant to a natural growth readiness
// boundary in this unit fixture; actual regional uptake must use the
// same fruit-family water fraction as later physical fruit stock.
const grown=e.plants.find(p=>p.kind==='apple_tree'&&p.quantity<p.capacity&&researchFruitFamily(seed,p).waterFactor<1);ok(grown);grown.growth=2;
const growthStart=e.elapsed;
tickOzarkEcology(e,R.stepSeconds,s.environment,[],{},g);
const r2=researchFruitReport(e),growth=r2.grown.find(x=>x.parent===grown.id);if(growth){eq(growth.waterMl,growth.count*M.apple.waterMl*researchFruitFamily(seed,grown).waterFactor);}
validateOzarkEcology(e,g,{seed,elapsed:growthStart+R.stepSeconds,finiteAquatic:true});checks++;
console.log(JSON.stringify({checks,fall:created,growth:growth??null,actualGrowthRecords:r2.grown.length}));
