import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest,outcomes} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x),inc=(o,k)=>o[k]=(o[k]??0)+1;
const s=read('../native-context-binding/fresh/fresh-unified-shadow-3.json'),j=read('fresh/fresh-unified-shadow-3.json');let checks=0;
a.equal(j.seconds,480);a.deepEqual(j.site,s.site);a.equal(j.proofDiagnostics.length,0);checks+=3;
const prefix={},cutoff=14400;for(const f of ['rows','decisions','menus','frames','menuBodies','forecasts','archiveForecasts','accepted','proposals','agencyOffers','bodySamples','chainReceipts','chainQueries','intentionEvents','agencyOnsets','radialFull','radialPrefix','socialPredictions','socialRegistered','socialObserved','expressionObservations','expressionCalibrations','expressionWitnesses','waterEndpoints','waterFeedback','stateHypotheses','contextQueries','contextAccepted']){
 const xs=j[f].filter(x=>(x.t??x.q?.t??x.observedAt)<=cutoff);a.deepEqual(xs,s[f],f);checks++;prefix[f]=hash(xs);
}
a.deepEqual(j.contacts.filter(c=>c.endTick<=cutoff),s.contacts);checks++;
a.deepEqual(j.appraisalEvents.filter(e=>e.at<=240+1e-8),s.appraisalEvents);checks++;
for(const actor of ['aster','mira']){const events=j.boundaryTransitions.filter(x=>x.actor===actor);a.deepEqual(events.map(z=>[z.kind,z.scope.epoch,z.scope.state]),[['collapse',1,'collapsed'],['rescue',2,'recovering'],['recovery',3,'awake']]);a.equal(new Set(events.map(x=>x.scope.life)).size,1);a.equal(new Set(events.map(x=>x.memory.records)).size,1);checks+=3;}
const stats={},receipts=new Map(j.contacts.map(c=>[key(c.completion.token),c])),qualified=[];
for(const f of j.lifeForecasts){
 a.equal(f.query.epoch,3);a(f.t>cutoff);checks+=2;inc(stats,'post-recovery-forecast');inc(stats,f.history.reason);
 if(!f.prior)continue;
 a.equal(f.history.provenance,'historical-only');a(f.history.evidence.every(r=>r.actor===f.actor&&r.life===f.query.life&&r.epoch<3&&r.scene===f.query.scene&&r.cue===f.query.cue&&r.motor===f.query.motor&&r.target!==f.query.target&&r.at<f.query.at));checks+=2;
 const c=receipts.get(key(f.token)),r=c&&attest(f.actor,c);if(!r){inc(stats,'historical-unknown');continue;}
 const index=outcomes.indexOf(r.effect);a(index>=0);checks++;
 const brier=p=>p.reduce((s,x,i)=>s+(x-(i===index?1:0))**2,0)/p.length;
 const recent=brier(f.current),historical=brier(f.prior);
 qualified.push({t:f.t,actor:f.actor,query:f.query,prior:f.prior,current:f.current,effect:r.effect,evidence:f.history.evidence,score:{current:recent,historical}});inc(stats,historical<recent?'improved':historical>recent?'worse':'equal');
}
const averages=qualified.length?Object.fromEntries(['current','historical'].map(k=>[k,qualified.reduce((v,q)=>v+q.score[k],0)/qualified.length])):null;
const result={checks,fields:Object.keys(prefix).length+2,prefixHash:hash(prefix),stats,averages,qualified,boundary:j.boundaryTransitions,lifeStats:j.lifeStats,postDecisions:j.decisions.filter(x=>x.t>cutoff).length,postContacts:j.contacts.filter(x=>x.t>cutoff).length};
fs.writeFileSync('continuation-audit-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,qualified:qualified.map(q=>({t:q.t,actor:q.actor,effect:q.effect,score:q.score})),boundary:result.boundary.map(x=>({t:x.t,actor:x.actor,kind:x.kind,epoch:x.scope.epoch,memory:x.memory}))},null,2));
