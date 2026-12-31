import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),inc=(o,k)=>o[k]=(o[k]??0)+1;
const ref=read('../native-modular-genome/native/unified-unified-shadow-0.json'),j=read('native/unified-unified-shadow-0.json');let checks=0;
a.equal(j.seconds,240);a.deepEqual(j.site,ref.site);a.equal(j.proofDiagnostics.length,0);checks+=3;
const hashes={};for(const f of Object.keys(ref).filter(k=>k!=='final')){a.deepEqual(j[f],ref[f],f);hashes[f]=hash(j[f]);checks++;}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function norm(x){const q=structuredClone(x);for(const n of q){a(uuid.test(n.discovery.changeMemory.worldId));n.discovery.changeMemory.worldId='fresh-world-identity';checks++;}return q;}
a.deepEqual(norm(j.final),norm(ref.final));checks++;
a.equal(j.archiveForecasts.length,j.forecasts.length);checks++;
for(const [i,f] of j.archiveForecasts.entries()){a.deepEqual(f.query,j.forecasts[i].query);a.deepEqual(f.prediction.baseline,j.forecasts[i].prediction);a.deepEqual(f.prediction.consolidated.probabilities,f.prediction.baseline.hierarchical.probabilities);checks+=3;}
const agency=j.appraisalEvents.filter(r=>r.channel==='controlDiscrepancy');a.equal(agency.length,j.agencyOnsets.length);checks++;
for(const e of j.agencyOnsets){const q=agency.filter(r=>r.actor===e.actor&&r.session===e.session&&r.epoch===e.epoch&&r.scene===e.scene&&r.event==='episode:'+e.id);a.equal(q.length,1);a.equal(q[0].proof.observedAt,e.observedAt);a.equal(q[0].proof.initialNet,e.initialNet);a.equal(q[0].proof.provenance,'own-observed-discrepancy');checks+=4;}
const states={},matches={};for(const r of j.appraisalEvents)inc(states,r.actor+':'+r.channel);
const frames=new Map(j.frames.map(f=>[f.actor+':'+f.t,f])),categories=new Set(['predictionSurprise','bodilyRelief','bodilyConcern']);
for(const o of j.expressionObservations){const before=frames.get(o.peer+':'+(o.t-15)),after=frames.get(o.peer+':'+o.t);a(before&&after);checks++;const events=j.appraisalEvents.filter(r=>r.actor===o.peer&&r.at>before.at&&r.at<=after.at),actual=events.length===1&&categories.has(events[0].channel)?events[0].channel:'mixed-or-unknown';if(o.result.reason==='tentative-own-pose-match')inc(matches,o.result.category===actual?'correct':'wrong-or-unqualified');else inc(matches,'abstained');}
const result={checks,behaviorHash:hash(hashes),appraisalEvents:j.appraisalEvents.length,states,expression:{visible:j.expressionObservations.length,matches,witnesses:j.expressionWitnesses.length},archiveForecasts:j.archiveForecasts.length,ownArchiveSizes:Object.fromEntries(Object.entries(j.archiveStats).map(([a,v])=>[a,v.stats])),socialObserved:j.socialObserved.length};
fs.writeFileSync('integrated-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
