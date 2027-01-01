// Pair-level environmental diagnostic only, no agent decision authority.
import fs from 'node:fs';import a from 'node:assert/strict';const out=[];let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=x=>{a.ok(x);checks++},p=JSON.parse(fs.readFileSync(process.argv[3]));
const records=[];for(let i=4;i<process.argv.length;i+=2){const d=JSON.parse(fs.readFileSync(process.argv[i])),q=JSON.parse(fs.readFileSync(process.argv[i+1]));eq(d.proofDiagnostics.length,0);eq(d.plannedSeconds,1800);const site=p.find(x=>x.ecologySeed===d.site.ecologySeed&&x.band===d.site.band);ok(site);eq(site,d.site);eq(q.out.length,1);eq(q.out[0].seed,site.ecologySeed);const halves=[];
 for(const [j,from] of [0,900].entries()){
  const actors=q.out[0].actors.map(x=>({actor:x.actor,...x.halves[j]}));ok(actors.every(x=>x.from===from));const avg=k=>actors.reduce((n,x)=>n+(x[k]??0),0)/actors.length;
  halves.push({from,actors:actors.map(x=>({actor:x.actor,visiblePeerFraction:x.visiblePeerFraction,peerRouteQueries:x.peerRouteQueries,understandingMenus:x.optionalUnderstandingMenus,energyLedger:x.energyLedger,needs:x.needs,bodyEnergy:x.bodyEnergy,actualMetabolicReceipts:x.actualMetabolicReceipts})),meanVisibleFraction:avg('visiblePeerFraction'),totalPeerQueries:actors.reduce((n,x)=>n+x.peerRouteQueries,0),totalUnderstandingMenus:actors.reduce((n,x)=>n+x.optionalUnderstandingMenus,0),totalAbsorbedKcal:actors.reduce((n,x)=>n+x.energyLedger.absorbedKcal,0),totalMetabolizedKcal:actors.reduce((n,x)=>n+x.energyLedger.metabolizedKcal,0),totalAvailableAfter:actors.reduce((n,x)=>n+x.energyLedger.availableAfter,0)});
 }
 records.push({seed:site.ecologySeed,band:site.band,compactness:site.compactness,waterDistance:site.waterDistance,sharedFormDistance:site.sharedFormDistance,matchedGroup:site.matchedGroup,halves});
}
for(const seed of [...new Set(records.map(x=>x.seed))]){
 const c=records.find(x=>x.seed===seed&&x.band==='compact'),d=records.find(x=>x.seed===seed&&x.band==='diffuse');ok(c&&d);eq(c.matchedGroup,d.matchedGroup);ok(d.compactness-c.compactness>=40);
 const diffs=c.halves.map((x,j)=>({from:x.from,meanVisibleFraction:x.meanVisibleFraction-d.halves[j].meanVisibleFraction,peerQueries:x.totalPeerQueries-d.halves[j].totalPeerQueries,understandingMenus:x.totalUnderstandingMenus-d.halves[j].totalUnderstandingMenus,absorbedKcal:x.totalAbsorbedKcal-d.halves[j].totalAbsorbedKcal,metabolizedKcal:x.totalMetabolizedKcal-d.halves[j].totalMetabolizedKcal,availableAfter:x.totalAvailableAfter-d.halves[j].totalAvailableAfter}));
 out.push({seed,compact:c,diffuse:d,pairedDifferences:diffs});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,compactness:[x.compact.compactness,x.diffuse.compactness],pairedDifferences:x.pairedDifferences}))}));
