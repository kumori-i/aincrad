// Read-only follow-through from the calibrated first causal appearance
// inquiry. Later divergent actions are descriptive, not separately matched.
import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const [result,active,withheld]=process.argv.slice(3,6).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
eq(active.site,withheld.site);eq(active.site.ecologySeed,result.seed);
function verifyBody(d,r){
 const c=d.contacts.find(c=>c.actorId===r.actor&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.firstEvent),typed=c?classifyTypedOutcome(r.actor,c):null,own=c?attest(r.actor,c):null,output=typed?.effect==='custody-acquired'?typed?.evidence.sourceAfter:typed?.effect==='material-detached'?typed?.evidence.successor:null;
 ok(typed?.ok&&own&&output);eq(own.target,r.sourceTarget);eq(own.cue,r.sourceCue);eq(own.motor,r.firstMotor);eq(own.at,r.acquiredAt);eq(output.id,r.outputTarget);eq(cue(output),r.outputCue);
 const e=d.rows.find(x=>x.actorId===r.actor&&x.row.kind==='completion'&&x.row.token.session===r.session&&x.row.token.epoch===r.epoch&&x.row.eventId===r.secondEvent);ok(e);const rr=d.rows.filter(x=>x.actorId===r.actor&&same(x.row.token,e.row.token)),dis=rr.find(x=>x.row.kind==='dispatch-return'),req=rr.find(x=>x.row.kind==='request');ok(req&&dis?.row.admitted&&!dis.row.threw&&e.row.result?.ok&&e.row.request.type==='sample'&&e.row.result.code==='SWALLOWED'&&e.row.result.durationSeconds>0);eq(e.row.request.targetId,r.outputTarget);eq(e.row.result.ingestionId,r.ingestionId);eq(dis.row.normalizedRequest,e.row.request);eq(e.row.end.at,r.sampledAt);
 const transfer=d.digestiveTransfers.filter(x=>x.t===e.t&&x.event.actorId===r.actor&&x.event.target===r.outputTarget&&x.event.ingestion?.ingestionId===r.ingestionId&&x.event.ingestion.ok&&x.event.portion.massGrams>0),f=d.authenticBodyFeedback.filter(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.authentic&&x.feedback.id===r.feedbackId&&x.feedback.ingestionId===r.ingestionId&&x.feedback.actionId===r.secondEvent&&x.feedback.at===r.recognizedAt);eq(transfer.length,1);eq(f.length,1);for(const k of ['effect','hunger','energy','thirst','pain'])eq(f[0].feedback[k],r[k]);return r;
}

const arms=[];for(const d of [active,withheld]){
 const target=result.inspectedDifferentItem,actor=result.actor,t=result.at;
 const inspections=d.contacts.filter(c=>c.actorId===actor&&c.request.targetId===target&&c.request.type==='inspect_object'&&c.start.elapsed>=t&&c.completion.result.ok&&c.completion.result.durationSeconds>0).map(c=>({at:c.start.elapsed,endedAt:c.end.elapsed,paid:c.completion.result.durationSeconds}));
 const chains=d.chainReceipts.map(x=>x.record).filter(r=>r.actor===actor&&r.sourceTarget===target&&r.acquiredAt>t).map(r=>verifyBody(d,r));
 arms.push({arm:d.peerAppearanceArm,inspections,verifiedChains:chains.length,firstSustained:chains.find(r=>r.effect==='sustained')??null});
}
const output={checks,seed:result.seed,actor:result.actor,target:result.inspectedDifferentItem,authority:false,arms};fs.writeFileSync(process.argv[2],JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify({checks,arms:arms.map(x=>({arm:x.arm,inspectedAt:x.inspections[0]?.at,acquiredAt:x.firstSustained?.acquiredAt,sampledAt:x.firstSustained?.sampledAt,reliefAt:x.firstSustained?.recognizedAt,chains:x.verifiedChains}))}));
