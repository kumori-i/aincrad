import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const original=read('../native-opportunity-enriched/unified-unified-active-0.json'),lifecycle=read('unified-unified-active-0.json'),cutoff=28800;let checks=0;
a.deepEqual(lifecycle.site,original.site);a.equal(lifecycle.seconds,480);a.equal(original.seconds,960);checks+=3;
const fields=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','chainEnded','intentionEvents','proposals','waterEndpoints','waterFeedback','proofDiagnostics'];
const prefix={};for(const k of fields){const prior=original[k].filter(x=>x.t<=cutoff);a.deepEqual(lifecycle[k],prior,k);checks++;prefix[k]=hash(prior);}
const contacts=original.contacts.filter(c=>c.endTick<=cutoff);a.deepEqual(lifecycle.contacts,contacts);checks++;prefix.contacts=hash(contacts);
const hypotheses=original.hypotheses.filter(c=>c.q.t<=cutoff);a.deepEqual(lifecycle.hypotheses,hypotheses);checks++;prefix.hypotheses=hash(hypotheses);
const r={checks,exact:true,site:lifecycle.site,seconds:480,counts:{menus:lifecycle.menus.length,decisions:lifecycle.decisions.length,contacts:lifecycle.contacts.length,forecasts:lifecycle.forecasts.length,bodyFeedback:lifecycle.chainReceipts.length,peerMotion:lifecycle.hypotheses.length,peerState:lifecycle.stateHypotheses.length,proposals:lifecycle.proposals.length,actualSelected:lifecycle.proposals.filter(p=>p.selected===p.proposal.index).length,intentions:lifecycle.intentionEvents.length,waterEndpoints:lifecycle.waterEndpoints.length,waterFeedback:lifecycle.waterFeedback.length},prefixHashes:prefix,overallHash:hash(prefix)};
fs.writeFileSync('lifecycle-results.json',JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r,null,2));
