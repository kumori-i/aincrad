import fs from 'node:fs';import a from 'node:assert/strict';import {partitionDigestiveRows,physicalOrdering,projectAdmission} from './digestive-partition-workbench.mjs';import {BIOLOGY_PROFILES as profiles} from './source/src/biology-config.js';import {canIngestMaterial,tickPhysiology} from './source/src/biology.js';
const bottleneck=JSON.parse(fs.readFileSync(process.argv[2])),d=JSON.parse(fs.readFileSync(process.argv[3])),snapshot=d.bodySamples.find(x=>x.actor===bottleneck.actor&&x.t/60===bottleneck.snapshotAt),p=profiles[snapshot.physiology.profile];
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++;},ok=x=>{a.ok(x);checks++;};
const copy=()=>({id:'diagnostic-copy',epoch:0,lifecycle:'AWAKE',mode:'discovery',elapsed:snapshot.t/60,physiology:structuredClone(snapshot.physiology),thermal:{hot:0,cold:0,wetness:0},feelings:{}});
const original=copy(),split=copy(),before=JSON.stringify(original),part=partitionDigestiveRows(split.physiology.stomach,p);ok(part);
eq(part.pending.length,8);eq(part.residues.length,16);eq(physicalOrdering(part),split.physiology.stomach);ok(physicalOrdering(part).every((x,i)=>x===split.physiology.stomach[i]));eq(part.authority,false);
eq(canIngestMaterial(original,{massGrams:30}),{ok:false,code:'TOO_FULL'});const initialProjection=projectAdmission(part,30);eq(initialProjection,{reason:'hypothetical-room',eligible:true,authority:false});eq(JSON.stringify(original),before);
eq(projectAdmission(part,1400),{reason:'physical-full',eligible:false,authority:false});
const progression=[];
for(let t=1;t<=300;t++){
 const partition=partitionDigestiveRows(split.physiology.stomach,p);ok(partition);
 const ordered=physicalOrdering(partition);eq(ordered,split.physiology.stomach);ok(ordered.every((x,i)=>x===split.physiology.stomach[i]));
 split.physiology.stomach=ordered;
 original.elapsed+=1;split.elapsed+=1;
 tickPhysiology(original,1,{feltTemperature:20,hour:12});tickPhysiology(split,1,{feltTemperature:20,hour:12});
 eq(split,original,'all native physical fields and ordinary feedback precisely equal after partition/flatten');
 if(t%30===0)progression.push({t,physicalRows:partition.pending.length+partition.residues.length,pending:partition.pending.length,closed:partition.residues.length,mass:partition.mass});
}
eq(projectAdmission(part,30).reason,'invalid','stale/mutated partition cannot be reused');
const out={checks,seconds:300,initial:{pending:part.pending.length,closed:part.residues.length,mass:part.mass,projection:initialProjection,originalNative:'TOO_FULL'},progression,staleProjection:'invalid',authority:false,limitChanged:false};
fs.writeFileSync(process.argv[4],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify(out,null,2));
