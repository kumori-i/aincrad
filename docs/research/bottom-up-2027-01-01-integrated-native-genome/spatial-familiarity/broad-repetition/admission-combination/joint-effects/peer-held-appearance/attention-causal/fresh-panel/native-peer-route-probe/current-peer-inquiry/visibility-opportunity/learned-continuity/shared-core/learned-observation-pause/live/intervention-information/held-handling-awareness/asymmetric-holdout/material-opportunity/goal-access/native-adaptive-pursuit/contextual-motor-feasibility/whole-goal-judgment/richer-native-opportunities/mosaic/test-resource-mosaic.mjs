import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';import {createOzarkEcology,validateOzarkEcology} from './source/src/ozark-ecology.js';import {createOzarkEcology as frozen} from './source/src/frozen-ozark-ecology.js';import {ECOLOGY_RULES as R} from './source/src/ecology-config.js';import {ecologyEnergy} from './source/src/ecology.js';
const g=createOzarkWorldGeometry(),h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++;},ok=x=>{a.ok(x);checks++;};const reports=[];
for(const seed of [74261,74263,74264]){
 const old=frozen(g,seed,0,{finiteAquatic:true}),plain=createOzarkEcology(g,seed,0,{finiteAquatic:true}),same=createOzarkEcology(g,seed,0,{finiteAquatic:true,resourceMosaic:false});eq(h(plain),h(old));eq(h(same),h(old));
 const rich=createOzarkEcology(g,seed,0,{finiteAquatic:true,resourceMosaic:true}),richAgain=createOzarkEcology(g,seed,0,{finiteAquatic:true,resourceMosaic:true});eq(h(rich),h(richAgain));validateOzarkEcology(rich,g,{seed,elapsed:0,finiteAquatic:true});checks++;
 ok(rich.plants.length>plain.plants.length&&rich.plants.length<=R.maxPlants);eq(rich.plants.slice(0,plain.plants.length),plain.plants);eq(rich.animals,plain.animals);
 ok(Math.abs(rich.ledger.initialKcal-ecologyEnergy(rich))<1e-7);ok(rich.ledger.initialKcal>=plain.ledger.initialKcal);eq(rich.elapsed,0);
 for(const p of rich.plants.slice(plain.plants.length))eq(g.classify(p.position.x,p.position.y,16).reason,'dry-ground');
 const count=a=>a.plants.reduce((s,p)=>(s[p.kind]=(s[p.kind]??0)+1,s),{});reports.push({seed,ordinary:count(plain),mosaic:count(rich),added:rich.plants.length-plain.plants.length,initialKcal:rich.ledger.initialKcal});
}
a.throws(()=>createOzarkEcology(g,74263,0,{resourceMosaic:'true'}));checks++;console.log(JSON.stringify({checks,reports}));
