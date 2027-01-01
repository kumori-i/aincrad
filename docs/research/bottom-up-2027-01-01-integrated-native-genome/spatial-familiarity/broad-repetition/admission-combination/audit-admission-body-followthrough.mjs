// Read-only linkage of active admission-memory choices to independently
// attested firsthand physical acquisition, swallowed output and sustained
// bodily feedback. Do not imply matched causality for later divergent
// decisions or hidden food knowledge.
import fs from 'node:fs';import a from 'node:assert/strict';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const [d,proof,control]=process.argv.slice(3,6).map(f=>JSON.parse(fs.readFileSync(f)));let checks=0;const eq=(x,y,m)=>{a.deepEqual(x,y,m);checks++},ok=(x,m)=>{a.ok(x,m);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
eq(d.site,control.site);eq(d.site.ecologySeed,proof.seed);eq(d.plannedSeconds,720);eq(control.plannedSeconds,1800);eq(d.proofDiagnostics.length,0);
function verify(life,r){
 const c=life.contacts.find(c=>c.actorId===r.actor&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.firstEvent);
 const p=c?classifyTypedOutcome(r.actor,c):null,o=c?attest(r.actor,c):null,output=p?.effect==='custody-acquired'?p?.evidence.sourceAfter:p?.effect==='material-detached'?p?.evidence.successor:null;
 ok(p?.ok&&o&&output);eq(o.target,r.sourceTarget);eq(o.cue,r.sourceCue);eq(o.motor,r.firstMotor);eq(o.at,r.acquiredAt);eq(output.id,r.outputTarget);eq(cue(output),r.outputCue);
 const e=life.rows.find(x=>x.actorId===r.actor&&x.row.kind==='completion'&&x.row.token.session===r.session&&x.row.token.epoch===r.epoch&&x.row.eventId===r.secondEvent);ok(e);const rr=life.rows.filter(x=>x.actorId===r.actor&&same(x.row.token,e.row.token)),dis=rr.find(x=>x.row.kind==='dispatch-return'),req=rr.find(x=>x.row.kind==='request');
 ok(req&&dis?.row.admitted&&!dis.row.threw&&e.row.result?.ok&&e.row.request.type==='sample'&&e.row.result.code==='SWALLOWED'&&e.row.result.durationSeconds>0);eq(e.row.request.targetId,r.outputTarget);eq(e.row.result.ingestionId,r.ingestionId);eq(dis.row.normalizedRequest,e.row.request);eq(e.row.end.at,r.sampledAt);
 const transfer=life.digestiveTransfers.filter(x=>x.t===e.t&&x.event.actorId===r.actor&&x.event.target===r.outputTarget&&x.event.ingestion?.ingestionId===r.ingestionId&&x.event.ingestion.ok&&x.event.portion.massGrams>0);
 const f=life.authenticBodyFeedback.filter(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.authentic&&x.feedback.id===r.feedbackId&&x.feedback.ingestionId===r.ingestionId&&x.feedback.actionId===r.secondEvent&&x.feedback.at===r.recognizedAt);
 eq(transfer.length,1);eq(f.length,1);for(const k of ['effect','hunger','energy','thirst','pain'])eq(f[0].feedback[k],r[k]);ok(r.recognizedAt>r.sampledAt);
 return r;
}
const acquisitions=[];
for(const q of proof.descriptiveAfterDivergence.active.choices){
 if(!['custody-acquired','material-detached'].includes(q.ownResult))continue;
 const req=d.rows.find(x=>x.actorId===q.actor&&x.t===q.t&&x.row.kind==='request');ok(req);
 const end=d.rows.find(x=>x.actorId===q.actor&&x.row.kind==='completion'&&same(x.row.token,req.row.token));ok(end);
 const own=d.chainReceipts.map(x=>x.record).filter(r=>r.actor===q.actor&&r.session===end.row.token.session&&r.epoch===end.row.token.epoch&&r.firstEvent===end.row.eventId&&r.sourceTarget===q.actual.targetId&&r.effect==='sustained'&&r.recognizedAt<720).map(r=>verify(d,r));
 const first=own.sort((x,y)=>x.recognizedAt-y.recognizedAt)[0]??null;
 const laterControl=control.chainReceipts.map(x=>x.record).filter(r=>r.actor===q.actor&&r.sourceTarget===q.actual.targetId&&r.effect==='sustained'&&r.recognizedAt<720).sort((x,y)=>x.recognizedAt-y.recognizedAt)[0]??null;
 if(laterControl)verify(control,laterControl);
 acquisitions.push({actor:q.actor,at:q.at,action:q.actual,eventId:end.row.eventId,outcome:q.ownResult,sustainedChains:own.length,first,descriptiveControlFirst:laterControl});
}
const result={checks,seed:proof.seed,authority:false,acquisitions,withSustainedBodyFeedback:acquisitions.filter(x=>x.first).length};
fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,seed:result.seed,acquisitions:acquisitions.map(q=>({actor:q.actor,target:q.action.targetId,sustainedChains:q.sustainedChains,reliefAt:q.first?.recognizedAt,controlAt:q.descriptiveControlFirst?.recognizedAt})),withSustainedBodyFeedback:result.withSustainedBodyFeedback}));
