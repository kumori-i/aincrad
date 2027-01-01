import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const s=read('fresh/fresh-unified-shadow-3.json'),j=read('fresh/fresh-context-active-3.json'),u=read('fresh/fresh-attention-active-3.json');let checks=0;
const g=s.contextQueries.find(x=>x.gate.reason==='eligible');a(g);a.equal(g.kind,'attention');checks+=2;
const {t,actor}=g,sp=s.proposals.find(p=>p.t===t&&p.actor===actor);
a(sp);a.equal(sp.selected,0);a.deepEqual(sp.actual,sp.base.action);checks+=3;
const variants={context:j,unregulated:u},report={checks:0,first:{},later:{},prefixHashes:{}};
const before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<t;
for(const [name,r] of Object.entries(variants)){
 a.equal(r.seconds,240);a.deepEqual(r.site,s.site);a.equal(r.proofDiagnostics.length,0);checks+=3;
 const active=r.proposals.filter(p=>p.selected===p.proposal.index);a(active.length);a(active.every(p=>p.proposal.kind==='attention'));checks+=2;
 const p=active[0];a.equal(p.t,t);a.equal(p.actor,actor);a.deepEqual(p.proposal,sp.proposal);a.deepEqual(p.actual,sp.proposal.choice.action);checks+=4;
 const query=r.contextQueries.find(q=>q.t===t&&q.actor===actor);a.deepEqual({...query,enabled:undefined},{...g,enabled:undefined});checks++;
 for(const f of ['decisions','rows','frames','menus','forecasts','chainReceipts','agencyOnsets','contacts','bodySamples','hypotheses','stateHypotheses','accepted','socialPredictions','archiveForecasts','contextAccepted']){
  const b=s[f].filter(before);a.deepEqual(r[f].filter(before),b,name+' '+f);report.prefixHashes[f]=hash(b);checks++;
 }
 const e=s.appraisalEvents.filter(e=>e.at<sp.at);a.deepEqual(r.appraisalEvents.filter(e=>e.at<sp.at),e);checks++;
}
function paid(r,action){
 const c=r.contacts.find(c=>c.actorId===actor&&c.t===t);if(!c)return {effect:'unknown',reason:'no-completed-exact-contact'};
 a.deepEqual(c.request,action);checks++;const proof=attest(actor,c);
 const later=proof?r.forecasts.filter(f=>f.query.actor===actor&&f.query.at>proof.at&&f.query.cue===proof.cue&&f.query.target!==proof.target&&f.query.motor===proof.motor&&f.prediction?.hierarchical?.specificEvents?.includes(proof.event)).map(f=>({t:f.t,q:f.query,prediction:f.prediction,actual:r.contacts.find(c=>JSON.stringify(c.completion.token)===JSON.stringify(f.token))?.completion?.result?.code??null})):[];
 return {effect:proof?.effect??'unknown',proof:proof??null,code:c.completion.result.code,paid:c.completion.result.durationSeconds,endTick:c.endTick,retainedEvidence:later};
}
report.first={control:paid(s,sp.actual),context:paid(j,sp.proposal.choice.action),unregulated:paid(u,sp.proposal.choice.action)};
report.sameGateAction=true;
report.checks=checks;
report.gate=g;report.activeOfferCounts=Object.fromEntries(Object.entries(variants).map(([k,r])=>[k,r.proposals.filter(p=>p.selected===p.proposal.index).length]));
report.behaviorEqual=hash(j.decisions)===hash(u.decisions)&&hash(j.contacts)===hash(u.contacts);
fs.writeFileSync('context-causal-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({checks,actor,t,first:Object.fromEntries(Object.entries(report.first).map(([k,r])=>[k,{effect:r.effect,paid:r.paid,code:r.code,later:r.retainedEvidence?.length}])),active:report.activeOfferCounts,behaviorEqual:report.behaviorEqual},null,2));
