import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const original=read('../native-integrated-genome/fresh/fresh-unified-shadow-3.json'),live=read('fresh/fresh-unified-shadow-3.json'),offline=read('../native-integrated-genome/context-appraisal-results.json').sites[3];let checks=0;
a.equal(live.seconds,240);a.equal(live.proofDiagnostics.length,0);a.deepEqual(live.site,original.site);checks+=3;
const cutoff=live.seconds*60,fields=['rows','decisions','menus','frames','menuBodies','forecasts','archiveForecasts','accepted','proposals','agencyOffers','bodySamples','chainReceipts','chainQueries','intentionEvents','agencyOnsets','radialFull','radialPrefix','socialPredictions','socialRegistered','socialObserved','expressionObservations','expressionCalibrations','expressionWitnesses','waterEndpoints','waterFeedback','stateHypotheses'];
const prefix={};
for(const f of fields){
 const xs=original[f].filter(x=>{
  const t=x.t??x.q?.t??x.observedAt;
  a(Number.isInteger(t),f+' has no tick');return t<=cutoff;
 });
 a.deepEqual(live[f],xs,f);checks++;prefix[f]=hash(xs);
}
const contacts=original.contacts.filter(c=>c.endTick<=cutoff);
a.deepEqual(live.contacts,contacts);checks++;prefix.contacts=hash(contacts);
const app=original.appraisalEvents.filter(x=>x.at<=240+1e-8);
a.deepEqual(live.appraisalEvents,app);checks++;prefix.appraisalEvents=hash(app);
const expected=app.filter(x=>x.channel==='predictionSurprise');
a.equal(live.contextAccepted.length,expected.length);checks++;
for(const e of expected){const r=live.contextAccepted.find(x=>x.actor===e.actor&&x.session===e.session&&x.epoch===e.epoch&&x.event===e.proof.event);a(r);a.equal(r.at,e.at);a.equal(r.strength,1-e.proof.probability);checks+=3;}
const coeligible=live.contextQueries.filter(q=>new Set(q.coeligible.map(c=>c.index)).size>1);
a.equal(coeligible.length,offline.qualified.length);checks++;
for(const q of offline.qualified){
 const r=coeligible.find(r=>r.t===q.t&&r.actor===q.actor);a(r);a.equal(r.kind,q.proposal);a.deepEqual(r.coeligible,q.coeligible);checks+=3;
 for(const c of q.choices){const y=r.readings.find(y=>y.index===c.index)?.reading;a(y);a.deepEqual(y.q,c.q);a.deepEqual(y.state,c.result);checks+=3;}
}
const counts={};for(const q of live.contextQueries)counts[q.gate.reason]=(counts[q.gate.reason]??0)+1;
const result={checks,prefixHash:hash(prefix),fields:Object.keys(prefix).length,contextStats:live.contextStats,accepted:live.contextAccepted.length,queries:live.contextQueries.length,counts,coeligible,gateOpportunities:live.contextQueries.filter(x=>x.gate.reason==='eligible')};
fs.writeFileSync('live-context-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,coeligible:result.coeligible.map(x=>({t:x.t,actor:x.actor,kind:x.kind,gate:x.gate})),gateOpportunities:result.gateOpportunities.map(x=>({t:x.t,actor:x.actor,gate:x.gate}))},null,2));
