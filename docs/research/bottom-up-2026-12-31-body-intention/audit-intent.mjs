import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {classifyTypedOutcome} from './typed-outcome.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const expected=read('causal-results.json'),prior=read('extended-body-active-0.json'),active=read('extended-intent-active-0.json'),withheld=read('extended-intent-withheld-0.json'),shadow=expected.shadow;
const physicalHash=j=>hash({decisions:j.decisions,contacts:j.contacts,chainReceipts:j.chainReceipts,menus:j.menus});
a.equal(physicalHash(prior),expected.hashes.active);let checks=1;
const arr=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries'];
function normalizeFinal(x){return x.map(n=>{const r=structuredClone(n);a.match(r.discovery.changeMemory.worldId,/^[0-9a-f-]{36}$/);r.discovery.changeMemory.worldId='fresh-world-uuid';return r;});}
for(const k of [...arr,'site','seconds','contacts','moves','proofDiagnostics','hypotheses','proposals','chainEnded','chainStats','learnerStats']){a.deepEqual(withheld[k],prior[k],k);checks++}
a.deepEqual(normalizeFinal(withheld.final),normalizeFinal(prior.final));checks++;
a.equal(withheld.intentionEvents.length,1);a.equal(active.intentionEvents.length,1);a.deepEqual(active.intentionEvents[0],withheld.intentionEvents[0]);checks+=3;
const p=active.proposals.find(p=>p.proposal.kind==='intention');
a(p);a.equal(p.t,51308);a.deepEqual(active.proposals[0],prior.proposals[0]);checks+=3;
const e=active.intentionEvents[0];a(p.t>e.t);a.deepEqual(p.proposal.intent,e.intention);a.equal(p.proposal.choice.action.targetId,e.intention.outputTarget);a.equal(p.proposal.choice.action.type,'sample');checks+=4;
for(const k of arr){a.deepEqual(active[k].filter(x=>x.t<p.t),prior[k].filter(x=>x.t<p.t),k);checks++}
a.deepEqual(active.contacts.filter(c=>c.endTick<p.t),prior.contacts.filter(c=>c.endTick<p.t));a.deepEqual(active.hypotheses.filter(x=>x.q.t<p.t),prior.hypotheses.filter(x=>x.q.t<p.t));checks+=2;
const m=prior.menus.find(m=>m.t===p.t&&m.view.actor===p.actor),am=active.menus.find(m=>m.t===p.t&&m.view.actor===p.actor);
a(m&&am);for(const k of ['view','records','tried','at']){a.deepEqual(m[k],am[k]);checks++}
a.deepEqual(m.trace.choices,am.trace.choices);a.equal(m.trace.selected,0);a.equal(am.trace.selected,p.proposal.index);a(am.actualMatch);a.equal(am.need,'understanding');a.deepEqual(am.actual,p.proposal.choice.action);checks+=6;
const actor=p.actor,target=e.intention.outputTarget,firstTick=prior.proposals[0].t;
function extract(j){
 const n=j.final.find(n=>n.id===actor),contacts=j.contacts.filter(c=>c.actorId===actor&&c.request.targetId===target&&c.t>=firstTick);
 const custody=contacts.flatMap(c=>{const r=classifyTypedOutcome(actor,c);return r.ok&&r.effect==='custody-acquired'?[{t:c.t,endTick:c.endTick,event:r.eventId}]:[]});
 const samples=j.rows.filter(x=>x.actorId===actor&&x.t>=firstTick&&x.row.kind==='completion'&&x.row.request.targetId===target&&x.row.request.type==='sample'&&x.row.result.code==='SWALLOWED').map(x=>{
  const rs=j.rows.filter(r=>r.actorId===actor&&JSON.stringify(r.row.token)===JSON.stringify(x.row.token)),begin=rs.find(r=>r.row.kind==='request'),dispatch=rs.find(r=>r.row.kind==='dispatch-return');
  a.equal(rs.filter(r=>r.row.kind==='request').length,1);a.equal(rs.filter(r=>r.row.kind==='dispatch-return').length,1);
  a(begin&&dispatch&&dispatch.row.admitted===true&&!dispatch.row.threw&&x.row.result.durationSeconds>0&&x.row.end.at>begin.row.start.at&&begin.row.recordSequence<dispatch.row.recordSequence&&dispatch.row.recordSequence<x.row.recordSequence);
  a.equal(x.row.link,'exact-active-or-synchronous-request');a.equal(x.row.result.ok,true);a.deepEqual(dispatch.row.normalizedRequest,x.row.request);a.equal(begin.row.start.scene,x.row.end.scene);checks+=7;
  return {t:x.t,at:x.row.end.at,event:x.row.eventId,ingestionId:x.row.result.ingestionId,paid:x.row.result.durationSeconds};
 });
 const endpoints=n.discovery.effects.filter(r=>r.objectId===target&&samples.some(s=>s.event===r.actionId&&s.ingestionId===r.ingestionId&&s.at<r.at)).map(r=>{
  const ev=n.experience.find(x=>x.id===r.proofEventId),{proofEventId,...f}=r;
  a(ev&&ev.type==='condition'&&ev.details.code==='DISCOVERY_EFFECT'&&ev.at===r.at);a.deepEqual(ev.details.feedback,f);a.equal(r.source,'experienced');checks+=3;return r;
 });
 const feedback=j.chainReceipts.filter(x=>x.record.actor===actor&&x.record.sourceTarget===target&&samples.some(s=>s.event===x.record.secondEvent&&s.ingestionId===x.record.ingestionId)).map(x=>({t:x.t,...x.record}));
 const energy=endpoints.find(r=>r.energy==='easing'&&r.pain==='none'&&r.effect!=='discomfort')??null;
 return {custody:custody[0]??null,samples,endpoints,energy,feedback,actions:j.decisions.filter(d=>d.actor===actor&&d.t>=e.t&&d.t<=(samples[0]?.t??57600)).map(d=>({t:d.t,need:d.need,action:d.action})),proposals:j.proposals.map(z=>({t:z.t,actor:z.actor,kind:z.proposal.kind,base:z.base.action,choice:z.proposal.choice.action,support:z.proposal.assessment.support}))};
}
const r={checks:0,withheldExact:true,intention:e,divergence:{t:p.t,actor,base:p.base.action,choice:p.proposal.choice.action,gap:p.proposal.gap,assessment:p.proposal.assessment},prior:extract(prior),withheld:extract(withheld),active:extract(active),shadow:{samples:shadow.samples,energy:shadow.endpointEnergy},hashes:{active:physicalHash(active),withheld:physicalHash(withheld),prior:physicalHash(prior)}};
a.deepEqual(r.prior,r.withheld);checks++;
r.delta={sampleSecondsEarlierVsPrior:(r.prior.samples[0].t-r.active.samples[0].t)/60,sampleSecondsEarlierVsShadow:(shadow.firstSample.t-r.active.samples[0].t)/60,energySecondsEarlierVsShadow:r.active.energy&&shadow.endpointEnergy?shadow.endpointEnergy.at-r.active.energy.at:null,priorEnergyRecognized:!!r.prior.energy};r.checks=checks;
fs.writeFileSync('intent-results.json',JSON.stringify(r,null,2)+'\n');
console.log(JSON.stringify({checks,delta:r.delta,divergence:r.divergence,active:{custody:r.active.custody,samples:r.active.samples,energy:r.active.energy,feedback:r.active.feedback,proposals:r.active.proposals}},null,2));
