import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),key=x=>JSON.stringify(x);
const s=read('fresh/habitat-admission-withheld-0.json'),j=read('fresh/habitat-admission-active-0.json');
const first=s.proposals.find(p=>p.proposal.kind==='admission-reuse'),active=j.proposals.filter(p=>p.selected===p.proposal.index);let checks=0;
a(first);a(active.length);a(active.every(p=>p.proposal.kind==='admission-reuse'));a.equal(j.seconds,480);a.deepEqual(j.site,s.site);a.equal(j.proofDiagnostics.length,0);checks+=6;
const p=active[0],{t,actor}=first;a.equal(t,p.t);a.equal(actor,p.actor);a.deepEqual(first.proposal,p.proposal);a.deepEqual(first.base,p.base);a.deepEqual(p.actual,p.proposal.choice.action);a.deepEqual(first.actual,first.base.action);checks+=6;
const before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<t,hashes={};
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','agencyOffers','accepted','socialPredictions','archiveForecasts','radialFull','radialPrefix','expressionObservations','expressionCalibrations','waterFeedback','waterEndpoints','menuBodies','stateHypotheses','admissionAccepted','motionReceipts']){
 const b=s[f].filter(before);a.deepEqual(j[f].filter(before),b,f);checks++;hashes[f]=hash(b);
}
a.deepEqual(j.appraisalEvents.filter(e=>e.at<p.at),s.appraisalEvents.filter(e=>e.at<p.at));checks++;
function result(r,choice){
 const admission=r.admissionAccepted.find(q=>q.actor===actor&&q.t===t),c=r.contacts.find(c=>c.actorId===actor&&c.t===t),proof=c&&attest(actor,c);
 const motion=c&&r.motionReceipts.find(q=>key(q.token)===key(c.completion.token))?.proof;
 if(c){a.deepEqual(c.request,choice);checks++;}
 return {admission:admission?.effect??'unknown',receipt:admission??null,physical:proof?.effect??'unknown',proof:proof??null,motion:motion??null,paid:c?.completion.result.durationSeconds??0,code:c?.completion.result.code??null};
}
const results={ordinary:result(s,first.actual),active:result(j,p.actual)};
a.equal(results.ordinary.admission,'no-work-refused');checks++;
const out={checks,first:{actor,t,base:first.actual,offer:p.actual,evidence:p.proposal},results,prefix:hash(hashes),activeOffers:active.length};
fs.writeFileSync('habitat-admission-active-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,actor,t,first:Object.fromEntries(Object.entries(results).map(([k,r])=>[k,{admission:r.admission,physical:r.physical,motion:r.motion?.effect,paid:r.paid,code:r.code}])),activeOffers:active.length},null,2));
