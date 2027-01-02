// Read-only coverage audit: compare actual paid sample receipts, existing
// observer-visible endpoint witnesses, and preceding explicit visual
// presentation. Do not grant the observer access to the offline receipt
// or target identity. A missing preceding frame is not evidence of blindness.
import fs from 'node:fs';import a from 'node:assert/strict';
let checks=0;const ok=x=>{a.ok(x);checks++},eq=(x,y)=>{a.deepEqual(x,y);checks++},inc=(o,k)=>o[k]=(o[k]??0)+1;const out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),counters={},rows=[];
 eq(d.proofDiagnostics.length,0);
 for(const s of d.metabolicReceipts){
  if(s.request.type!=='sample'||!s.receipt.result.ok||s.receipt.result.code!=='SWALLOWED')continue;
  inc(counters,'paid-swallowed');ok(s.receipt.result.durationSeconds>0);ok(s.receipt.result.ingestionId);
  const observer=d.final.find(x=>x.id!==s.actor)?.id;ok(observer);
  const req=d.rows.find(x=>x.row.kind==='request'&&JSON.stringify(x.row.token)===JSON.stringify(s.receipt.token));ok(req);
  const frames=d.frames.filter(x=>x.actor===observer&&x.t>=req.t&&x.t<s.t&&x.epoch===s.receipt.token.epoch&&x.scene===s.receipt.end.scene&&x.awake);
  const seen=frames.filter(x=>x.peer?.id===s.actor),grip=seen.filter(x=>x.grips?.some(y=>y.visibility==='occupied'&&y.body?.id===s.request.targetId)),objects=seen.filter(x=>x.objects.some(y=>y.id===s.request.targetId)),last=seen.at(-1);
  const witnesses=d.expressionWitnesses.filter(x=>x.actor===observer&&x.peer===s.actor&&x.t===s.t&&x.sourceTarget===s.request.targetId);
  ok(witnesses.length<=1);if(witnesses.length)inc(counters,'endpoint-witness');if(seen.length)inc(counters,'peer-visible-during-paid-interval');if(grip.length)inc(counters,'source-visible-grip');if(objects.length)inc(counters,'source-visible-object');if(witnesses.length&&!grip.length&&!objects.length)inc(counters,'endpoint-witness-without-prior-explicit-source-projection');if(seen.length&&!witnesses.length)inc(counters,'visible-peer-no-endpoint-witness');
  if(witnesses.length&&last&&s.t-last.t<=15)inc(counters,'endpoint-preceding-frame');
  rows.push({actor:s.actor,observer,source:s.request.targetId,start:req.t,end:s.t,frames:frames.length,seen:seen.length,grip:grip.length,objects:objects.length,endpoint:witnesses.length>0,precedingGap:last?s.t-last.t:null,visibleSourceIdsLast:last?[...last.objects.map(x=>x.id),...last.grips.filter(x=>x.visibility==='occupied').map(x=>x.body.id)]:[],paid:s.receipt.result.durationSeconds});
 }
 out.push({seed:d.site.ecologySeed,seconds:d.plannedSeconds,arm:d.naturalArm??d.continuationArm??d.alternativeArm??'ordinary',counters,rows});
}
const result={checks,analysisOnly:true,authority:false,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(({seed,arm,counters})=>({seed,arm,counters}))}));
