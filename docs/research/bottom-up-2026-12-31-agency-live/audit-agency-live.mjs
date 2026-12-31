import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),cut=28800;
const ref=read('../native-opportunity-enriched/unified-unified-shadow-1.json'),j=read('unified-unified-shadow-1.json'),offline=read('../native-agency-displacement/agency-results.json').runs.find(r=>r.cohort==='enriched-site1'&&r.mode==='unified-shadow');
a(offline);a.equal(j.seconds,480);a.deepEqual(j.site,ref.site);let checks=3;
const fields=['rows','decisions','menus','frames','menuBodies','accepted','bodySamples','forecasts','stateHypotheses','chainReceipts','chainQueries','chainEnded','intentionEvents','proposals','waterEndpoints','waterFeedback','proofDiagnostics'];
const hashes={};for(const k of fields){const x=ref[k].filter(x=>x.t<=cut);a.deepEqual(j[k],x,k);hashes[k]=hash(x);checks++;}
a.deepEqual(j.contacts,ref.contacts.filter(c=>c.endTick<=cut));a.deepEqual(j.hypotheses,ref.hypotheses.filter(x=>x.q.t<=cut));checks+=2;
const pick=e=>Object.fromEntries(['id','actor','epoch','scene','begin','observedAt','firstPosition','detectedPosition','initialNet','initialPath','initialIntervals','provenance','cause'].map(k=>[k,e[k]]));
const actors=[];
for(const actor of ['mira','aster']){
 const expected=offline.actors.find(a=>a.actor===actor).episodes.filter(e=>e.observedAt<=cut).map(pick);
 const actual=j.agencyOnsets.filter(e=>e.actor===actor);a.deepEqual(actual.map(pick),expected,actor+' onset parity');checks++;
 a(actual.every(e=>typeof e.session==='string'));a.equal(j.agencyStats[actor].stats.onsets,actual.length);checks+=2;
 actors.push({actor,onsets:actual.length,expected:expected.length,first:actual[0]??null,stats:j.agencyStats[actor].stats,boundedRecords:j.agencyStats[actor].records.length,onsetHash:hash(actual.map(pick))});
}
const report={checks,prefixHash:hash(hashes),actors,decisions:j.decisions.length,menus:j.menus.length,contacts:j.contacts.length,bodyFeedback:j.chainReceipts.length,waterFeedback:j.waterFeedback.length,agencyEnded:j.agencyEnded.length};
fs.writeFileSync('agency-live-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
