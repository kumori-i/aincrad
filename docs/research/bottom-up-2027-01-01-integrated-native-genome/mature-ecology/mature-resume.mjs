import fs from 'node:fs';import {gzipSync,gunzipSync} from 'node:zlib';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createOzarkWorldGeometry} from './source/src/ozark-world-geometry.js';
import {createOzarkEcology,tickOzarkEcology,validateOzarkEcology,bindOzarkEcology} from './source/src/ozark-ecology.js';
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
const initial=stats(env.ecology),initialHash=hash(env.ecology);
function advance(e,start,end,checkpoints) {
 for(let i=start/step+1;i<=end/step;i++){tickEnvironment(e,step);tickOzarkEcology(e.ecology,step,e,[],{},g);if(i%(600/step)===0){checkpoints.push(stats(e.ecology));console.error('mature-world',i*step,e.ecology.materials.length,'materials');}}
 a.equal(e.elapsed,end);a.equal(e.ecology.elapsed,end);
}
function rehydrate(b){const x=JSON.parse(gunzipSync(b));a.equal(hash(x.env),x.environmentHash);a.equal(x.seed,seed);a.equal(x.initialHash,initialHash);a.equal(x.env.seed,seed);a.equal(x.env.elapsed,x.elapsed);a.equal(x.env.ecology.elapsed,x.elapsed);bindOzarkEcology(x.env.ecology,g);return x;}
function pack(e,checkpoints){return gzipSync(JSON.stringify({seed,initialHash,elapsed:e.elapsed,environmentHash:hash(e),env:e,checkpoints}),{level:9});}
if(process.argv[2]==='parity'){
 const control=env;advance(control,0,30,[]);const c=rehydrate(pack(control,[]));advance(control,30,60,[]);advance(c.env,30,60,[]);a.equal(hash(c.env),hash(control));console.log('Exact 30+30 second environment resume parity',hash(control));process.exit(0);
}
const end=Number(process.argv[2]),input=process.argv[3];
a.ok(Number.isInteger(end)&&end>0&&end<=seconds&&end%600===0);
const previous=input?rehydrate(fs.readFileSync(input)):{env,elapsed:0,checkpoints:[]};
a.ok(end>previous.elapsed);
const current=previous.env,checkpoints=previous.checkpoints;
advance(current,previous.elapsed,end,checkpoints);
const b=pack(current,checkpoints),roundtrip=rehydrate(b);a.equal(hash(roundtrip.env),hash(current));
fs.writeFileSync('mature-checkpoint-'+end+'.json.gz',b);
console.log(JSON.stringify({seed,elapsed:end,digest:hash(current.ecology),environmentHash:hash(current),checkpoints},null,2));
if(end!==seconds)process.exit(0);
const final=stats(current.ecology),digest=hash(current.ecology);validateOzarkEcology(current.ecology,g,{seed,elapsed:seconds,finiteAquatic:true});a.equal(hash(current.ecology),digest);
fs.writeFileSync('mature-environment.json',JSON.stringify(current,null,2)+'\n');
const output={seed,seconds,step,initialHash,digest,environmentHash:hash(current),initial,final,checkpoints};
fs.writeFileSync('mature-results.json',JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify({seed,seconds,digest,final},null,2));
