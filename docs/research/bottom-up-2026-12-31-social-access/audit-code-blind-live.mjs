import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const active=read('active/unified-unified-shadow-0.json'),masked=read('code-blind/unified-unified-shadow-0.json');
a.equal(active.seconds,240);a.equal(masked.seconds,240);let checks=2;
const hashes={};for(const x of ['site','contacts','rows','accepted','menus','decisions','moves','proofDiagnostics','frames','menuBodies','hypotheses','stateHypotheses','proposals','forecasts','bodySamples','chainReceipts','chainQueries','agencyOnsets','agencyEnded','accessOffers','agencyStats','waterEndpoints','waterFeedback','chainStats','learnerStats']){a.deepEqual(active[x],masked[x],x);hashes[x]=hash(active[x]);checks++;}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function norm(x){const q=structuredClone(x);for(const n of q){a(uuid.test(n.discovery.changeMemory.worldId));n.discovery.changeMemory.worldId='fresh-world-identity';checks++;}return q;}
a.deepEqual(norm(active.final),norm(masked.final));checks++;
const result={checks,offers:masked.accessOffers.length,trajectoryHash:hash(hashes)};
fs.writeFileSync('code-blind-live-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
