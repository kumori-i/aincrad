// Actual ordinary own curiosity sample -> bodily evidence -> subsequent
// food-directed own sample. No experimental selection or supplied material
// meaning. Independently link paid physical receipts and finite transfers.
import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './native-prediction-port.mjs';import {classifyTypedOutcome} from './typed-outcome.mjs';import {cue} from './peer-cue.mjs';
const key=JSON.stringify,hash=x=>createHash('sha256').update(key(x)).digest('hex');let checks=0;const out=[];
for(const file of process.argv.slice(3)){
 const d=JSON.parse(fs.readFileSync(file)),groups=new Map(),records=[],rejections={},note=k=>rejections[k]=(rejections[k]??0)+1;
 for(const r of d.rows){const k=key(r.row.token);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
 for(const x of d.chainReceipts.filter(x=>x.record.effect==='sustained'&&x.record.hunger==='easing'&&x.record.energy==='easing'&&x.record.pain==='none')){
  const r=x.record,contact=d.contacts.find(c=>c.actorId===r.actor&&c.completion?.token?.session===r.session&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.firstEvent);
  const own=contact?attest(r.actor,contact):null,p=contact?classifyTypedOutcome(r.actor,contact):null;
  if(!own||!p?.ok||!['custody-acquired','material-detached'].includes(own.effect)||own.target!==r.sourceTarget||own.cue!==r.sourceCue||own.motor!==r.firstMotor||own.at!==r.acquiredAt){note('missing-certified-acquisition');continue;}
  const output=own.effect==='custody-acquired'?p.evidence.sourceAfter:p.evidence.successor;if(output?.id!==r.outputTarget||cue(output)!==r.outputCue){note('output-identity');continue;}
  const end=d.rows.find(y=>y.actorId===r.actor&&y.row.kind==='completion'&&y.row.token.session===r.session&&y.row.token.epoch===r.epoch&&y.row.eventId===r.secondEvent),rs=end?groups.get(key(end.row.token)):[],req=rs?.find(y=>y.row.kind==='request'),dis=rs?.find(y=>y.row.kind==='dispatch-return');
  if(!end||!req||!dis||rs.length!==3||!dis.row.admitted||dis.row.threw||end.row.request?.type!=='sample'||end.row.request.targetId!==r.outputTarget||end.row.result?.ok!==true||end.row.result.code!=='SWALLOWED'||end.row.result.ingestionId!==r.ingestionId||end.row.end.at!==r.sampledAt||!(end.row.result.durationSeconds>0)||req.row.start.at<r.acquiredAt){note('missing-paid-sample');continue;}
  const dec=d.decisions.find(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.t===req.t&&y.action.type==='sample'&&y.action.targetId===r.outputTarget);
  const feedback=d.authenticBodyFeedback.filter(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.authentic&&y.feedback?.id===r.feedbackId&&y.feedback.ingestionId===r.ingestionId&&y.feedback.actionId===r.secondEvent&&y.feedback.objectId===r.outputTarget&&y.feedback.effect==='sustained'&&y.feedback.hunger==='easing'&&y.feedback.energy==='easing');
  const transfer=d.digestiveTransfers.filter(y=>y.event?.actorId===r.actor&&y.event.target===r.outputTarget&&y.event.ingestion?.ingestionId===r.ingestionId&&y.event.ingestion.ok===true&&y.t===end.t);
  if(!dec||feedback.length!==1||transfer.length!==1||!(transfer[0].event.portion.energyKcal>0)||!(transfer[0].event.portion.massGrams>0)){note('missing-authenticated-transfer-or-feedback');continue;}
  a.equal(end.row.token.actor,r.actor);a.ok(r.recognizedAt>r.sampledAt);checks+=2;records.push({actor:r.actor,session:r.session,epoch:r.epoch,source:r.sourceTarget,sourceCue:r.sourceCue,firstMotor:r.firstMotor,firstEvent:r.firstEvent,acquiredAt:r.acquiredAt,output:r.outputTarget,cue:r.outputCue,decisionAt:dec.at,need:dec.need,sampledAt:r.sampledAt,recognitionAt:r.recognizedAt,recognizedEvent:r.recognitionEvent,secondEvent:r.secondEvent,ingestion:r.ingestionId,portion:transfer[0].event.portion});
 }
 const paths=[];
 // A prior verified receipt must predate the later actual native choice.
 for(const [g,rs] of Object.entries(Object.groupBy(records,r=>key([r.actor,r.session,r.epoch,r.cue])))){
  const [actor,session,epoch,c]=JSON.parse(g),byTarget=Object.groupBy(rs,r=>r.output),targets=[];
  for(const [id,ts] of Object.entries(byTarget)){
   const first=[...ts].sort((a,b)=>a.sampledAt-b.sampledAt)[0];
   if(first.need!=='understanding')continue;
   const later=ts.filter(x=>x.need==='food'&&x.decisionAt>first.recognitionAt).sort((a,b)=>a.decisionAt-b.decisionAt);
   if(later.length)targets.push({first,reuse:later[0],laterFoodCount:later.length});
  }
  if(targets.length)paths.push({actor,session,epoch,cue:c,distinctDiscoveredAndReused:targets.length,targets:targets.sort((a,b)=>a.first.decisionAt-b.first.decisionAt)});
 }
 const summary={seed:d.site.ecologySeed,seconds:d.seconds,verifiedSustainedChains:records.length,rejections,paths:paths.length,distinctDiscoveredAndReused:paths.reduce((n,x)=>n+x.distinctDiscoveredAndReused,0),lateDistinct:paths.reduce((n,x)=>n+x.targets.filter(g=>g.first.decisionAt>1440).length,0)};
 out.push({summary,recordsHash:hash(records),paths});console.log(JSON.stringify(summary));
}
fs.writeFileSync(process.argv[2],JSON.stringify({checks,authority:false,out},null,2)+'\n');
