// Does repeated blocked movement actually abandon or achieve an established
// goal? Follow exact individual learned goal, funded later arrival and
// independent subsequent bodily proof. No new preference or retry limit.
import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const [probe,payment,repeat,life]=process.argv.slice(3,7).map(p=>JSON.parse(fs.readFileSync(p)));
let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
eq(probe.site,life.site);eq(probe.site.ecologySeed,payment.seed);eq(probe.plannedSeconds,360);eq(life.plannedSeconds,1800);eq(probe.proofDiagnostics.length,0);eq(life.proofDiagnostics.length,0);
const before=360*60;eq(probe.goalSnapshots.filter(x=>x.t<before),life.goalSnapshots.filter(x=>x.t<before));eq(probe.rows.filter(x=>x.t<before),life.rows.filter(x=>x.t<before));eq(probe.contacts.filter(x=>x.endTick<before),life.contacts.filter(x=>x.endTick<before));
const outcomes=[];
for(const group of repeat.repeated){
 const paid=payment.paymentRows.filter(x=>x.actor===group.actor&&x.action.type===group.type&&same(x.action.target,group.target)&&x.paidSeconds>0);
 const failures=paid.filter(x=>!x.ok),first=failures[0],last=failures.at(-1);eq(failures.length,group.failedAttempts);
 const goals=failures.map(x=>probe.goalSnapshots.find(g=>g.actor===x.actor&&g.epoch===x.epoch&&g.scene===x.scene&&g.at===x.startedAt&&g.phase==='decision'));ok(goals.every(Boolean));
 const known=goals.every(g=>g.run&&g.technique&&g.run.techniqueId===goals[0].run?.techniqueId&&g.run.startedAt===goals[0].run?.startedAt&&g.technique.sourceId===goals[0].technique?.sourceId);
 const arrived=paid.find(x=>x.ok&&x.code==='ARRIVED'&&x.startedAt>last.endedAt);
 const laterGoal=arrived?probe.goalSnapshots.find(g=>g.actor===arrived.actor&&g.epoch===arrived.epoch&&g.scene===arrived.scene&&g.at===arrived.startedAt&&g.phase==='decision'):null;
 const sameGoal=!!(known&&laterGoal&&laterGoal.run?.techniqueId===goals[0].run.techniqueId&&laterGoal.run.startedAt===goals[0].run.startedAt&&laterGoal.technique.sourceId===goals[0].technique.sourceId);
 const followups=[];
 if(sameGoal){
  const source=goals[0].technique.sourceId;
  for(const r of life.chainReceipts.map(x=>x.record).filter(r=>r.actor===group.actor&&r.epoch===first.epoch&&r.scene===first.scene&&r.sourceTarget===source&&r.acquiredAt>arrived.endedAt&&r.sampledAt<360&&r.recognizedAt>r.sampledAt)){
   const c=life.contacts.find(c=>c.actorId===r.actor&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.firstEvent);
   const p=c?classifyTypedOutcome(r.actor,c):null,o=c?attest(r.actor,c):null,output=p?.effect==='custody-acquired'?p?.evidence.sourceAfter:p?.effect==='material-detached'?p?.evidence.successor:null;
   ok(p?.ok&&o&&output);eq(o.target,source);eq(o.cue,r.sourceCue);eq(o.motor,r.firstMotor);eq(o.at,r.acquiredAt);eq(output.id,r.outputTarget);eq(cue(output),r.outputCue);
   const e=life.rows.find(x=>x.actorId===r.actor&&x.row.kind==='completion'&&x.row.token.session===r.session&&x.row.token.epoch===r.epoch&&x.row.eventId===r.secondEvent);ok(e);const rr=life.rows.filter(x=>x.actorId===r.actor&&same(x.row.token,e.row.token)),dis=rr.find(x=>x.row.kind==='dispatch-return'),req=rr.find(x=>x.row.kind==='request');
   ok(req&&dis?.row.admitted&&!dis.row.threw&&e.row.result?.ok&&e.row.request.type==='sample'&&e.row.result.code==='SWALLOWED'&&e.row.result.durationSeconds>0);eq(e.row.request.targetId,r.outputTarget);eq(e.row.result.ingestionId,r.ingestionId);eq(dis.row.normalizedRequest,e.row.request);eq(e.row.end.at,r.sampledAt);
   const transfer=life.digestiveTransfers.filter(x=>x.t===e.t&&x.event.actorId===r.actor&&x.event.target===r.outputTarget&&x.event.ingestion?.ingestionId===r.ingestionId&&x.event.ingestion.ok&&x.event.portion.massGrams>0);
   const f=life.authenticBodyFeedback.filter(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.authentic&&x.feedback.id===r.feedbackId&&x.feedback.ingestionId===r.ingestionId&&x.feedback.actionId===r.secondEvent&&x.feedback.at===r.recognizedAt);
   eq(transfer.length,1);eq(f.length,1);for(const k of ['effect','hunger','energy','thirst','pain'])eq(f[0].feedback[k],r[k]);followups.push(r);
  }
 }
 outcomes.push({actor:group.actor,target:group.target,failedAttempts:group.failedAttempts,paidFailedSeconds:group.paidSeconds,knownGoal:known?{techniqueId:goals[0].run.techniqueId,sourceId:goals[0].technique.sourceId,previousSuccesses:goals[0].technique.successes,need:goals[0].need}:null,arrived:arrived?{startedAt:arrived.startedAt,endedAt:arrived.endedAt,paid:arrived.paidSeconds,eventId:arrived.eventId}:null,sameGoal,followups});
}
const result={checks,seed:payment.seed,authority:false,outcomes};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(outcomes.map(q=>({actor:q.actor,failed:q.failedAttempts,known:q.knownGoal,arrived:q.arrived,sameGoal:q.sameGoal,followups:q.followups.map(r=>({sampledAt:r.sampledAt,recognizedAt:r.recognizedAt,effect:r.effect,hunger:r.hunger,energy:r.energy}))}))));
