// Offline physical fruit cohort ledger. No material-family or water
// labels supplied to any learner. Every initial/grown serial is
// retained, transferred by actual detach/fall/bite, discarded or
// retired exactly once; each retains its predetermined physical water.
import fs from 'node:fs';import a from 'node:assert/strict';import {researchFruitSerialFamily} from './source/src/research-fruit-phenotypes.js';import {ECOLOGY_MATERIALS as M} from './source/src/ecology-config.js';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},close=(a,b,k)=>ok(Math.abs(a-b)<1e-7+1e-9*Math.max(Math.abs(a),Math.abs(b)),k),out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),r=d.phenotypeReport,initial=d.phenotypeInitialReport;eq(d.ecologyValidation.accepted,true);eq(d.proofDiagnostics.length,0);eq(r.mode,d.phenotypeArm);eq(initial.mode,d.phenotypeArm);ok(r.mode.startsWith('cohort-'));
 const physical=r.mode==='cohort-physical',parents=new Map(),p=(id,type)=>{if(!parents.has(id))parents.set(id,{id,type,initial:[],grown:[],removed:[],final:[],retired:[],actualWater:0,grownWater:0,retiredWater:0});const x=parents.get(id);eq(x.type,type);return x;},fromFamily=f=>f.startsWith('a')?'apple':'berry',
 family=(x,serial)=>researchFruitSerialFamily(d.site.ecologySeed,{id:x.id,kind:x.type==='apple'?'apple_tree':'bramble'},serial),
 water=(x,serial)=>M[x.type].waterMl*(physical?family(x,serial).waterFactor:1);
 for(const x of initial.families){const q=p(x.parent,x.type);eq(x.remaining,Array.from({length:x.remaining.length},(_,i)=>i));eq(x.nextSerial,x.remaining.length);eq(x.families,x.remaining.map(i=>family(q,i).name));q.initial=[...x.remaining];}
 for(const x of r.grown){if(!x.serials?.length)continue;const t=fromFamily(x.families[0]),q=p(x.parent,t);eq(x.serials.length,x.count);eq(x.families,x.serials.map(i=>family(q,i).name));close(x.waterMl,x.serials.reduce((n,i)=>n+water(q,i),0));q.grown.push(...x.serials);q.grownWater+=x.waterMl;}
 for(const x of [...r.created,...r.directBites,...(r.discarded??[])]){const q=p(x.parent,x.type??fromFamily(x.family));ok(Number.isSafeInteger(x.serial)&&x.serial>=0);eq(x.family,family(q,x.serial).name);close(x.waterMl,water(q,x.serial));q.removed.push(x.serial);q.actualWater+=x.waterMl;}
 for(const x of r.retired??[]){const q=p(x.parent,x.type);q.retired.push(...x.serials);q.retiredWater+=x.waterMl;close(x.waterMl,x.serials.reduce((n,i)=>n+water(q,i),0));}
 for(const x of r.families){const q=p(x.parent,x.type);q.final=[...x.remaining];eq(x.families,x.remaining.map(i=>family(q,i).name));eq(x.nextSerial,q.initial.length+q.grown.length);}
 let initialWater=0,grownWater=0,removedWater=0,finalWater=0,retiredWater=0,fruits=0;
 for(const x of parents.values()){
  const stock=[...x.initial,...x.grown],end=[...x.removed,...x.final,...x.retired],sorted=v=>[...v].sort((a,b)=>a-b);
  eq(sorted(stock),Array.from({length:stock.length},(_,i)=>i),x.id+' sequential fruit assignment');eq(sorted(end),sorted(stock),x.id+' no duplicated or missing fruit');
  const a0=x.initial.reduce((s,i)=>s+water(x,i),0),a1=x.final.reduce((s,i)=>s+water(x,i),0);
  close(a0+x.grownWater,x.actualWater+x.retiredWater+a1,x.id+' physical water stock closure');
  initialWater+=a0;grownWater+=x.grownWater;removedWater+=x.actualWater;finalWater+=a1;retiredWater+=x.retiredWater;fruits+=stock.length;
 }
 close(initialWater+grownWater,removedWater+retiredWater+finalWater);
 out.push({seed:d.site.ecologySeed,arm:r.mode,parents:parents.size,fruits,created:r.created.length,bites:r.directBites.length,discarded:r.discarded.length,retired:r.retired.length,water:{initialWater,grownWater,removedWater,finalWater,retiredWater},counts:{initial:[...parents.values()].reduce((s,x)=>s+x.initial.length,0),grown:[...parents.values()].reduce((s,x)=>s+x.grown.length,0),remaining:[...parents.values()].reduce((s,x)=>s+x.final.length,0)}});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
