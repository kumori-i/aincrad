import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const key=JSON.stringify,hash=x=>createHash('sha256').update(x).digest('hex'),read=f=>JSON.parse(fs.readFileSync(f));
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++};
const paths=['rich-social-results','rich-retained-results','rich-temporal-results','rich-pose-results','rich-nourishment-results','rich-nochange-results','rich-thermal-results'];
const raw=Object.fromEntries(paths.map(p=>[p,read(p+'.json')]));
const strip=x=>{const y=structuredClone(x);delete y.arm;return y;};
const cases=[];
for(let i=0;i<4;i+=2){
 const social=raw[paths[0]].cases[i],retained=raw[paths[1]].all[i],temporal=raw[paths[2]].results[i],pose=raw[paths[3]].out[i],nourish=raw[paths[4]].out[i],noChange=raw[paths[5]].results[i],thermal=raw[paths[6]].pairs[i/2];
 eq(strip(social),strip(raw[paths[0]].cases[i+1]));eq(strip(retained),strip(raw[paths[1]].all[i+1]));eq(strip(temporal),strip(raw[paths[2]].results[i+1]));
 eq(pose,raw[paths[3]].out[i+1]);eq(nourish,raw[paths[4]].out[i+1]);eq(noChange,raw[paths[5]].results[i+1]);eq(thermal.first,null);
 const actors=social.actors.map(({crossTargetReuse,proposals,...x})=>({...x,crossTargetReuse:crossTargetReuse.length,firstThreeReuse:crossTargetReuse.slice(0,3),proposalCounts:Object.fromEntries(Object.entries(Object.groupBy(proposals,p=>p.kind)).map(([k,v])=>[k,v.length]))}));
 const events=social.events.map(e=>({...e,menuCandidates:{count:e.menuCandidates.length,options:e.menuCandidates.flatMap(m=>m.options).length,selected:e.menuCandidates.filter(m=>m.options.some(o=>o.selected)).length,first:e.menuCandidates[0]??null}}));
 const p=pose.forecasts.map(x=>({actor:x.actor,peer:x.peer,t:x.t,at:x.at,category:x.prediction.category,categoryCorrect:x.categoryCorrect,sourceValidation:x.sourceValidation??null,...(x.sourceValidation?{hypothesis:x.hypothesis}:{} )}));
 cases.push({seed:social.site,seconds:social.seconds,pairedThermalIdentical:true,prefixFields:thermal.prefixFields,thermalChecks:thermal.checks,actors,physicalSocial:{events,validated:events.filter(e=>e.truth).length,novel:events.filter(e=>e.truth&&!e.known).length,novelLaterOwn:events.filter(e=>e.truth&&!e.known&&e.firstOwn).length,novelLaterNewTarget:events.filter(e=>e.truth&&!e.known&&e.firstOwnIsNewTarget).length,radialFull:social.radialFull,radialPrefix:social.radialPrefix,socialPredictions:social.socialPredictions,socialRegistered:social.socialRegistered,socialObserved:social.socialObserved},retained:{counts:retained.counts,admissions:retained.admissions,results:retained.results},shadowTemporal:temporal,pose:{stats:pose.stats,forecasts:p},nourishment:{summary:nourish.summary,paths:nourish.paths},noChange:{summary:noChange.summary,records:noChange.records}});
}
const report={checks,sourceAudits:Object.fromEntries(paths.map(p=>[p,{checks:raw[p].checks,sha256:hash(fs.readFileSync(p+'.json'))}])),independentSites:cases.length,pairedArmsAreNotIndependent:true,cases};
fs.writeFileSync('rich-compact-results.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(cases.map(c=>({seed:c.seed,physical:c.physicalSocial.events.length,validated:c.physicalSocial.validated,novel:c.physicalSocial.novel,novelLaterOwn:c.physicalSocial.novelLaterOwn,novelLaterNewTarget:c.physicalSocial.novelLaterNewTarget,pose:c.pose.stats,nourishment:c.nourishment.summary,noChange:c.noChange.summary}))));
