import a from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';const [x,y]=process.argv.slice(3).map(f=>JSON.parse(readFileSync(f))),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++};
eq(x.site,y.site);eq(x.plannedSeconds,y.plannedSeconds);eq(x.proofDiagnostics.length,0);eq(y.proofDiagnostics.length,0);eq(x.accessArm,'shadow');eq(y.accessArm,'shadow');
const hashes={};for(const k of Object.keys(y)){let a0=structuredClone(x[k]),b0=structuredClone(y[k]);if(k==='final')for(const n of [...a0,...b0])delete n.discovery.changeMemory.worldId;
 if(['accessOffers','accessDecisions','accessSubstitutions'].includes(k))for(const r of a0)for(const o of r.query.options)delete o.observedPlan;
 if(k==='motorReceipts')for(const r of a0)delete r.motor.observedPlan;
 eq(a0,b0,k);hashes[k]=hash(b0);
}
const out={checks,fields:Object.keys(hashes).length,seed:x.site.ecologySeed,authority:false,hashes};writeFileSync(process.argv[2],JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,fields:out.fields,seed:out.seed}));
