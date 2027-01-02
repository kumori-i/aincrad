// Compact proof of actual individual acquisition, paid sample and later
// own bodily effect, preserving native exact token/session, event and cue.
// The chronological record is distinct from causal evidence for choosing
// a later action, which requires a matched withholding intervention.
import fs from 'node:fs';import a from 'node:assert/strict';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
let checks=0;const eq=(x,y,k)=>{a.deepEqual(x,y,k);checks++},ok=(x,k)=>{a.ok(x,k);checks++},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),out=[];
for(const f of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(f)),actors=[];eq(d.proofDiagnostics.length,0);
 for(const actor of d.final.map(n=>n.id)){
  const chains=d.chainReceipts.filter(x=>x.record.actor===actor).map(x=>x.record),records=[];
  for(const r of chains){
   const acs=d.contacts.filter(c=>c.actorId===actor&&c.completion.eventId===r.firstEvent&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch);eq(acs.length,1);const p=classifyTypedOutcome(actor,acs[0]);ok(p.ok&&['custody-acquired','material-detached'].includes(p.effect));eq(p.clock.endedAt,r.acquiredAt);eq(p.request.type,r.firstMotor);eq(p.request.targetId,r.sourceTarget);eq(cue(p.evidence.sourceBefore),r.sourceCue);const material=p.effect==='material-detached'?p.evidence.successor:p.evidence.sourceAfter;eq(material.id,r.outputTarget);eq(cue(material),r.outputCue);
   const ss=d.metabolicReceipts.filter(x=>x.actor===actor&&x.event===r.secondEvent&&x.receipt.token.session===r.session&&x.receipt.token.epoch===r.epoch);eq(ss.length,1);const s=ss[0];eq(s.request,{type:'sample',targetId:r.outputTarget});eq(s.receipt.result.code,'SWALLOWED');ok(s.receipt.result.ok&&s.receipt.result.durationSeconds>0);eq(s.receipt.result.ingestionId,r.ingestionId);eq(s.receipt.end.at,r.sampledAt);ok(r.acquiredAt<r.sampledAt&&r.sampledAt<r.recognizedAt);
   const feedback=d.authenticBodyFeedback.filter(x=>x.actor===actor&&x.epoch===r.epoch&&x.feedback.id===r.feedbackId&&x.feedback.actionId===r.secondEvent&&x.feedback.ingestionId===r.ingestionId);eq(feedback.length,1);const q=feedback[0];eq(q.authentic,true);eq(q.feedback.objectId,r.outputTarget);eq(q.feedback.at,r.recognizedAt);for(const k of ['effect','hunger','energy','thirst','pain'])eq(q.feedback[k],r[k]);
   const rows=d.rows.filter(x=>x.actorId===actor&&same(x.row.token,s.receipt.token));const req=rows.find(x=>x.row.kind==='request'),dispatch=rows.find(x=>x.row.kind==='dispatch-return');ok(req&&dispatch&&dispatch.row.admitted===true&&!dispatch.row.threw);eq(dispatch.row.normalizedRequest,s.request);const decision=d.decisions.find(x=>x.actor===actor&&x.epoch===r.epoch&&x.t===req.t&&same(x.action,s.request));ok(decision);records.push({...r,decisionTick:decision.t,decisionAt:decision.at,decisionNeed:decision.need,paidSample:s.receipt.result.durationSeconds,paidAcquisition:p.clock.paidSeconds,receiptToken:s.receipt.token});
  }
  const byCue=new Map();for(const r of records){const rs=byCue.get(r.outputCue)??[];rs.push(r);byCue.set(r.outputCue,rs);}
  const summaries=[...byCue].map(([cue,rs])=>{const relief=rs.filter(r=>r.effect==='sustained'&&r.pain==='none'),reuses=relief.filter(r=>r.decisionNeed==='food'&&relief.some(q=>q.recognizedAt<r.decisionAt&&q.outputTarget!==r.outputTarget));return {cue,records:rs.length,firstRelief:relief[0]??null,distinctReliefOutputs:new Set(relief.map(r=>r.outputTarget)).size,distinctSourceObjects:new Set(relief.map(r=>r.sourceTarget)).size,foodPurposeAfterEarlierDistinctRelief:reuses.length,firstReuse:reuses[0]??null};});actors.push({actor,records,summaries});
 }
 out.push({seed:d.site.ecologySeed,arm:d.phenotypeArm,actors});
}
const result={checks,authority:false,analysisOnly:true,out};fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,out:out.map(x=>({seed:x.seed,arm:x.arm,actors:x.actors.map(y=>({actor:y.actor,chains:y.records.length,summaries:y.summaries.map(r=>({cue:r.cue,relief:r.distinctReliefOutputs,reuses:r.foodPurposeAfterEarlierDistinctRelief}))}))}))}));
