// Combine existing shared private readiness and body-chain learners on
// ordinary novel reached opportunities. All predictions precede the query
// menu being added. No use of a physical occupancy limit or hidden food type.
import fs from 'node:fs';import zlib from 'node:zlib';import a from 'node:assert/strict';
import {createOwnReadinessMemory} from '../../../dna/experimental/own-readiness.mjs';
import {createBodyChainMemory} from '../../../dna/experimental/body-chain-memory.mjs';
import {appraiseOpportunityFeasibility} from '../../../dna/experimental/opportunity-feasibility-appraisal.mjs';
import {ownMenuBatch} from '../bottom-up-2027-01-01-integrated-native-genome/readiness-prerequisites/native-readiness-port.mjs';
const [out,screenPath,host,...files]=process.argv.slice(2),{bodyAllows}=await import(new URL('file://'+host+'/peer-cue.mjs')),screens=JSON.parse(fs.readFileSync(screenPath)),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),cue=o=>JSON.stringify(['shape','color','texture'].map(k=>o.appearance?.[k])),detail=o=>o?.appearance?.details??null,dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),records=[];
for(const file of files){
 const d=JSON.parse(zlib.gunzipSync(fs.readFileSync(file))),sc=screens.find(x=>x.seed===d.site.ecologySeed);a.ok(sc);const scopes=new Map(),queries=[],counts={},accepted=[];
 function verifyBody(r){
  // Independently match actual own acquisition, paid sample and authentic
  // physical feedback (defined by native procedure witness, not task labels).
  const c=d.contacts.find(c=>c.actorId===r.actor&&c.completion.token.session===r.session&&c.completion.token.epoch===r.epoch&&c.completion.eventId===r.firstEvent&&c.request.targetId===r.sourceTarget&&c.end.elapsed===r.acquiredAt&&c.start.scene===r.scene);
  const sample=d.metabolicReceipts.find(x=>x.actor===r.actor&&x.event===r.secondEvent&&x.receipt.token.session===r.session&&x.receipt.token.epoch===r.epoch&&x.request.targetId===r.outputTarget&&x.receipt.end.at===r.sampledAt&&x.receipt.result.ingestionId===r.ingestionId&&x.receipt.result.ok&&x.receipt.result.durationSeconds>0);
  const f=d.authenticBodyFeedback.find(x=>x.actor===r.actor&&x.epoch===r.epoch&&x.authentic&&x.feedback.id===r.feedbackId&&x.feedback.ingestionId===r.ingestionId&&x.feedback.actionId===r.secondEvent);
  if(!c||!sample||!f||!c.completion.result.ok||!(c.completion.result.durationSeconds>0)||!c.end.inventory.includes(r.outputTarget)||!['effect','hunger','thirst','energy','pain'].every(k=>f.feedback[k]===r[k]))return null;
  const src=c.start.objects.find(x=>x.id===r.sourceTarget),output=c.end.objects.find(x=>x.id===r.outputTarget);if(!src||!output||cue(src)!==r.sourceCue||cue(output)!==r.outputCue)return null;
  return {...r,sourceDetail:detail(src),outputDetail:detail(output)};
 }
 const verified=d.chainReceipts.map(x=>({t:x.t,r:verifyBody(x.record)})).filter(x=>x.r);
 for(const menu of d.menus){
  const actor=menu.view.actor,epoch=menu.view.epoch,scene=menu.view.scene,request=d.rows.find(x=>x.actorId===actor&&x.t===menu.t&&x.row.kind==='request'&&x.row.token.epoch===epoch);if(!request)continue;
  const session=request.row.token.session,s={actor,session,epoch,scene},k=JSON.stringify(s);
  if(!scopes.has(k))scopes.set(k,{readiness:createOwnReadinessMemory(s,(_,m)=>ownMenuBatch(s,m,80))});const readiness=scopes.get(k).readiness,batch=ownMenuBatch(s,menu,80);if(!batch)continue;
  const body=d.menuBodies.find(b=>b.actor===actor&&b.t===menu.t);a.ok(body);
  for(const goal of sc.findings.filter(f=>f.actor===actor&&f.arrivalTick<menu.t&&menu.t<=(f.firstOwnTargetChoice?.t??f.arrivalTick+10800)&&f.paidCare.some(c=>c.t<menu.t))){
   const obj=menu.view.objects.find(x=>x.id===goal.target&&x.scene===scene&&cue(x)===goal.cue&&detail(x)===goal.detail&&dist(x.position,menu.view.position)<=80&&!menu.view.inventory.includes(x.id));if(!obj)continue;
   const prior=verified.filter(x=>x.t<menu.t&&x.r.actor===actor&&x.r.epoch===epoch&&x.r.session===session&&x.r.scene===scene&&x.r.sourceCue===goal.cue&&x.r.sourceDetail===goal.detail);
   // Retain only same observed detail, same private scope; cannot import peer.
   const mem=createBodyChainMemory(actor,session,epoch,(_,z)=>z);
   for(const x of prior)if(mem.receive(x.r))accepted.push(x.r.recognitionEvent);
   const motors=new Set([...batch.rows.filter(z=>z.target===goal.target&&['grasp','pull'].includes(z.motor)).map(z=>z.motor),...prior.map(x=>x.r.firstMotor)]);
   for(const motor of motors){
    const row=batch.rows.find(r=>r.target===goal.target&&r.motor===motor);if(!row)continue;
    const offered=menu.trace.choices.some(c=>c.action?.type===motor&&c.action.targetId===goal.target);a.equal(offered,row.available);
    const q={...s,t:menu.t,at:menu.at,target:goal.target,cue:goal.cue,motor,context:batch.context,body:body.body,present:true,reachable:true,offered,bodySafe:bodyAllows(body.body,body.lifecycle),protectedRank:menu.trace.selected===menu.trace.sequence||menu.trace.selected===menu.trace.freeHand};
    const z=appraiseOpportunityFeasibility(s,q,readiness,mem);a.equal(z.authority,false);
    const r={actor,target:q.target,t:q.t,at:q.at,body:q.body,context:q.context,motor,offered,priorBodyCount:prior.length,reason:z.reason,availability:z.availability,readiness:z.readiness,learnedBenefitAxes:z.potentialReliefAxes,currentNeeds:z.purpose?.needs,currentSupport:z.purpose?.support,adverse:z.purpose?.adverse,disagreement:z.disagreement};queries.push(r);counts[r.reason]=(counts[r.reason]??0)+1;
   }
   mem.close();
  }
  a.equal(readiness.receive(menu),batch.rows.length);
 }
 const predictions=queries.filter(q=>q.readiness?.tentative!==null&&q.readiness?.tentative!==undefined),correct=predictions.filter(q=>q.readiness.tentative===Number(q.offered)).length;
 const r={seed:sc.seed,rawSha256:d.rawSha256,actualVerifiedBodyChains:verified.length,totalNativeBodyChains:d.chainReceipts.length,queries,counts,predictions:predictions.length,correct,wrong:predictions.length-correct,unknown:queries.length-predictions.length};records.push(r);console.log(JSON.stringify({...r,queries:undefined}));
}
fs.writeFileSync(out,JSON.stringify(records,null,2)+'\n');
