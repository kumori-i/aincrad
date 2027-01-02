import a from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const d=JSON.parse(readFileSync(process.argv[2])),old=JSON.parse(readFileSync(process.argv[3])),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
let checks=0;const eq=(x,y,label)=>{a.deepEqual(x,y,label);checks++};eq(d.site.ecologySeed,old.seed);eq(d.plannedSeconds,old.horizon??900);eq(d.proofDiagnostics.length,0);const hashes={},bad=[];
for(const k of Object.keys(old.hashes)){let x=structuredClone(d[k]);if(k==='final')for(const n of x)delete n.discovery.changeMemory.worldId;
 if(['accessOffers','accessDecisions','accessSubstitutions'].includes(k))for(const r of x)for(const o of r.query.options)delete o.initialMotor;
 hashes[k]=hash(x);if(hashes[k]!==old.hashes[k])bad.push(k);
}
eq(bad,[],'all prior fields exact');
const out={seed:d.site.ecologySeed,horizon:d.plannedSeconds,checks:checks+Object.keys(hashes).length,fields:Object.keys(hashes).length,authority:false,hashes};
writeFileSync(process.argv[4],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({seed:out.seed,fields:out.fields,checks:out.checks}));
