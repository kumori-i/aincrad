import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
import {createGeneralSpecificPredictor} from './general-specific.mjs';import {outcomes,attest,fromStart} from './native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const original=read('../native-body-live/fresh-intent-withheld-2.json'),withheld=read('fresh-attention-withheld-2.json'),active=read('fresh-attention-active-2.json'),frozen=read('fresh-offers.json'),cutoff=21600;
let checks=0;
const arrays=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries'];
a.equal(active.seconds,360);a.equal(withheld.seconds,360);a.deepEqual(active.site,original.site);a.deepEqual(withheld.site,original.site);checks+=4;
for(const k of arrays){a.deepEqual(withheld[k],original[k].filter(x=>x.t<=cutoff),k);checks++}
a.deepEqual(withheld.contacts,original.contacts.filter(c=>c.endTick<=cutoff));a.deepEqual(withheld.hypotheses,original.hypotheses.filter(c=>c.q.t<=cutoff));checks+=2;
const gate=frozen.runs.filter(r=>r.cohort==='fresh'&&r.offers?.length).map(r=>({...r.offers[0],site:r.i})).sort((a,b)=>a.site-b.site||a.t-b.t)[0],p=active.proposals[0],w=withheld.proposals[0];
a.equal(gate.site,2);a(p&&w);a.equal(p.t,gate.t);a.equal(p.actor,gate.actor);a.deepEqual(p.proposal.choice,gate.choice);a.deepEqual(p.proposal.progress,gate.progress);a.deepEqual(p.proposal.baseline,gate.baseline);checks+=7;
for(const k of arrays){a.deepEqual(active[k].filter(x=>x.t<p.t),withheld[k].filter(x=>x.t<p.t),k);checks++}
a.deepEqual(active.contacts.filter(c=>c.endTick<p.t),withheld.contacts.filter(c=>c.endTick<p.t));a.deepEqual(active.hypotheses.filter(c=>c.q.t<p.t),withheld.hypotheses.filter(c=>c.q.t<p.t));checks+=2;
a.equal(w.t,p.t);a.deepEqual(w.proposal,p.proposal);a.deepEqual(w.prior,p.prior);a.equal(w.selected,0);a.equal(p.selected,p.proposal.index);checks+=5;
const bm=withheld.menus.find(m=>m.t===p.t&&m.view.actor===p.actor),am=active.menus.find(m=>m.t===p.t&&m.view.actor===p.actor);
a(bm&&am);for(const k of ['view','records','tried','at']){a.deepEqual(bm[k],am[k]);checks++}
a.deepEqual(bm.trace.choices,am.trace.choices);a.equal(bm.trace.selected,0);a.equal(am.trace.selected,p.proposal.index);a(am.actualMatch);a(bm.actualMatch);a.equal(am.need,'understanding');a.equal(bm.need,'understanding');checks+=7;
function local(j,prop){
 const c=j.contacts.find(c=>c.actorId===prop.actor&&c.t===prop.t);
 if(!c)return {c:null,record:null,summary:{effect:'unresolved'}};
 const r=attest(prop.actor,c);
 return {c,record:r,summary:{t:c.t,endTick:c.endTick,request:c.request,effect:r?.effect??'unknown',code:c.completion.result.code,paid:c.completion.result.durationSeconds,record:r}};
}
const ac=local(active,p),bc=local(withheld,w);a.deepEqual(ac.c?.request??p.actual,p.proposal.choice.action);a.deepEqual(bc.c?.request??w.actual,p.base.action);checks+=2;
const q=p.proposal.query;let learning=[];
if(ac.record){
 a.equal(ac.record.target,q.target);a.equal(ac.record.motor,q.motor);a.equal(ac.record.cue,q.cue);checks+=3;
 const cs=active.contacts.filter(c=>c.actorId===p.actor&&c.completion.token.session===p.scope.session&&c.completion.token.epoch===p.epoch).sort((a,b)=>a.endTick-b.endTick);
 const full=createGeneralSpecificPredictor(p.actor,p.scope.session,p.epoch,outcomes,attest),omit=createGeneralSpecificPredictor(p.actor,p.scope.session,p.epoch,outcomes,attest);
 const later=cs.filter(c=>c.t>ac.c.endTick&&c.request.targetId!==q.target&&c.request.type===q.motor).sort((a,b)=>a.t-b.t);let i=0;
 for(const c of later){
  const fq=fromStart(c);if(!fq||fq.cue!==q.cue||fq.scene!==q.scene)continue;
  while(i<cs.length&&cs[i].endTick<c.t){const old=cs[i++];full.receive(old);if(old.completion.eventId!==ac.record.event)omit.receive(old);}
  const z=full.predict(fq),off=omit.predict(fq),r=attest(p.actor,c);a(z&&off);checks++;
  const retained=full.inspect().some(x=>x.event===ac.record.event);
  const ix=r?outcomes.indexOf(r.effect):-1;
  const actualProbability=ix>=0?z.hierarchical.probabilities[ix]:null,omittedProbability=ix>=0?off.hierarchical.probabilities[ix]:null;
  learning.push({t:c.t,target:fq.target,motor:fq.motor,cue:fq.cue,actual:r?.effect??'unknown',retained,full:z.hierarchical.probabilities,omitted:off.hierarchical.probabilities,actualProbability,omittedProbability,logLossImprovement:ix>=0?Math.log(actualProbability/omittedProbability):null});
 }
}
function summarize(j){
 const choices=j.proposals.map(x=>({t:x.t,actor:x.actor,base:x.base.action,proposal:x.proposal.choice.action,scoreGap:x.proposal.gap,estimatedChange:x.proposal.progress.gain,baseChange:x.proposal.baseline.gain,actual:x.actual,selected:x.selected,paid:local(j,x).summary}));
 return {choices,contacts:j.contacts.length,menus:j.menus.length,hash:hash({rows:j.rows,decisions:j.decisions,contacts:j.contacts,menus:j.menus})};
}
const result={checks,withheldPrefixExact:true,first:{t:p.t,actor:p.actor,body:gate.body,baseline:p.proposal.baseline,progress:p.proposal.progress,base:p.base.action,choice:p.proposal.choice.action,scoreGap:p.proposal.gap,active:ac.summary,withheld:bc.summary},laterComparisons:learning,withheldLaterSameCandidate:withheld.contacts.filter(c=>c.actorId===p.actor&&c.t>p.t&&c.request.targetId===q.target&&c.request.type===q.motor).map(c=>({t:c.t,code:c.completion.result.code,effect:attest(p.actor,c)?.effect??'unknown'})),active:summarize(active),withheld:summarize(withheld)};
fs.writeFileSync('fresh-attention-results.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({checks,first:{t:result.first.t,actor:result.first.actor,base:result.first.base,choice:result.first.choice,estimatedChange:result.first.progress.gain,baseChange:result.first.baseline.gain,active:result.first.active,withheld:result.first.withheld},later:result.laterComparisons,withheldLaterSameCandidate:result.withheldLaterSameCandidate,proposals:result.active.choices.length},null,2));
