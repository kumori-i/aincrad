import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest,outcomes} from './native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const s=read('../native-agency-fresh/shadow/unified-unified-shadow-0.json'),j=read('unified-unified-shadow-0.json');a.equal(j.seconds,240);a.deepEqual(s.site,j.site);a.equal(j.proofDiagnostics.length,0);let checks=3;
const p=s.proposals.find(x=>x.proposal.kind==='predictive-curiosity'),q=j.proposals.find(x=>x.proposal.kind==='predictive-curiosity');a(p&&q);a.equal(p.t,q.t);a.equal(p.actor,q.actor);a.deepEqual(p.proposal,q.proposal);a.deepEqual(p.base,q.base);a.deepEqual(q.actual,q.proposal.choice.action);a.equal(p.selected,0);a.equal(q.selected,q.proposal.index);checks+=8;
for(const f of ['decisions','rows','frames','menus','forecasts','chainReceipts','agencyOnsets','contacts','bodySamples']){const filter=x=>(x.endTick??x.t??x.observedAt)<p.t;a.deepEqual(s[f].filter(filter),j[f].filter(filter),f+' before first');checks++;}
function paid(j,z){const c=j.contacts.find(c=>c.actorId===z.actor&&c.t===z.t);if(!c)return {effect:'unknown',reason:'no-exact-contact'};a.deepEqual(c.request,z.actual);checks++;const r=attest(z.actor,c);return {effect:r?.effect??'unknown',certified:r??null,code:c.completion.result.code,duration:c.completion.result.durationSeconds,receipt:c.completion};}
const before=paid(s,p),after=paid(j,q),later=[];
if(after.certified){let r=after.certified;for(const f of j.forecasts){const x=f.query;if(f.t<=q.t||x.actor!==r.actor||x.session!==r.session||x.epoch!==r.epoch||x.scene!==r.scene||x.target===r.target||x.cue!==r.cue||x.motor!==r.motor||x.at<=r.at)continue;
 const c=j.contacts.find(c=>same(c.completion.token,f.token)),obs=c?attest(x.actor,c):null;
 later.push({t:f.t,actor:x.actor,target:x.target,prediction:f.prediction.hierarchical,actual:obs?.effect??'unknown'});
}}
const report={checks,first:{control:p,active:q,before,after},later,activeProposals:j.proposals.filter(x=>x.selected===x.proposal.index).length,trajectoryHash:hash({rows:j.rows,decisions:j.decisions,forecasts:j.forecasts})};
fs.writeFileSync('predictive-fresh-results.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({checks,first:{t:p.t,actor:p.actor,control:p.actual,active:q.actual,before:before.effect,after:after.effect,beforeCode:before.code,afterCode:after.code},later,activeProposals:report.activeProposals},null,2));
