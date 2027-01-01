import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './fresh/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const s=read('fresh/fresh-unified-shadow-3.json'),j=read('fresh/fresh-history-active-3.json'),w=read('fresh/fresh-history-withheld-3.json'),frozen=read('history-options-results.json');let checks=0;
a.equal(frozen.candidates.length,1);const g=frozen.candidates[0],t=g.t,actor=g.actor;
for(const r of [j,w]){a.equal(r.seconds,480);a.deepEqual(r.site,s.site);a.equal(r.proofDiagnostics.length,0);a.deepEqual(r.boundaryTransitions,s.boundaryTransitions);checks+=4;}
const winner=j.proposals.filter(p=>p.selected===p.proposal.index);a(winner.length>0);a(winner.every(p=>p.proposal.kind==='historical-own-reuse'));const p=winner[0];a.equal(p.t,t);a.equal(p.actor,actor);a.deepEqual(p.actual,g.options[0].action);a.deepEqual(p.base.action,g.baseAction);checks+=6;
a.deepEqual(p.proposal.expectation,g.options[0].expectation);checks++;
a.equal(w.proposals.filter(p=>p.selected===p.proposal.index).length,0);checks++;
const before=x=>(x.endTick??x.t??x.observedAt??x.q?.t)<t,prior={};
for(const f of ['decisions','rows','frames','menus','forecasts','contacts','bodySamples','chainReceipts','agencyOnsets','accepted','socialPredictions','archiveForecasts','contextAccepted','lifeAccepted','lifeForecasts']){
 const b=s[f].filter(before);a.deepEqual(j[f].filter(before),b,f+' active prior');a.deepEqual(w[f],s[f],f+' withheld full');prior[f]=h(b);checks+=2;
}
function paid(r,action){const c=r.contacts.find(c=>c.actorId===actor&&c.t===t);
 if(!c)return {effect:'unknown',reason:'no-completed-exact-contact'};
 a.deepEqual(c.request,action);checks++;const proof=attest(actor,c);return {effect:proof?.effect??'unknown',proof:proof??null,code:c.completion.result.code,paid:c.completion.result.durationSeconds,endTick:c.endTick};
}
const first={ordinary:paid(s,g.baseAction),active:paid(j,g.options[0].action),withheld:paid(w,g.baseAction)};
const out={checks,gate:g,active:p,first,prior,activeOfferCount:winner.length,withheldBehaviorHash:h({decisions:w.decisions,contacts:w.contacts})};
fs.writeFileSync('history-causal-results.json',JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({checks,actor,t,first:Object.fromEntries(Object.entries(first).map(([k,x])=>[k,{effect:x.effect,paid:x.paid,code:x.code}])),activeOfferCount:winner.length},null,2));
