import fs from 'node:fs';import a from 'node:assert/strict';import {attestLocalCompletion} from './native-local-completion-proof.mjs';import {validatePaidReceipt} from './paid-receipt.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';
const [out,...files]=process.argv.slice(2),results=[];let checks=0;
for(const file of files){const d=JSON.parse(fs.readFileSync(file)),rows=[],reasons={};for(const c of d.contacts){const original=classifyTypedOutcome(c.actorId,c),paid=validatePaidReceipt(c.actorId,c);if(original.ok||!paid.ok||!['piece_displaced','piece_detached'].includes(c.completion.result.code))continue;
 const local=attestLocalCompletion(c.actorId,c,d.frames),reason=local.reason;reasons[reason]=(reasons[reason]??0)+1;if(!local.ok)continue;
 // Offline validation only, never supplied to the actor: inspect earlier
 // actual other-body terminal receipts within this own action interval.
 const peers=d.contacts.filter(x=>x.actorId!==c.actorId&&x.request.targetId===c.request.targetId&&x.endTick>c.t&&x.endTick<local.beforeTicks[0]).map(x=>({actor:x.actorId,event:x.completion.eventId,at:x.end.elapsed,terminal:x.completion.result,paid:validatePaidReceipt(x.actorId,x).ok})).filter(x=>x.paid&&['piece_displaced','piece_detached'].includes(x.terminal.code));
 a.equal(local.event,String(c.completion.eventId));a.equal(local.afterCount,local.beforeCount-1);a.equal(local.output,paid.r.resultObjectId??paid.r.materialId);checks+=3;
 rows.push({at:c.start.elapsed,t:c.t,originalReason:original.reason,local,overlapPeers:peers});
 }
 const r={seed:d.site.ecologySeed,arm:d.purposeArm??d.socialNovelArm??d.detailArm,seconds:d.seconds,reasons,recovered:rows.length,peerPrior:rows.filter(x=>x.overlapPeers.length).length,rows};results.push(r);console.log(JSON.stringify({...r,rows:undefined}));
}
fs.writeFileSync(out,JSON.stringify({checks,lives:results},null,2)+'\n');console.log(JSON.stringify({checks,recovered:results.reduce((s,r)=>s+r.recovered,0)}));
