// Verify the actual earlier learned pause now creates its own private
// same-action exposure record, only after the true native completion.
import fs from 'node:fs';import a from 'node:assert/strict';
const [live,proof,parity]=process.argv.slice(3,6).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y)=>{a.deepEqual(x,y);checks++},ok=x=>{a.ok(x);checks++},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
eq(live.site.ecologySeed,proof.seed);eq(live.pauseArm,'active');eq(parity.seed,proof.seed);ok(parity.identicalExistingSensoryMemories);
const g=live.pauseChoices[0];ok(g);eq(g.actor,proof.gate.actor);eq(g.t,proof.gate.t);eq(g.z,proof.gate.choice);eq(g.actual,{type:'wait',seconds:5});eq(g.scope,proof.gate.scope);eq(g.activate,true);
const req=live.rows.find(x=>x.actorId===g.actor&&x.t===g.t&&x.row.kind==='request'),end=live.rows.find(x=>x.actorId===g.actor&&x.row.kind==='completion'&&same(x.row.token,req?.row.token));ok(req&&end);eq(end.row.result,proof.arms[0].paid.result);eq(end.row.end.at,proof.arms[0].paid.endAt);
const port=live.interventionLive.find(x=>same(x.scope,g.scope));ok(port);const exposures=[];
for(const h of [120,300]){const record=port.records.find(r=>r.horizon===h&&r.record.decisionTick===g.t&&r.record.action==='wait')?.record;ok(record);eq(record.id,JSON.stringify(req.row.token));eq(record.source,live.peerRouteQueries.find(q=>q.actor===g.actor&&q.t===g.t).peer.id);eq(record.recognizedTick,end.t);eq(record.windowEndTick,g.t+h);const witnessed=live.observedChangeLive.find(x=>same(x.scope,g.scope)).witnesses.some(w=>w.source===record.source&&w.begin>=g.t&&w.end<=g.t+h);eq(record.eventOccurred,witnessed);eq(record.elapsedActionSeconds,end.row.result.durationSeconds);
 const before=port.predictions.find(x=>x.horizon===h&&x.t===g.t),after=port.predictions.find(x=>x.horizon===h&&x.t>end.t);ok(before);eq(before.action,'wait');eq(before.prediction,before.wait);if(after){eq(after.wait.reason,'own-intervention-information-estimate');ok(after.wait.actionSupport>=(before.wait.actionSupport??0)+1);}
 exposures.push({horizon:h,record,before:{t:before.t,estimate:before.wait},after:after?{t:after.t,actualAction:after.action,waitEstimate:after.wait}:null});
}
const result={checks,seed:proof.seed,authority:false,actor:g.actor,gateAt:g.at,exposures,interpretation:'own completed pause supplies action-specific witnessed information evidence, distinct from prior passive forecast; no generalized benefit or causal action superiority asserted'};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
