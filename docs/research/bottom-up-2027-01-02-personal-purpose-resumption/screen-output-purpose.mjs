// Exploratory comparison at the same actual sample decision: transfer a
// known bodily effect from the source+operation path versus from the held
// output sensory cue itself. No action promotion. Distinct identities,
// prior authentic outcomes, current need, and adverse veto in each model.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {groupEpisodes} from './body-episode-groups.mjs';
import {relevantNeeds} from '../../../dna/experimental/body-relevance.mjs';
const [out,...pairs]=process.argv.slice(2),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),results=[];
a.equal(pairs.length%2,0);
for(let i=0;i<pairs.length;i+=2){
 const d=read(pairs[i]),audit=JSON.parse(fs.readFileSync(pairs[i+1]));a.equal(d.rawSha256,audit.rawSha256);a.equal(d.chainReceipts.length,audit.verifiedBodyChains);
 const records=d.chainReceipts.map(x=>{
  const r=x.record,c=d.contacts.find(y=>y.actorId===r.actor&&y.completion.eventId===r.firstEvent&&y.completion.token.session===r.session&&y.completion.token.epoch===r.epoch);
  const src=c?.start.objects.find(o=>o.id===r.sourceTarget),output=c?.end.objects.find(o=>o.id===r.outputTarget);a.ok(src&&output&&c.end.inventory.includes(r.outputTarget));
  const sample=d.metabolicReceipts.find(y=>y.actor===r.actor&&y.event===r.secondEvent&&y.receipt.token.session===r.session&&y.receipt.token.epoch===r.epoch);a.ok(sample);
  const request=d.rows.find(y=>y.actorId===r.actor&&y.row.kind==='request'&&same(y.row.token,sample.receipt.token));a.ok(request);
  const feedback=d.authenticBodyFeedback.find(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.authentic&&y.feedback.id===r.feedbackId&&y.feedback.ingestionId===r.ingestionId);a.ok(feedback);
  return {t:x.t,feedbackTick:feedback.t,sourceDetail:src.appearance.details??null,outputDetail:output.appearance.details??null,record:r,decisionTick:request.t,decision:d.goalSnapshots.find(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.scene===r.scene&&y.t===request.t&&y.phase==='decision'&&same(y.action,sample.request))};
 });
 const counters=Object.fromEntries(['source-coarse','source-detail','output-coarse','output-detail'].map(k=>[k,{novelHeldOutputs:0,needAxes:0,predictions:0,correct:0,notObservedOrAdverse:0,abstain:0,adverseAbstentions:0,missingCue:0,insufficientDistinct:0}]));
 const ledger=[];
 for(const x of groupEpisodes(records)){
  const r=x.record,dec=x.decision;if(!dec)continue;
  const prior=records.filter(y=>y.t<x.decisionTick&&y.feedbackTick<x.decisionTick&&y.record.recognizedAt<dec.at&&['actor','session','epoch','scene'].every(k=>y.record[k]===r[k]));
  if(prior.some(y=>y.record.outputTarget===r.outputTarget)||d.metabolicReceipts.some(y=>y.actor===r.actor&&y.receipt.token.session===r.session&&y.receipt.token.epoch===r.epoch&&y.request.targetId===r.outputTarget&&y.receipt.end.at<dec.at&&y.receipt.result.ok))continue;const needs=relevantNeeds(dec.body),row={actor:r.actor,t:x.decisionTick,at:dec.at,source:r.sourceTarget,output:r.outputTarget,needs,feedback:x.actual,tests:{}};
  for(const [key,c] of Object.entries(counters)){
   c.novelHeldOutputs++;c.needAxes+=needs.length;const exact=key.endsWith('detail'),bySource=key.startsWith('source');
   const ys=prior.filter(y=>y.record.secondMotor===r.secondMotor&&(bySource?y.record.sourceCue===r.sourceCue&&y.record.firstMotor===r.firstMotor&&y.record.outputCue===r.outputCue&&y.record.sourceTarget!==r.sourceTarget&&(!exact||y.sourceDetail===x.sourceDetail):y.record.outputCue===r.outputCue&&(!exact||y.outputDetail===x.outputDetail)));
   const harm=ys.some(y=>y.record.pain!=='none'||y.record.effect==='discomfort'),id=y=>bySource?y.record.sourceTarget:y.record.outputTarget;
   row.tests[key]=needs.map(need=>{const supports=[...new Map(ys.filter(y=>['sustained','water relief'].includes(y.record.effect)&&y.record.pain==='none'&&y.record[need]==='easing').map(y=>[id(y),y.record])).values()];let result;
    if(harm){c.abstain++;c.adverseAbstentions++;result='own-adverse';}
    else if(!ys.length){c.abstain++;c.missingCue++;result='no-earlier-cue';}
    else if(supports.length<2){c.abstain++;c.insufficientDistinct++;result='insufficient-distinct-prior';}
    else{c.predictions++;const good=x.actual.positive[need]&&!x.actual.adverse;result=good?'correct':'not-observed-or-adverse';c[good?'correct':'notObservedOrAdverse']++;}
    return {need,result,supports:supports.map(y=>({source:y.sourceTarget,output:y.outputTarget,recognitionEvent:y.recognitionEvent,recognizedAt:y.recognizedAt}))};
   });
  }
  if(needs.length)ledger.push(row);
 }
 for(const c of Object.values(counters))a.equal(c.needAxes,c.predictions+c.abstain);
 results.push({seed:d.site.ecologySeed,rawSha256:d.rawSha256,counts:counters,ledger});console.log(JSON.stringify({seed:d.site.ecologySeed,counts:counters},null,2));
}
fs.writeFileSync(out,JSON.stringify(results,null,2)+'\n');
