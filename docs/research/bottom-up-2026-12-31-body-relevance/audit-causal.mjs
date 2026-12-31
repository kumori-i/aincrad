import fs from 'node:fs';
import a from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {classifyTypedOutcome} from './typed-outcome.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const base=read('extended-shadow-0.json'),withheld=read('extended-body-withheld-0.json'),active=read('extended-body-active-0.json'),continuation=read('extended-continuation-only-0.json'),frozen=read('relevance-results.json');
const fields=['site','seconds','contacts','rows','final','accepted','menus','decisions','moves','proofDiagnostics','frames','menuBodies','hypotheses','stateHypotheses','forecasts','bodySamples','chainReceipts','chainQueries','chainEnded','chainStats','learnerStats'];
let checks=0;
// New worlds have a fresh random UUID; remove only this explicitly scoped
// metadata field, after checking both are well-formed world identifiers.
function normalizeFinal(list){return list.map(n=>{const x=structuredClone(n);a.match(x.discovery.changeMemory.worldId,/^[0-9a-f-]{36}$/);x.discovery.changeMemory.worldId='fresh-world-uuid';return x;});}
for(const k of fields){a.deepEqual(k==='final'?normalizeFinal(withheld[k]):withheld[k],k==='final'?normalizeFinal(base[k]):base[k],k);checks++}
a.equal(withheld.proposals.length,0);
const arrays=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries'];
function prefix(j,p){
 for(const k of arrays){a.deepEqual(j[k].filter(x=>x.t<p.t),base[k].filter(x=>x.t<p.t),k);checks++}
 a.deepEqual(j.contacts.filter(c=>c.endTick<p.t),base.contacts.filter(c=>c.endTick<p.t));checks++;
 a.deepEqual(j.hypotheses.filter(x=>x.q.t<p.t),base.hypotheses.filter(x=>x.q.t<p.t));checks++;
 const before=base.menus.find(m=>m.t===p.t&&m.view.actor===p.actor),after=j.menus.find(m=>m.t===p.t&&m.view.actor===p.actor);
 a(before&&after);for(const k of ['view','records','tried','at']){a.deepEqual(before[k],after[k]);checks++}
 a.deepEqual(before.trace.choices,after.trace.choices);a.equal(before.trace.selected,0);a.equal(after.trace.selected,p.proposal.index);a.equal(after.need,'understanding');a(after.actualMatch);a.deepEqual(after.actual,p.proposal.choice.action);checks+=6;
}
const expect=frozen.sites[0].eligible;
a.equal(active.proposals[0]?.t,expect[0].t);a.equal(continuation.proposals[0]?.t,expect[1].t);
for(const [j,p] of [[active,expect[0]],[continuation,expect[1]]]){
 a.equal(j.proposals[0].actor,p.actor);a.equal(j.proposals[0].proposal.kind,p.kind);
 a.deepEqual(j.proposals[0].proposal.assessment,p.proposal.assessment);a.equal(j.proposals[0].proposal.index,p.proposal.index);
 prefix(j,j.proposals[0]);checks+=4;
}
const first=expect[0],second=expect[1],actor=first.actor,target=first.base.action.targetId;
function summary(j){
 const relevant=j.contacts.filter(c=>c.actorId===actor&&c.request.targetId===target&&c.t>=first.t).map(c=>{
  const p=classifyTypedOutcome(actor,c);return {t:c.t,endTick:c.endTick,motor:c.request.type,code:c.completion.result.code,effect:p.ok?p.effect:'unknown:'+p.reason,event:c.completion.eventId};
 });
 const captures=j.rows.filter(x=>x.actorId===actor&&x.row.kind==='completion'&&x.t>=first.t&&x.row.request.targetId===target);
 const completed=captures.map(x=>({t:x.t,action:x.row.request.type,result:x.row.result.code,event:x.row.eventId,ingestion:x.row.result.ingestionId??null,paid:x.row.result.durationSeconds}));
 const samples=captures.filter(x=>x.row.request.type==='sample'&&x.row.result.code==='SWALLOWED').map(x=>{
  const rs=j.rows.filter(r=>r.actorId===actor&&JSON.stringify(r.row.token)===JSON.stringify(x.row.token)),begin=rs.find(r=>r.row.kind==='request'),dispatch=rs.find(r=>r.row.kind==='dispatch-return');
  a.equal(rs.filter(r=>r.row.kind==='request').length,1);a.equal(rs.filter(r=>r.row.kind==='dispatch-return').length,1);
  a(begin&&dispatch&&dispatch.row.admitted===true&&!dispatch.row.threw&&x.row.result.durationSeconds>0&&x.row.end.at>begin.row.start.at&&begin.row.recordSequence<dispatch.row.recordSequence&&dispatch.row.recordSequence<x.row.recordSequence);checks+=3;
  a.equal(x.row.link,'exact-active-or-synchronous-request');a.equal(x.row.result.ok,true);a.deepEqual(dispatch.row.normalizedRequest,x.row.request);a.equal(begin.row.start.scene,x.row.end.scene);checks+=4;
  return {t:x.t,at:x.row.end.at,event:x.row.eventId,ingestionId:x.row.result.ingestionId,paid:x.row.result.durationSeconds};
 });
 const feedback=j.chainReceipts.filter(x=>x.record.actor===actor&&x.record.sourceTarget===target&&x.record.acquiredAt>=first.at&&samples.some(s=>s.event===x.record.secondEvent&&s.ingestionId===x.record.ingestionId)).map(x=>({t:x.t,...x.record}));
 // A matched own paid sample and canonical own body recognition can prove
 // a bodily effect even when an intervening strike prevents full acquisition
 // continuity certification. Keep these endpoints distinct from live chains.
 const individual=j.final.find(n=>n.id===actor);
 const endpointFeedback=individual.discovery.effects.filter(e=>e.objectId===target&&samples.some(s=>s.event===e.actionId&&s.ingestionId===e.ingestionId&&s.at<e.at)).map(e=>{
  const event=individual.experience.find(x=>x.id===e.proofEventId),{proofEventId,...f}=e;
  a(event&&event.type==='condition'&&event.details.code==='DISCOVERY_EFFECT'&&event.at===e.at);
  a.deepEqual(event.details.feedback,f);a.equal(e.source,'experienced');checks+=3;return e;
 });
 const endpointEnergy=endpointFeedback.find(e=>e.energy==='easing'&&e.effect!=='discomfort'&&e.pain==='none')??null;
 const firstCustody=relevant.find(x=>x.effect==='custody-acquired')??null;
 const firstSample=samples[0]??null;
 const relevantRelief=feedback.filter(r=>r.energy==='easing'&&r.pain==='none'&&r.effect!=='discomfort');
 const laterNeed=j.bodySamples.filter(x=>x.actor===actor&&x.t>=first.t).map(x=>({t:x.t,body:x.body,availableEnergyKcal:x.physiology.availableEnergyKcal}));
 return {proposals:j.proposals.filter(p=>p.proposal.kind).map(p=>({t:p.t,actor:p.actor,kind:p.proposal.kind,action:p.proposal.choice.action,base:p.base.action,assessment:p.proposal.assessment})),relevant,completed,firstCustody,firstSample,samples,feedback,relevantRelief,endpointFeedback,endpointEnergy,laterNeed};
}
const results={checks:0,withheldExact:true,firstAcquisition: first.t,firstContinuation:second.t,shadow:summary(base),withheld:summary(withheld),active:summary(active),continuationOnly:summary(continuation)};
a.deepEqual(results.shadow.relevant,results.withheld.relevant);a.deepEqual(results.shadow.samples,results.withheld.samples);a.deepEqual(results.shadow.feedback,results.withheld.feedback);checks+=3;
a.deepEqual(results.shadow.endpointFeedback,results.withheld.endpointFeedback);checks++;
 results.deltas={custodySecondsEarlier:(results.shadow.firstCustody.endTick-results.active.firstCustody.endTick)/60,activeSampleSecondsLater:(results.active.firstSample.t-results.shadow.firstSample.t)/60,continuationSampleSecondsEarlier:(results.shadow.firstSample.t-results.continuationOnly.firstSample.t)/60,continuationRecognitionSecondsEarlier:results.shadow.endpointEnergy.at-results.continuationOnly.endpointEnergy.at};
 results.checks=checks;
results.hashes=Object.fromEntries([['shadow',base],['withheld',withheld],['active',active],['continuationOnly',continuation]].map(([k,j])=>[k,hash({decisions:j.decisions,contacts:j.contacts,chainReceipts:j.chainReceipts,menus:j.menus})]));
fs.writeFileSync('causal-results.json',JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify({checks,deltas:results.deltas,withheldExact:true,shadow:{custody:results.shadow.firstCustody,sample:results.shadow.firstSample,feedback:results.shadow.relevantRelief},active:{custody:results.active.firstCustody,sample:results.active.firstSample,feedback:results.active.relevantRelief,proposals:results.active.proposals},continuation:{custody:results.continuationOnly.firstCustody,sample:results.continuationOnly.firstSample,feedback:results.continuationOnly.relevantRelief,proposals:results.continuationOnly.proposals}},null,2));
