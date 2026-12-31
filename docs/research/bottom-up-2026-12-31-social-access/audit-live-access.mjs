import fs from 'node:fs';import a from 'node:assert/strict';import {createHash} from 'node:crypto';import {attest} from './active/native-prediction-port.mjs';
const read=p=>JSON.parse(fs.readFileSync(p)),hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const s=read('../native-agency-fresh/shadow/unified-unified-shadow-0.json'),j=read('active/unified-unified-shadow-0.json'),o=read('access-results.json').sites[0].choices[0];let checks=0;
a.equal(j.seconds,240);a.deepEqual(s.site,j.site);a.equal(j.proofDiagnostics.length,0);checks+=3;
const z=j.accessOffers[0];a(z);a.equal(z.actor,o.actor);a.equal(z.t,o.t);a.deepEqual(z.offer,o.offer);a.deepEqual(z.actual,z.offer.choice.action);a.deepEqual(z.base.action,o.control);checks+=6;
for(const f of ['decisions','rows','frames','menus','forecasts','chainReceipts','agencyOnsets','contacts','bodySamples']){const filter=x=>(x.endTick??x.t??x.observedAt)<o.t;a.deepEqual(s[f].filter(filter),j[f].filter(filter),f+' before first');checks++;}
function paid(run,d){
 const rows=run.rows.filter(r=>r.actorId===z.actor),begin=rows.find(r=>r.t===z.t&&r.row.kind==='request');if(!begin)return {reason:'no-request'};
 const token=JSON.stringify(begin.row.token),rr=rows.filter(r=>JSON.stringify(r.row.token)===token),dispatch=rr.find(r=>r.row.kind==='dispatch-return'),completion=rr.find(r=>r.row.kind==='completion');if(dispatch){
  if(dispatch.row.admitted){a.deepEqual(dispatch.row.normalizedRequest,d);checks++;}
  else {a.equal(dispatch.row.synchronousCompletion,true);a.equal(dispatch.row.normalizedRequest,null);a(completion);a.equal(completion.row.link,'exact-active-or-synchronous-request');a.deepEqual(completion.row.request,d);a.equal(dispatch.row.result.eventId,completion.row.eventId);a.equal(dispatch.row.result.code,completion.row.result.code);checks+=7;}
 }
 const c=run.contacts.find(c=>c.actorId===z.actor&&c.t===z.t),proof=c?attest(z.actor,c):null;
 return {admitted:dispatch?.row.admitted??null,code:completion?.row.result.code??dispatch?.row.result.code??null,paid:completion?.row.result.durationSeconds??null,proof,completion:completion?.row??null};
}
const control=paid(s,o.control),active=paid(j,z.actual);
const result={checks,first:{shadow:o,live:z,control,active},activeOffers:j.accessOffers.length,trajectoryHash:hash({rows:j.rows,decisions:j.decisions,forecasts:j.forecasts})};
fs.writeFileSync('access-live-results.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({checks,t:z.t,actor:z.actor,control:o.control,active:z.actual,before:control.code,after:active.code,known:active.proof?.effect,paid:active.paid,activeOffers:result.activeOffers},null,2));
