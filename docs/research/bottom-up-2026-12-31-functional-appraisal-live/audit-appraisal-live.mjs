import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),base=read('../native-body-variation/apple-law/unified-unified-shadow-0.json'),j=read('unified-unified-shadow-0.json'),offline=read('../native-functional-appraisal/appraisal-results.json').runs.find(r=>r.cohort==='body-variant-apple');
a(offline);a.equal(j.seconds,480);a.deepEqual(j.site,base.site);let checks=3;
const fields=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','chainEnded','intentionEvents','proposals','waterEndpoints','waterFeedback','proofDiagnostics','contacts','hypotheses','moves','chainStats','learnerStats'];
const hashes={};for(const f of fields){a.deepEqual(j[f],base[f],f);hashes[f]=hash(j[f]);checks++;}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function normalize(v){const q=structuredClone(v),ids=[];for(const n of q){a(n.discovery.changeMemory.ownerId===n.id&&uuid.test(n.discovery.changeMemory.worldId));ids.push(n.discovery.changeMemory.worldId);n.discovery.changeMemory.worldId='fresh-world-identity';checks++;}a.equal(new Set(ids).size,1);checks++;return q;}
a.deepEqual(normalize(j.final),normalize(base.final));checks++;
const events=j.appraisalEvents.slice().sort((a,b)=>a.at-b.at||a.actor.localeCompare(b.actor)||a.channel.localeCompare(b.channel)||a.event.localeCompare(b.event)),eventHash=hash(events);
a.equal(eventHash,offline.eventHash);checks++;
const counts={},inc=k=>counts[k]=(counts[k]??0)+1;for(const e of events){inc(e.channel);a(Object.values(e.after).every(v=>Number.isFinite(v)&&v>=0&&v<=1));checks++;}
a.equal(counts.predictionSurprise,offline.stats['received:predictionSurprise']);a.equal(counts.bodilyRelief,offline.stats['received:bodilyRelief']);a.equal(counts.bodilyConcern,offline.stats['received:bodilyConcern']);a.equal(counts.controlDiscrepancy,undefined);checks+=4;
const report={checks,behaviorHash:hash(hashes),eventHash,counts,stats:j.appraisalStats,coexisting:events.filter(x=>x.channel==='bodilyConcern'&&x.after.bodilyRelief>0&&x.after.bodilyConcern>0),agencyInput:'not-audited-omitted',decisionInfluence:false};fs.writeFileSync('appraisal-live-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
