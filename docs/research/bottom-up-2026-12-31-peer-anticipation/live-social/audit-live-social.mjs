import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const ref=read('../native-local-contact/live-radial/unified-unified-shadow-0.json'),j=read('live-social/unified-unified-shadow-0.json'),p=read('peer-anticipation-0-results.json'),d=read('delayed/delayed-refusal-0-results.json');let checks=0;
a.equal(j.seconds,240);a.deepEqual(j.site,ref.site);a.equal(j.proofDiagnostics.length,0);checks+=3;
const fields=['contacts','rows','accepted','menus','decisions','moves','proofDiagnostics','frames','menuBodies','hypotheses','stateHypotheses','proposals','forecasts','bodySamples','chainReceipts','chainQueries','chainEnded','intentionEvents','agencyOnsets','agencyEnded','agencyOffers','agencyStats','waterEndpoints','waterFeedback','chainStats','learnerStats','radialLearned','radialFull','radialPrefix','radialStats'];const hashes={};
for(const f of fields){a.deepEqual(j[f],ref[f],f);hashes[f]=hash(j[f]);checks++;}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function norm(x){const n=structuredClone(x);for(const a0 of n){a(uuid.test(a0.discovery.changeMemory.worldId));a0.discovery.changeMemory.worldId='fresh-world-identity';checks++;}return n;}
a.deepEqual(norm(j.final),norm(ref.final));checks++;
a.deepEqual(j.socialPredictions,p.reports.map(({validation,...r})=>r));a.deepEqual(j.socialRegistered,d.registered);a.deepEqual(j.socialObserved,d.results.map(x=>x.r));checks+=3;
for(const a0 of Object.values(j.socialStats)){a.equal(a0.stats.scopeRejected,0);checks++;}
const report={checks,behaviorHash:hash(hashes),predictions:j.socialPredictions.length,registered:j.socialRegistered.length,observed:j.socialObserved,stats:j.socialStats};
fs.writeFileSync('live-social-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,stats:Object.fromEntries(Object.entries(report.stats).map(([k,v])=>[k,v.stats]))},null,2));
