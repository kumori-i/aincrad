import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const [reportPath,output,...paths]=process.argv.slice(2),report=JSON.parse(fs.readFileSync(reportPath)),hash=x=>createHash('sha256').update(x).digest('hex');
let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++};const cases=[];
for(let i=0;i<paths.length;i++){
 const d=JSON.parse(fs.readFileSync(paths[i])),r=report.out[i];eq(d.site.ecologySeed,r.seed);eq(d.socialArm,r.arm);
 const candidates=[];
 for(const e of r.eligible){
  const w=e.proposal.observation;
  const receipts=d.rows.filter(x=>x.actorId===w.peer&&x.t===w.t&&x.row.kind==='completion'&&x.row.request?.type==='sample'&&x.row.request.targetId===w.sourceTarget&&x.row.result?.ok===true&&x.row.result.code==='SWALLOWED'&&x.row.result.durationSeconds>0);
  const seen=d.expressionWitnesses.filter(x=>x.actor===w.actor&&x.peer===w.peer&&x.t===w.t&&x.at===w.at&&x.sourceTarget===w.sourceTarget&&x.sourceCue===w.sourceCue);
  ok(seen.length===1);ok(e.entry.view.inventory.includes(e.proposal.target));
  const menu=d.menus.find(m=>m.t===e.t&&m.view.actor===e.actor);ok(menu?.actualMatch);eq(menu.trace.choices[e.proposal.index],e.proposal.choice);eq(menu.actual,e.proposal.base.action);
  const actual=receipts.length===1?{event:receipts[0].row.eventId,at:receipts[0].row.end.at,source:receipts[0].row.request.targetId}:null;
  candidates.push({t:e.t,at:e.entry.at,actor:e.actor,target:e.proposal.target,cue:e.proposal.cue,base:e.proposal.base.action,choice:e.proposal.choice.action,gap:e.proposal.gap,witness:w,validatedPeerSample:actual,ownPriorSampleCount:e.ownSamples.length,ownPriorBodyChains:e.chains.length});
 }
 const uniqueSource=new Set(candidates.map(x=>x.actor+':'+x.target)).size;
 cases.push({seed:r.seed,arm:r.arm,counts:r.counts,visibleWitnesses:r.visibleWitnesses,unknownOwnSampleCues:r.unknownOwnSampleCues,candidates,uniqueSource,validated:candidates.filter(x=>x.validatedPeerSample).length});
}
fs.writeFileSync(output,JSON.stringify({checks,sourceAuditChecks:report.checks,fullReportHash:hash(fs.readFileSync(reportPath)),authority:false,cases},null,2)+'\n');console.log(JSON.stringify(cases.map(c=>({seed:c.seed,arm:c.arm,candidates:c.candidates.length,uniqueSource:c.uniqueSource,validated:c.validated,first:c.candidates[0]}))));
