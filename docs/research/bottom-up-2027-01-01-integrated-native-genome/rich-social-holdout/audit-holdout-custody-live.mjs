import fs from 'node:fs';import a from 'node:assert/strict';
const report=JSON.parse(fs.readFileSync('holdout-custody-identity.json'));let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++};
const cases=[];
for(const path of process.argv.slice(2)){
 const d=JSON.parse(fs.readFileSync(path)),r=report.out.find(x=>x.seed===d.site.ecologySeed&&x.arm===d.thermalArm);
 eq(d.plannedSeconds,1200);eq(d.proofDiagnostics.length,0);eq(d.ecologyValidation.accepted,true);
 const expected=r.rows.map(({h,recognition,result})=>({h,recognition,result,record:result.record??null}));
 eq(d.bindingReports,expected,'exact actual bind/independent sensory replay');
 for(const [k,v] of Object.entries(d.bindingStats)){const s=JSON.parse(k);eq(v,expected.filter(x=>x.record?.actor===s.actor&&x.record.session===s.session&&x.record.epoch===s.epoch&&x.record.scene===s.scene).map(x=>x.record).slice(-64),'private actor scope memory');}
 cases.push({seed:d.site.ecologySeed,seconds:d.seconds,actualLive:true,counts:r.counts,visibleStateTransitions:d.stateHypotheses.length,visiblePeerSamples:d.expressionWitnesses.length,bindings:r.rows.filter(x=>x.result.record),stats:Object.entries(d.bindingStats).map(([k,v])=>({scope:JSON.parse(k),retained:v.length}))});
}
fs.writeFileSync('holdout-custody-live.json',JSON.stringify({checks,authority:false,cases},null,2)+'\n');console.log(JSON.stringify(cases.map(x=>({seed:x.seed,counts:x.counts,seconds:x.seconds,visibleStateTransitions:x.visibleStateTransitions,visiblePeerSamples:x.visiblePeerSamples}))));
