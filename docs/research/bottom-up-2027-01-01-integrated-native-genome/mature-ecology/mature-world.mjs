import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkEcology,tickOzarkEcology,validateOzarkEcology} from './source/src/ozark-ecology.js';
import {createEnvironment,tickEnvironment} from './source/src/environment.js';
import {describeEcologyObject} from './source/src/ecology.js';
import {CONFIG} from './source/src/config.js';
const seed=74198,seconds=14400,step=.5,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
a.equal(CONFIG.dayRealSeconds*4,seconds);const g=createOzarkWorldGeometry(),env=createEnvironment(seed,{mode:'discovery',populate:false});
env.ecology=createOzarkEcology(g,seed,0,{finiteAquatic:true});
const stats=e=>{
 const material=e.materials.map(m=>({appearance:describeEcologyObject(e,m.id)?.appearance,spoiled:m.spoiled,mass:m.massGrams}));
 const views={};for(const m of material){const p=m.appearance;if(!p||!(m.mass>0))continue;const cue=JSON.stringify([p.shape,p.color,p.texture]);const r=views[cue]??={odors:{},fresh:0,spoiled:0};r.odors[p.smell]=(r.odors[p.smell]??0)+1;r[m.spoiled?'spoiled':'fresh']++;}
 return {elapsed:e.elapsed,plants:e.plants.length,animals:e.animals.length,materials:e.materials.length,materialFresh:material.filter(m=>!m.spoiled).length,materialSpoiled:material.filter(m=>m.spoiled).length,views,contrastingAppearance:Object.entries(views).filter(([_,r])=>r.fresh>0&&r.spoiled>0&&Object.keys(r.odors).length>=2).map(([cue,r])=>({cue,...r}))};
};
const initial=stats(env.ecology),initialHash=hash(env.ecology),checkpoints=[];
for(let i=1;i<=seconds/step;i++){tickEnvironment(env,step);tickOzarkEcology(env.ecology,step,env,[],{},g);if(i%(600/step)===0){checkpoints.push(stats(env.ecology));console.error('mature-world',i*step,env.ecology.materials.length,'materials');}}
a.equal(env.elapsed,seconds);a.equal(env.ecology.elapsed,seconds);
const final=stats(env.ecology),digest=hash(env.ecology);validateOzarkEcology(env.ecology,g,{seed,elapsed:seconds,finiteAquatic:true});a.equal(hash(env.ecology),digest);
fs.writeFileSync('mature-environment.json',JSON.stringify(env,null,2)+'\n');
const output={seed,seconds,step,initialHash,digest,environmentHash:hash(env),initial,final,checkpoints};
fs.writeFileSync('mature-results.json',JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify({seed,seconds,digest,final},null,2));
