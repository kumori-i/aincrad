// Further prospective screening for modest-temporal-care arbitration.
// Prior individually isolated paid sample with a later observed effect
// is evidence a single operation can sometimes matter, NOT proof current
// dose is sufficient or that delaying care is advantageous.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {relevantNeeds} from '../../../../dna/experimental/body-relevance.mjs';
const [out,file]=process.argv.slice(2),d=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),counts={},records=[];
for(const q of d.delayQueries){
 const needs=relevantNeeds(q.body);
 const windows=q.forecasts.filter(x=>needs.includes(x.q.need)&&x.pendingQuery&&['before-earlier-observed-window','within-earlier-observed-window'].includes(x.pending?.reason));
 if(!windows.length)continue;
 const entries=[];
 for(const w of windows){
  const need=w.q.need,qualifying=[];
  for(const group of w.pending.forecast.instances)for(const ex of group.examples){
   // Only actual earlier paid samples, exact prior own receipt and effect,
   // no further paid ingestion before recognition. Do not use current
   // episode's future body outcome. Context equality is a diagnostic,
   // not an authored promise of sufficient dose.
   const c=d.chainReceipts.find(x=>x.t<q.t&&x.record.actor===q.actor&&x.record.session===q.scope.session&&x.record.epoch===q.scope.epoch&&x.record.recognitionEvent===ex.event&&x.record.ingestionId===ex.ingestion);
   a.ok(c&&c.record[need]==='easing'&&c.record.recognizedAt<q.at);
   const r=c.record,sample=d.metabolicReceipts.find(x=>x.actor===r.actor&&x.receipt.token.session===r.session&&x.receipt.token.epoch===r.epoch&&x.receipt.result.ingestionId===r.ingestionId&&x.receipt.result.ok&&x.receipt.result.durationSeconds>0);
   a.ok(sample);
   const request=d.rows.find(x=>x.row.kind==='request'&&same(x.row.token,sample.receipt.token)),earlier=d.delayQueries.find(x=>x.actor===r.actor&&x.t===request?.t&&x.target===r.outputTarget);
   a.ok(request&&earlier);
   const intervening=d.metabolicReceipts.filter(x=>x.actor===r.actor&&x.receipt.token.session===r.session&&x.receipt.token.epoch===r.epoch&&x.receipt.result.ok&&x.receipt.result.durationSeconds>0&&x.receipt.end.at>r.sampledAt&&x.receipt.end.at<r.recognizedAt&&x.receipt.result.ingestionId!==r.ingestionId);
   if(intervening.length)continue;
   const sameContext=earlier.body[need]===q.body[need]&&earlier.body.hunger===q.body.hunger&&earlier.body.overall===q.body.overall;
   qualifying.push({target:r.outputTarget,ingestion:r.ingestionId,sampledAt:r.sampledAt,recognizedAt:r.recognizedAt,event:r.recognitionEvent,sameContext,earlierBody:earlier.body,paidSeconds:sample.receipt.result.durationSeconds});
  }
  const unique=new Set(qualifying.map(x=>x.target)),sameBody=new Set(qualifying.filter(x=>x.sameContext).map(x=>x.target));const reason=sameBody.size>=2?'two-context-matched-isolated-prior-identities':unique.size>=2?'two-isolated-prior-identities-context-mismatch':'insufficient-isolated-prior-identities';
  counts[reason]=(counts[reason]??0)+1;entries.push({need,reason,support:qualifying,distinct:unique.size,sameContextDistinct:sameBody.size});
 }
 records.push({actor:q.actor,target:q.target,t:q.t,at:q.at,body:q.body,entries});
}
const r={seed:d.site.ecologySeed,rawSha256:d.rawSha256,choices:records.length,counts,records,limit:'Isolation is prior paid one-operation effect association, not quantity or causation guarantee. No policy change.'};fs.writeFileSync(out,JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({seed:r.seed,choices:r.choices,counts:r.counts},null,2));
