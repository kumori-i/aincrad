// Verify authentic direct same-ingestion feedback even when no canonical
// full acquisition chain can be reconstructed. This is retrospective
// outcome evidence only, never input to the earlier native decision.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
const [out,...paths]=process.argv.slice(2),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const result=[];
for(const path of paths){
 const d=read(path),g=d.temporalCareDecisions[0],p=g.args.pending;
 a.equal(d.temporalCareDecisions.length,1);a.equal(g.actor,p.actor);a.equal(g.scope.epoch,p.epoch);a.equal(g.scope.session,p.session);
 const receipt=d.metabolicReceipts.find(x=>x.actor===p.actor&&x.request.type===p.motor&&x.request.targetId===p.target&&x.receipt.result.ingestionId===p.ingestionId&&JSON.stringify([x.receipt.token,x.event])===p.receipt);
 a.ok(receipt);a.ok(receipt.receipt.result.ok);a.ok(receipt.receipt.result.durationSeconds>0);a.equal(receipt.receipt.result.durationSeconds,p.paid);a.equal(receipt.receipt.end.at,p.sampledAt);a.ok(receipt.t<g.t);
 const rows=d.rows.filter(x=>same(x.row.token,receipt.receipt.token)),req=rows.find(x=>x.row.kind==='request'),dispatch=rows.find(x=>x.row.kind==='dispatch-return'),complete=rows.find(x=>x.row.kind==='completion'&&x.row.eventId===receipt.event);
 a.ok(req&&dispatch&&complete);a.equal(dispatch.row.admitted,true);a.equal(dispatch.row.threw,false);a.deepEqual(complete.row,receipt.receipt);a.deepEqual(dispatch.row.normalizedRequest,receipt.request);a.ok(complete.row.result.durationSeconds<=complete.row.end.at-req.row.start.at+1e-8);
 const feedback=d.authenticBodyFeedback.filter(x=>x.authentic&&x.actor===p.actor&&x.epoch===p.epoch&&x.t>g.t&&x.feedback.ingestionId===p.ingestionId&&x.feedback.objectId===p.target&&x.feedback.actionId===receipt.event&&x.feedback.at>g.args.at);
 const canonical=d.chainReceipts.filter(x=>x.record.actor===p.actor&&x.record.session===p.session&&x.record.epoch===p.epoch&&x.record.ingestionId===p.ingestionId&&x.t>g.t);
 const following=d.metabolicReceipts.filter(x=>x.actor===p.actor&&x.t>=g.t&&x.request.type==='sample'&&x.receipt.result.ok&&x.receipt.result.durationSeconds>0).map(x=>({at:x.receipt.end.at,target:x.request.targetId,paid:x.receipt.result.durationSeconds,ingestion:x.receipt.result.ingestionId}));
 result.push({seed:d.site.ecologySeed,arm:d.temporalCareArm,rawSha256:d.rawSha256,gateAt:g.args.at,pending:p,exactPaidReceipt:true,feedback,canonicalChain:canonical.length,following});
}
a.equal(result.length,2);a.deepEqual(result[0].pending,result[1].pending);a.deepEqual(result[0].feedback,result[1].feedback);
a.ok(result[0].feedback.length>0);a.equal(result[0].feedback[0].feedback.energy,'easing');a.equal(result[0].feedback[0].feedback.hunger,'easing');
a.deepEqual(result[0].following.map(x=>[x.target,x.paid]),result[1].following.map(x=>[x.target,x.paid]));
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
console.log({exactSamePriorDirectFeedback:result[0].feedback.length,canonicalChains:result.map(x=>x.canonicalChain),matchedPaidLaterSamples:result[0].following.length});
