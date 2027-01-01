import fs from 'node:fs';import a from 'node:assert/strict';import {attestOwnProducedOutput} from './attest-own-produced-output.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';
const [d,p]=process.argv.slice(3,5).map(f=>JSON.parse(fs.readFileSync(f))),q=p.arms.find(r=>r.arm==='joint');let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
eq(d.site.ecologySeed,p.seed);const c=d.contacts.find(c=>c.actorId===p.actor&&c.completion.eventId===q.eventId);ok(c);const strict=classifyTypedOutcome(p.actor,c),own=attestOwnProducedOutput(p.actor,c);
eq(strict.ok,false);eq(own.ok,true);eq(own.visibleCountDelta,0);eq(own.clock.paidSeconds,q.paid);eq(own.output.id,c.completion.result.materialId);
// These mutations cannot be accepted as exact own produced custody.
const bad=(change)=>{const x=structuredClone(c);change(x);eq(attestOwnProducedOutput(p.actor,x).ok,false);};
bad(x=>x.completion.token.actor='mira');bad(x=>x.completion.result.durationSeconds=0);bad(x=>x.liveEvent.id++);bad(x=>x.end.inventory.pop());bad(x=>x.start.inventory.push(own.output.id));bad(x=>x.end.inventory.push(own.output.id));bad(x=>x.start.objects.push(own.output));bad(x=>x.end.objects=x.end.objects.filter(o=>o.id!==own.output.id));bad(x=>x.end.objects.find(o=>o.id===own.sourceBefore.id).position.x++);bad(x=>x.end.objects.find(o=>o.id===own.sourceBefore.id).appearance.color='other');bad(x=>x.end.objects.find(o=>o.id===own.output.id).count=0);bad(x=>x.end.objects.find(o=>o.id===own.output.id).position.x+=1000);bad(x=>x.end.position.x++);
const samples=[];
for(const e of d.rows.filter(x=>x.actorId===p.actor&&x.row.kind==='completion'&&x.row.token?.session===own.token.session&&x.row.token.epoch===own.token.epoch&&x.row.request.type==='sample'&&x.row.request.targetId===own.output.id&&x.row.result.ok&&x.row.result.code==='SWALLOWED'&&x.row.end.at>own.clock.endedAt)){
 const rows=d.rows.filter(x=>x.actorId===p.actor&&same(x.row.token,e.row.token)),rq=rows.find(x=>x.row.kind==='request'),dis=rows.find(x=>x.row.kind==='dispatch-return');ok(rq&&dis?.row.admitted&&!dis.row.threw&&e.row.result.durationSeconds>0);eq(dis.row.normalizedRequest,e.row.request);
 const transfer=d.digestiveTransfers.filter(x=>x.t===e.t&&x.event.actorId===p.actor&&x.event.target===own.output.id&&x.event.ingestion?.ingestionId===e.row.result.ingestionId&&x.event.ingestion.ok&&x.event.portion.massGrams>0);eq(transfer.length,1);
 const bodily=d.authenticBodyFeedback.filter(x=>x.actor===p.actor&&x.epoch===own.token.epoch&&x.authentic&&x.feedback.ingestionId===e.row.result.ingestionId&&x.feedback.actionId===e.row.eventId);
 samples.push({event:e.row.eventId,at:e.row.end.at,paid:e.row.result.durationSeconds,ingestion:e.row.result.ingestionId,massGrams:transfer[0].event.portion.massGrams,bodily:bodily.map(x=>x.feedback)});
}
const result={checks,seed:p.seed,authority:false,strictTypedOutcome:strict,ownOutput:own,samples};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:p.seed,strict,ownOutput:own.output.id,visibleCountDelta:own.visibleCountDelta,samples}));
