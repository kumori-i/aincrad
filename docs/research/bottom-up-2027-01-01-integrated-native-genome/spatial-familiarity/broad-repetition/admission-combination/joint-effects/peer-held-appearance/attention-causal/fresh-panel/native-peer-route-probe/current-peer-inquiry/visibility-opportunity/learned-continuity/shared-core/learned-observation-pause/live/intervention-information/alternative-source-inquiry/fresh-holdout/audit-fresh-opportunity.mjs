import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},out=[];
for(let i=3;i<process.argv.length;i+=2){
 const d=JSON.parse(fs.readFileSync(process.argv[i])),b=JSON.parse(fs.readFileSync(process.argv[i+1]));
 eq(d.site,b.site);eq(d.alternativeArm,'rank-withheld');eq(d.plannedSeconds,1800);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const norm=(x,k)=>{if(k!=='final')return x[k];const y=structuredClone(x[k]);for(const z of y){ok(typeof z.discovery.changeMemory.worldId==='string');delete z.discovery.changeMemory.worldId;}return y;},hashes={};
 for(const k of Object.keys(b)){const n=norm(b,k);eq(norm(d,k),n,k);hashes[k]=hash(n);}
 eq(d.alternativeOffers.length,d.alternativeDecisions.length);ok(d.alternativeOffers.length<=1);
 for(const g of d.alternativeDecisions){eq(g.actual,g.z.base.action);eq(g.without.reason,'not-one-proven-relevant-source');const menu=b.menus.find(x=>x.t===g.t&&x.view.actor===g.actor);ok(menu);eq(menu.actual,g.actual);eq(menu.actualMatch,true);}
 out.push({seed:d.site.ecologySeed,seconds:d.seconds,ordinaryFields:Object.keys(b).length,hashes,counts:d.alternativeCounts,decisions:d.alternativeDecisions,chainRecords:d.chainReceipts.length,final:d.final.map(x=>({actor:x.id,available:x.physiology.availableEnergyKcal,absorbed:x.physiology.totals.absorbedKcal}))});
}
const result={checks,authority:false,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({seed,seconds,counts,decisions,chainRecords})=>({seed,seconds,counts,opportunities:decisions.length,chainRecords}))}));
