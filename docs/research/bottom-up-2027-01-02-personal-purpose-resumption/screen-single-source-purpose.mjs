// Exploratory, separately specified calibration of sparse firsthand evidence.
// Does NOT relax the frozen personal-intention activation gate. Evaluates
// previously untested bodily sources that actually yielded witnessed chains.
// Uses only earlier own records and learned sensory/operation paths.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {tentativeBodyTransfer} from '../../../dna/experimental/tentative-body-transfer.mjs';
import {groupEpisodes} from './body-episode-groups.mjs';
import {relevantNeeds} from '../../../dna/experimental/body-relevance.mjs';
const [out,...pairs]=process.argv.slice(2),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),read=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p))),results=[];
a.equal(pairs.length%2,0);
for(let i=0;i<pairs.length;i+=2){
 const d=read(pairs[i]),verified=JSON.parse(fs.readFileSync(pairs[i+1]));a.equal(d.rawSha256,verified.rawSha256);a.equal(d.chainReceipts.length,verified.verifiedBodyChains);
 const records=d.chainReceipts.map(x=>{
  const r=x.record,c=d.contacts.find(y=>y.actorId===r.actor&&y.completion.eventId===r.firstEvent&&y.completion.token.session===r.session&&y.completion.token.epoch===r.epoch&&y.request.targetId===r.sourceTarget);
  a.ok(c);const source=c.start.objects.find(o=>o.id===r.sourceTarget);a.ok(source);
  const request=d.rows.find(y=>y.actorId===r.actor&&y.row.kind==='request'&&same(y.row.token,c.completion.token));a.ok(request);
  const feedback=d.authenticBodyFeedback.find(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.authentic&&y.feedback.id===r.feedbackId&&y.feedback.ingestionId===r.ingestionId);a.ok(feedback);
  return {t:x.t,feedbackTick:feedback.t,record:r,detail:source.appearance.details??null,decisionTick:request.t,decision:d.goalSnapshots.find(y=>y.actor===r.actor&&y.epoch===r.epoch&&y.scene===r.scene&&y.t===request.t&&y.phase==='decision'&&same(y.action,c.request))};
 });
 const counters=Object.fromEntries(['coarse-one-experience','detail-one-experience','coarse-two-ingestions','detail-two-ingestions'].map(k=>[k,{novelChains:0,needAxes:0,conditional:0,correct:0,notObservedOrAdverse:0,unmatchedPath:0,abstain:0,adverseAbstain:0,abstentionReasons:{}}]));
 const ledger=[];
 for(const x of groupEpisodes(records)){
  const r=x.record,dec=x.decision;if(!dec)continue;
  const prior=records.filter(y=>y.t<x.decisionTick&&y.feedbackTick<x.decisionTick&&y.record.recognizedAt<dec.at&&['actor','session','epoch','scene'].every(k=>y.record[k]===r[k]));
  if(prior.some(y=>y.record.sourceTarget===r.sourceTarget))continue;const needs=relevantNeeds(dec.body);
  const row={actor:r.actor,target:r.sourceTarget,t:x.decisionTick,at:dec.at,needAxes:needs,actual:{motor:r.firstMotor,outputCue:r.outputCue,secondMotor:r.secondMotor,effects:x.actual},tests:{}};
  for(const [key,n] of Object.entries(counters)){
   n.novelChains++;n.needAxes+=needs.length;const exact=key.startsWith('detail'),repeat=key.endsWith('ingestions'),earlier=prior.filter(y=>y.record.sourceCue===r.sourceCue&&(!exact||x.detail===y.detail)).map(y=>y.record);
   const adverse=earlier.some(y=>y.effect==='discomfort'||y.pain!=='none');
   const successes=earlier.filter(y=>y.firstMotor===r.firstMotor&&!adverse&&['sustained','water relief'].includes(y.effect)&&y.pain==='none');
   // Exactly one distinct supporting source; no one-source case is treated
   // as high certainty. Multiple known sources belong to previous diagnostic.
   for(const need of needs){
    const xs=successes.filter(y=>y[need]==='easing'),distinct=new Set(xs.map(y=>y.sourceTarget));let paths=[];
    if(!adverse&&distinct.size===1){
     const grouped=new Map();for(const p of xs){const k=JSON.stringify([p.outputCue,p.secondMotor]);if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(p);}
     for(const [k,rs] of grouped){
      const [outputCue,secondMotor]=JSON.parse(k);
      if(repeat){
       const q={actor:r.actor,session:r.session,epoch:r.epoch,scene:r.scene,at:dec.at,sourceTarget:r.sourceTarget,sourceCue:r.sourceCue,secondMotor,needs:[need],acquireMotors:[r.firstMotor]};
       const p=tentativeBodyTransfer(earlier,q);
       if(!p.supportedMotors.includes(r.firstMotor)||new Set(rs.map(y=>y.ingestionId)).size<2)continue;
      }
      paths.push({outputCue,secondMotor,supports:[...new Set(rs.map(y=>y.recognitionEvent))],source:rs[0].sourceTarget});
     }
    }
    let result='abstain',why=null;if(adverse){n.adverseAbstain++;n.abstain++;why='prior-adverse';}else if(!paths.length){n.abstain++;why=!earlier.length?'no-earlier-visible-cue':!earlier.some(y=>y.firstMotor===r.firstMotor)?'no-earlier-motor':!xs.length?'no-earlier-relief-for-current-need':distinct.size!==1?'multiple-distinct-sources':repeat?'not-enough-repeated-same-source':'no-supported-path';}else if(!paths.some(y=>y.outputCue===r.outputCue&&y.secondMotor===r.secondMotor)){n.unmatchedPath++;result='unmatched-path';}else {n.conditional++;const correct=x.actual.positive[need]&&!x.actual.adverse;n[correct?'correct':'notObservedOrAdverse']++;result=correct?'correct':'not-observed-or-adverse';}
    if(why)n.abstentionReasons[why]=(n.abstentionReasons[why]??0)+1;(row.tests[key]??=[]).push({need,result,why,paths});
   }
  }
  if(needs.length)ledger.push(row);
 }
 for(const n of Object.values(counters))a.equal(n.needAxes,n.conditional+n.unmatchedPath+n.abstain);
 results.push({seed:d.site.ecologySeed,rawSha256:d.rawSha256,counts:counters,ledger});console.log(JSON.stringify({seed:d.site.ecologySeed,counts:counters},null,2));
}
fs.writeFileSync(out,JSON.stringify(results,null,2)+'\n');
